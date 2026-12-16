/**
 * An in-memory domain backend, for tests and for hosts with no storage service.
 *
 * The plugin has three storage shapes in production — the host's `storageDomain`,
 * the JSON fallback in `json-domain.ts`, and this one — and they are read through
 * one interface (`DomainTable` in `domain-access.ts`). Before this module only
 * two of them could be constructed from a test: the JSON backend via
 * `openJsonDomain`, and the host backend via a hand-written stub. The in-memory
 * `Map`s that `assembly.ts` uses were private, so the shape every code path
 * actually exercises at runtime was the one shape no test could build.
 *
 * Deliberately thin: it implements `DomainTable` and nothing more, so a test that
 * passes against it is testing the callers' expectations rather than this file.
 */
import type { DomainHandle, DomainTable } from './domain-access.js';
/** One table backed by a `Map`. Keys are coerced to strings like the JSON backend. */
export declare function createMemoryTable(): DomainTable;
/**
 * A domain handle over in-memory tables.
 *
 * `table()` is provided rather than a `tables` record on purpose: that is the
 * branch `tableOrUndefined` takes for a host domain, so tests built on this
 * exercise the production path instead of the compatibility fallback.
 */
export declare function openMemoryDomain(name: string, tables: readonly string[]): DomainHandle;
