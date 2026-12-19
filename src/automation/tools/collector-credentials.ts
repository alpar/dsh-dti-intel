/**
 * Resolve the GitHub token a collector run needs, without writing it to disk.
 *
 * CapGen's precedent is the reason for this shape: its Python child only gets a
 * minimal environment allow-list, and every secret stays in the Node process
 * that owns it. A `--token` argv entry is visible in `ps` to the same user, and a
 * temp file survives crashes, backups and disk forensics. So neither is used:
 * the token is written to the child's stdin, read once, and never stored.
 *
 * Lookup order matches CapGen: the host credentials service (the encrypted
 * record store behind `dti_secret_set`) first, then `GITHUB_TOKEN`. No token is
 * not an error — the collector degrades to anonymous access and reports the 403
 * it earns, which is the signal the operator needs to configure one.
 */
import type { CredentialsLike } from './types.js'

/** The ref the settings page and the collector agree on. */
export const GITHUB_TOKEN_REF = 'GITHUB_TOKEN'

/** The credentials surface this helper needs: `describe` is not enough. */
export interface CredentialResolver {
  resolve?: (ref: string) => Promise<{ value?: string; source?: string } | undefined>
}

/** Read one secret, encrypted storage first and the environment second. */
export async function resolveSecret(
  credentials: CredentialResolver | undefined,
  ref: string,
): Promise<string> {
  try {
    const resolved = await credentials?.resolve?.(ref)
    const value = String(resolved?.value || '').trim()
    if (value.length > 0) return value
  } catch {
    // Fall through to the environment: a failed store read must not hide a token
    // the operator already exported.
  }
  return String(process.env[ref] || '').trim()
}

/** Narrow a plugin context's credentials service to the resolver shape. */
export function asResolver(credentials: CredentialsLike | undefined): CredentialResolver | undefined {
  const candidate = credentials as unknown as CredentialResolver | undefined
  return candidate !== undefined && typeof candidate.resolve === 'function' ? candidate : undefined
}
