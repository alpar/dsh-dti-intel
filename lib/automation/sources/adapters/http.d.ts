import type { SourceErrorKind } from '../types.js';
export interface FetchTextDeps {
    fetchImpl?: typeof fetch;
    lookupHost?: (hostname: string) => Promise<readonly string[]>;
    timeoutMs?: number;
    maxChars?: number;
}
export interface FetchTextOptions {
    allowedHosts: readonly string[];
    headers?: Record<string, string>;
    /** Defaults to GET. POST is used by JSON search endpoints that reject query strings. */
    method?: 'GET' | 'POST';
    body?: string;
    signal?: AbortSignal;
    timeoutMs?: number;
    maxChars?: number;
}
export type FetchTextResult = {
    ok: true;
    text: string;
    status: number;
    url: string;
    setCookie?: readonly string[];
} | {
    ok: false;
    kind: SourceErrorKind;
    message: string;
};
export declare function hostAllowed(hostname: string, allowedHosts: readonly string[]): boolean;
export declare function isPrivateAddress(address: string): boolean;
export declare function fetchText(urlString: string, options: FetchTextOptions, deps?: FetchTextDeps): Promise<FetchTextResult>;
