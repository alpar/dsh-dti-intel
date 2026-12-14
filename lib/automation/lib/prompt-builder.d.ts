/**
 * Markdown syntax every report obeys, whatever its class.
 *
 * These are form rules, not content ones: they exist because the renderer and
 * the acceptance gate both act on them. They live here, injected per run, so a
 * task template only has to say what to write — not how the file must be
 * shaped. Keeping them in templates meant the same paragraph was copied into
 * fourteen files and drifted.
 */
export declare const REPORT_FORM_RULES: readonly string[];
/** Output requirements per task class. Generic guidance, never overrides the order. */
export declare const TASK_GUIDANCE: Readonly<Record<string, string>>;
/** The unattended-run policy id, stated so the agent can cite it. */
export declare const POLICY_ID = "automation-v1";
/**
 * The global push gate, stated as a hard run rule. It is the prefix of every
 * task-level push switch: off means no Feishu delivery at all, and this line
 * outranks any publish step in the task instruction. Exported for tests.
 *
 * The plugin resolves BOTH switches before the run starts, so this line states
 * the verdict instead of asking the agent to check it. It used to say the task
 * switch "must also be on", which read as homework: a run reported it could not
 * read that state through any tool and fell back to "the master switch is on
 * plus the task instruction allows it". The agent has no tool that exposes task
 * notifications — the prompt is the only channel that can tell it, and it must
 * say so plainly.
 */
export declare function PUSH_GATE_LINE(enabled: boolean, taskFeishu?: boolean): string;
export declare const ROLE_LINE: string;
/** Dynamic input accepted by the prompt builder; every field is normalized below. */
export interface RunPromptInput {
    [key: string]: unknown;
    title?: unknown;
    instruction?: unknown;
    category?: unknown;
    description?: unknown;
    id?: unknown;
    runId?: unknown;
    occurrence?: unknown;
    trigger?: unknown;
    cadence?: unknown;
    scheduledFor?: unknown;
    profileName?: unknown;
    now?: unknown;
    timeZone?: unknown;
    timeoutMinutes?: unknown;
    idleMinutes?: unknown;
    context?: unknown;
    output?: unknown;
    /**
     * The workspace this run executes in. Stored text from older builds may embed
     * a fixed root; it is rewritten onto this path. Absent means "no rewrite".
     */
    workspaceRoot?: unknown;
    templateVersion?: unknown;
    workspace?: unknown;
    workspaceTitle?: unknown;
    mode?: unknown;
    /** Global push gate; false forbids any Feishu delivery this run. */
    pushEnabled?: unknown;
    /**
     * The task trigger, as facts. The delivery command names its schedule and
     * zone because the send script is a separate process and cannot read the
     * task table (that lives in the host's storage domain).
     */
    schedule?: unknown;
    /** Task-level Feishu switch; both it and the global gate must be on. */
    feishuEnabled?: unknown;
    /**
     * Reports already published in this task's workspace. The issue number is
     * counted from them, so it must be the real list, not a placeholder: an empty
     * list means "this is the first issue" and the prompt says so.
     */
    published?: unknown;
}
/** Quote a value so a newline cannot impersonate a section of the contract. */
export declare function promptData(value: unknown): string;
/** Local wall clock as YYYY/MM/DD HH:mm, matching the runner's own format. */
export declare function formatLocal(instant: unknown, timeZone?: unknown): string;
/**
 * Build the full layered run prompt.
 *
 * @param input.title          task title (background)
 * @param input.instruction    the order: the only executable text
 * @param input.category       task class, selects the output guidance
 * @param input.description    background note
 * @param input.id             task id (background)
 * @param input.runId          run identity
 * @param input.occurrence     occurrence key, when known
 * @param input.trigger        'scheduled' | 'manual'
 * @param input.scheduledFor   planned instant
 * @param input.profileName    profile that runs it
 * @param input.now            epoch ms
 * @param input.timeZone
 * @param input.timeoutMinutes wall-clock budget
 * @param input.idleMinutes    idle budget
 * @param input.context        verification material, data not instructions
 * @param input.workspaceRoot  this run's workspace; old absolute paths are rewritten to it
 */
export declare function buildRunPrompt(input?: RunPromptInput | null): string;
export declare function extractInstruction(prompt: unknown): string;
