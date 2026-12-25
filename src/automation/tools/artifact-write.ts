/**
 * Host-side artifact writing for DTi subagents.
 *
 * Subagents no longer hold bash/fs write tools: every deterministic artifact
 * they produce is written by this module, inside `runs/<runId>/` or
 * `reports/` of the calling session's workspace, and returned as a small
 * reference `{ path, sha256, bytes, kind }`. The model never writes arbitrary
 * paths, and the path cannot escape the workspace root.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { invalidInput } from '../errors.js'
import { auditReportImages, describeImageProblems } from '../reports/report-images.js'

/** Kinds a subagent may write. `report` is reserved for the lead. */
export type ArtifactKind =
  | 'candidates_cn' | 'candidates_en' | 'candidates_github'
  | 'source_health' | 'verified_items' | 'verification_report'
  | 'analysis' | 'decisions' | 'work' | 'svg' | 'image'

/** Kinds only the lead may write (final report delivery). */
export type LeadArtifactKind = 'report'

export const SUBAGENT_ARTIFACT_KINDS: readonly ArtifactKind[] = Object.freeze([
  'candidates_cn', 'candidates_en', 'candidates_github',
  'source_health', 'verified_items', 'verification_report',
  'analysis', 'decisions', 'work', 'svg', 'image',
])

export const ALL_ARTIFACT_KINDS: readonly (ArtifactKind | LeadArtifactKind)[] = Object.freeze([
  ...SUBAGENT_ARTIFACT_KINDS, 'report',
])

/** Max file sizes (bytes). JSON artifacts are large but bounded. */
export const ARTIFACT_MAX_BYTES: Readonly<Record<string, number>> = Object.freeze({
  default: 2 * 1024 * 1024,
  svg: 512 * 1024,
  image: 2 * 1024 * 1024,
})

const SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/
const RUN_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,160}$/

export interface ArtifactRef {
  readonly path: string
  readonly sha256: string
  readonly bytes: number
  readonly kind: string
  readonly runId: string
}

export interface ArtifactWriteInput {
  readonly workspaceRoot: string
  readonly runId: string
  readonly kind: string
  readonly content: unknown
  readonly name?: string
  readonly allowReport?: boolean
}

/**
 * Resolve the on-disk path for one artifact. Pure path logic, exported for
 * tests: throws `invalidInput` with a stable reason code on anything unsafe.
 *
 * Layout:
 *   runs/<runId>/<canonical file>        for fixed kinds
 *   runs/<runId>/_work/<name>            for kind=work
 *   runs/<runId>/_work/<name>.svg        for kind=svg (name without extension)
 *   runs/<runId>/_work/<name>.<ext>      for kind=image (data URL; png/jpeg/webp/gif)
 *   reports/<name>.md                    for kind=report (lead only)
 */
export function artifactPath(input: ArtifactWriteInput): string {
  const { workspaceRoot, runId, kind } = input
  if (typeof workspaceRoot !== 'string' || workspaceRoot.trim().length === 0) {
    throw invalidInput('artifact_path_invalid: workspace root is unavailable', { code: 'artifact_path_invalid' })
  }
  if (!RUN_ID.test(String(runId ?? ''))) {
    throw invalidInput('artifact_run_mismatch: runId is not a valid run id', { code: 'artifact_run_mismatch' })
  }
  if (!ALL_ARTIFACT_KINDS.includes(kind as never)) {
    throw invalidInput(`artifact_kind_invalid: ${kind}`, { code: 'artifact_kind_invalid', kind })
  }
  if (kind === 'report' && input.allowReport !== true) {
    throw invalidInput('artifact_kind_invalid: only the lead may write report', { code: 'artifact_kind_invalid', kind })
  }
  const root = resolve(workspaceRoot)
  let rel: string
  if (kind === 'report') {
    const name = String(input.name ?? '').trim()
    if (!SAFE_NAME.test(name)) throw invalidInput('artifact_path_invalid: report name is invalid', { code: 'artifact_path_invalid' })
    rel = join('reports', name.endsWith('.md') ? name : name + '.md')
  } else if (kind === 'work') {
    const name = String(input.name ?? '').trim()
    if (!SAFE_NAME.test(name)) throw invalidInput('artifact_path_invalid: work name is invalid', { code: 'artifact_path_invalid' })
    rel = join('runs', runId, '_work', name)
  } else if (kind === 'svg') {
    const name = String(input.name ?? '').trim()
    if (!SAFE_NAME.test(name)) throw invalidInput('artifact_path_invalid: svg name is invalid', { code: 'artifact_path_invalid' })
    rel = join('runs', runId, '_work', name.endsWith('.svg') ? name : name + '.svg')
  } else if (kind === 'image') {
    const name = String(input.name ?? '').trim()
    if (!SAFE_NAME.test(name)) throw invalidInput('artifact_path_invalid: image name is invalid', { code: 'artifact_path_invalid' })
    const ext = decodeImageData(input.content).ext
    rel = join('runs', runId, '_work', /\.[a-z0-9]+$/i.test(name) ? name : name + ext)
  } else {
    const file = CANONICAL_FILES[kind as ArtifactKind]
    rel = join('runs', runId, file)
  }
  const target = resolve(root, rel)
  const relCheck = relative(root, target)
  if (relCheck === '' || relCheck.startsWith('..') || isAbsolute(relCheck) || relCheck.split(sep).includes('..')) {
    throw invalidInput('artifact_path_invalid: path escapes workspace', { code: 'artifact_path_invalid' })
  }
  return target
}

/** Fixed filenames per kind, matching what the toolchain skills already use. */
export const CANONICAL_FILES: Readonly<Record<ArtifactKind, string>> = Object.freeze({
  candidates_cn: 'candidates_cn.json',
  candidates_en: 'candidates_en.json',
  candidates_github: 'candidates_github.json',
  source_health: 'source_health.json',
  verified_items: 'verified_items.json',
  verification_report: 'verification_report.md',
  analysis: 'analysis.json',
  decisions: 'verification_decisions.json',
  work: '',
  svg: '',
  image: '',
})

interface ImageData {
  bytes: Buffer
  ext: string
}

/**
 * Decode an image artifact. The tool's content channel is JSON/text, so a
 * bitmap arrives as a base64 data URL; the file on disk is the real binary
 * (not the data URL text) so the report's image inliner can read it.
 */
function decodeImageData(content: unknown): ImageData {
  const failed = (): never => {
    throw invalidInput('artifact_kind_invalid: image content must be a data:image/<type>;base64,... URL', { code: 'artifact_kind_invalid', kind: 'image' })
  }
  if (typeof content !== 'string') return failed()
  const match = /^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,([A-Za-z0-9+/=\s]+)$/i.exec(content.trim())
  if (!match) return failed()
  const bytes = Buffer.from(match[2].replace(/\s+/g, ''), 'base64')
  if (bytes.length === 0) return failed()
  const mime = match[1].toLowerCase()
  return { bytes, ext: mime === 'jpeg' || mime === 'jpg' ? '.jpg' : '.' + mime }
}

function serialized(content: unknown, kind: string): string {
  const ext = kind === 'report' || kind === 'verification_report' ? '.md' : kind === 'svg' ? '.svg' : '.json'
  if (ext === '.json') {
    if (typeof content === 'string') return content.endsWith('\n') ? content : content + '\n'
    return JSON.stringify(content, null, 2) + '\n'
  }
  if (typeof content !== 'string') {
    throw invalidInput(`artifact_kind_invalid: ${kind} requires string content`, { code: 'artifact_kind_invalid', kind })
  }
  return content
}

/** Write one artifact, returning its reference. Atomic: temp file then rename. */
export function writeArtifact(input: ArtifactWriteInput): ArtifactRef {
  const target = artifactPath(input)
  const kind = String(input.kind)
  const text = kind === 'image' ? undefined : serialized(input.content, kind)
  if (kind === 'report') {
    // An inline picture whose base64 was cut short (the tool argument hit the
    // model's output limit) used to be written verbatim: the page then showed
    // a broken image while the run stayed "succeeded". Refuse the write here,
    // so the truncated content never becomes the report on disk.
    const audit = auditReportImages(text)
    if (audit.problems.length > 0) {
      throw invalidInput(
        'report_image_invalid: 报告内嵌图片损坏，未写入：' + describeImageProblems(audit.problems)
          + '。请改用 sourcePath 从工作区已校验的合并稿发布，或重新生成后重试。',
        { code: 'report_image_invalid', problems: audit.problems.slice(0, 5), images: audit.images },
      )
    }
  }
  const payload: Buffer = kind === 'image'
    ? decodeImageData(input.content).bytes
    : Buffer.from(text ?? '', 'utf8')
  const bytes = payload.length
  const max = ARTIFACT_MAX_BYTES[kind] ?? ARTIFACT_MAX_BYTES.default
  if (bytes > max) {
    throw invalidInput(`artifact_too_large: ${bytes} > ${max}`, { code: 'artifact_too_large', bytes, max })
  }
  mkdirSync(dirname(target), { recursive: true })
  const tmp = target + '.tmp-' + process.pid.toString() + '-' + Date.now().toString(36)
  writeFileSync(tmp, payload)
  // rename over target is atomic on POSIX within the same directory.
  renameSync(tmp, target)
  return {
    path: relative(resolve(input.workspaceRoot), target).split(sep).join('/'),
    sha256: createHash('sha256').update(payload).digest('hex'),
    bytes,
    kind,
    runId: String(input.runId),
  }
}

/** Read the size of a file if it exists. */
export function fileBytes(path: string): number | undefined {
  try { return statSync(path).size } catch { return undefined }
}

/** True when the path exists and is a regular file. */
export function fileExists(path: string): boolean {
  return existsSync(path)
}
