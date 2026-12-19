/** The ref the settings page and the collector agree on. */
export const GITHUB_TOKEN_REF = 'GITHUB_TOKEN';
/** Read one secret, encrypted storage first and the environment second. */
export async function resolveSecret(credentials, ref) {
    try {
        const resolved = await credentials?.resolve?.(ref);
        const value = String(resolved?.value || '').trim();
        if (value.length > 0)
            return value;
    }
    catch {
        // Fall through to the environment: a failed store read must not hide a token
        // the operator already exported.
    }
    return String(process.env[ref] || '').trim();
}
/** Narrow a plugin context's credentials service to the resolver shape. */
export function asResolver(credentials) {
    const candidate = credentials;
    return candidate !== undefined && typeof candidate.resolve === 'function' ? candidate : undefined;
}
