/**
 * One-time report consolidation.
 *
 * Older builds wrote reports into whatever workspace a run happened to use, so
 * the same period can sit in several directories. The board indexes one row per
 * report key, which made every copy outside the default workspace invisible.
 *
 * This pass copies those reports into the default workspace's `reports/` and
 * leaves the source file alone:
 *   - identical content  -> not copied again (the target already has it)
 *   - different content  -> copied under `<stem>--<source label>.md`, so no
 *     version is lost and both become separate index rows
 *   - a log or backup    -> never treated as a report
 *
 * Idempotent: a second run finds the copies in place and writes nothing.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { createHash } from 'node:crypto';
function digestOf(file) {
    return createHash('sha256').update(readFileSync(file)).digest('hex');
}
function isReportName(name) {
    if (!name.endsWith('.md'))
        return false;
    if (/operation-log/i.test(name))
        return false;
    if (/\.bak[-.]/i.test(name) || name.endsWith('~'))
        return false;
    return true;
}
/**
 * Copy reports from `sources` into `target`.
 * @param target - the default workspace root; its `reports/` is the destination.
 * @param sources - older directories to drain, each with a rename label.
 * @returns counts of what happened, for the startup log.
 */
export function consolidateReports(target, sources) {
    const result = { copied: 0, renamed: 0, identical: 0, skipped: 0 };
    const root = String(target || '').trim();
    if (root.length === 0)
        return result;
    const dest = join(root, 'reports');
    try {
        mkdirSync(dest, { recursive: true });
    }
    catch {
        return result;
    }
    // Existing target files by name and by content, so an identical copy is never
    // duplicated and a different one never overwrites.
    const byName = new Map();
    // Content already present anywhere in the target, whatever it was named.
    // Without this a renamed copy looks new on the next run and gets copied again.
    const seenDigest = new Set();
    for (const name of readdirSync(dest)) {
        if (!name.endsWith('.md'))
            continue;
        try {
            const digest = digestOf(join(dest, name));
            byName.set(name, digest);
            seenDigest.add(digest);
        }
        catch { /* unreadable: ignore */ }
    }
    for (const source of sources) {
        const dir = String(source.dir || '').trim();
        if (dir.length === 0 || !existsSync(dir))
            continue;
        let names;
        try {
            names = readdirSync(dir);
        }
        catch {
            continue;
        }
        for (const name of names) {
            if (!isReportName(name)) {
                result.skipped += 1;
                continue;
            }
            const from = join(dir, name);
            let info;
            try {
                info = statSync(from);
            }
            catch {
                result.skipped += 1;
                continue;
            }
            if (!info.isFile()) {
                result.skipped += 1;
                continue;
            }
            let digest;
            try {
                digest = digestOf(from);
            }
            catch {
                result.skipped += 1;
                continue;
            }
            const existing = byName.get(name);
            if (seenDigest.has(digest)) {
                result.identical += 1;
                continue;
            }
            let finalName = name;
            if (existing !== undefined) {
                // Same period, different body: keep both, labelled by where it came from.
                const stem = basename(name, extname(name));
                const ext = extname(name);
                const label = String(source.label || 'copy').replace(/[^a-z0-9-]/gi, '') || 'copy';
                finalName = `${stem}--${label}${ext}`;
                let n = 2;
                while (byName.has(finalName)) {
                    finalName = `${stem}--${label}-${n}${ext}`;
                    n += 1;
                }
            }
            try {
                copyFileSync(from, join(dest, finalName));
                byName.set(finalName, digest);
                seenDigest.add(digest);
                if (finalName === name)
                    result.copied += 1;
                else
                    result.renamed += 1;
            }
            catch {
                result.skipped += 1;
            }
        }
    }
    return result;
}
/**
 * Where older builds left reports, keyed by a label used when renaming.
 * Paths that do not exist are skipped by {@link consolidateReports}.
 */
export function legacyReportSources(home) {
    const base = String(home || '').trim();
    if (base.length === 0)
        return [];
    return [
        { dir: join(base, 'automation', 'digital-twin-intel-pipeline', 'reports'), label: 'legacy-pipeline' },
        { dir: join(base, 'bot', 'workspace', 'reports'), label: 'bot-workspace' },
    ];
}
