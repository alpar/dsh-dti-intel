/** The structural table surface this plugin uses. */
export interface JsonDomainTable {
    get(key: string): unknown;
    put(key: string, value: unknown): Promise<void>;
    delete(key: string): Promise<void>;
    entries(): IterableIterator<[string, unknown]>;
}
/** The opened document: one table map per declared table. */
export interface JsonDomain {
    readonly name: string;
    readonly tables: Record<string, JsonDomainTable>;
    close(): Promise<void>;
}
/** The host's storages directory, honouring `DSH_HOME` the way the host does. */
export declare function storagesDir(env?: NodeJS.ProcessEnv): string;
/**
 * Open (or create) a domain-shaped JSON document.
 * @param name - domain name; also the file name (`<name>.json`).
 * @param version - declared domain version, written into the document.
 * @param tables - table names to declare; missing ones start empty.
 */
export declare function openJsonDomain(name: string, version: number, tables: readonly string[]): JsonDomain;
