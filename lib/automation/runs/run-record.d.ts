/** Dynamic row accepted by the writers; known fields are normalized below. */
export interface RunRecordInput {
    [key: string]: unknown;
    runId?: unknown;
    taskId?: unknown;
    status?: unknown;
    startedAt?: unknown;
    finishedAt?: unknown;
    durationMs?: unknown;
    errorCount?: unknown;
}
export interface RunRow extends RunRecordInput {
    runId: string;
    taskId: string;
    status: string;
    startedAt: string;
    finishedAt: string;
    durationMs: number;
    errorCount: number;
}
export interface WaveRecordInput {
    [key: string]: unknown;
    wave?: unknown;
    status?: unknown;
}
export interface WaveRow extends WaveRecordInput {
    runId: string;
    wave: number;
    status: string;
}
export interface AgentRecordInput {
    [key: string]: unknown;
    wave?: unknown;
    role?: unknown;
    id?: unknown;
    status?: unknown;
}
export interface AgentRow extends AgentRecordInput {
    runId: string;
    wave: number;
    role: string;
    status: string;
}
/**
 * Where run records live: the host's storage domain.
 *
 * A run record is persistent data — it must survive a workspace being cleaned,
 * moved, or replaced, so it cannot live in the task workspace. It lives in the
 * `runs` table beside the task table instead, one record per run id (updated in
 * place as the run progresses). The wave and agent layers ride inside that
 * record: they are small and always read together with it.
 *
 * A string root is still accepted so a test can point at a scratch directory;
 * that path is only ever a test fixture, never a production location.
 */
export interface RunTable {
    get(key: string): unknown;
    put(key: string, value: unknown): Promise<void>;
    delete(key: string): Promise<void>;
    entries(): IterableIterator<[string, unknown]>;
}
/** True when the value is a host table (the only accepted record store). */
export declare function isRunTable(value: unknown): value is RunTable;
/** Merge one run-level record into the domain row for a run. */
export declare function writeRun(runRoot: unknown, record?: RunRecordInput): Promise<RunRow>;
/** Append one wave-level record to the run's `waves` array. */
export declare function writeWave(runRoot: unknown, runId: unknown, wave?: WaveRecordInput): Promise<WaveRow>;
/** Append one agent/role-level record to the run's `agents` array. */
export declare function writeAgent(runRoot: unknown, runId: unknown, agent?: AgentRecordInput): Promise<AgentRow>;
