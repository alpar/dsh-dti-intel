/**
 * One workspace, one spelling.
 *
 * macOS exposes the same directory under both `/tmp/...` and its canonical
 * `/private/tmp/...` form, and the host normalises the path it records while a
 * caller may still hold the unnormalised form. Any workspace comparison (the
 * report index, the edition counter) that compares the raw strings treats one
 * workspace as two: the report index stores the same report twice and the
 * edition number restarts. Resolve symlinks before comparing.
 */
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
/**
 * Canonical form of a workspace path: the real path when it exists, otherwise
 * a lexically normalised absolute path. An empty or blank value stays empty.
 */
export function canonicalWorkspacePath(value) {
    const raw = String(value ?? '').trim();
    if (raw === '')
        return '';
    try {
        return realpathSync(raw);
    }
    catch {
        // A deleted workspace has no real path; the lexical form still compares
        // equal to itself, which is all the caller needs for an exact match.
        return resolve(raw);
    }
}
