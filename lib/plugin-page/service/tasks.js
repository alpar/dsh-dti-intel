/**
 * Tasks service: the local task table is the single source of truth. This file
 * owns listing, prompt preview, notifications and every write route the Tasks
 * tab calls. Response shapes and status mappings are unchanged from the
 * pre-split handler.
 */
import { getRuntimeConfig } from '../../config/index.js';
import { ERROR_CODES } from '../contract.js';
import { badRequest } from '../errors.js';
import { extractInstruction } from '../prompt.js';
import { templateTiming, unresolvedPlaceholders } from '../server/index.js';
function errorCode(error) {
    if (error && typeof error === 'object') {
        const code = error.code;
        if (typeof code === 'string' && code.length > 0)
            return code;
    }
    return undefined;
}
function errorMessage(error) {
    return error instanceof Error ? error.message : String(error);
}
export function createTasksService(ctx) {
    return {
        async 'tasks.list'(request) {
            // S7: the local task table is the list. No host carrier join remains.
            // A single unreadable row should degrade this tab, not the home page.
            let tasks = [];
            let taskError = false;
            try {
                tasks = await ctx.listPageTasks();
            }
            catch {
                taskError = true;
            }
            request.json(200, { tasks, total: tasks.length, unavailable: taskError });
        },
        async 'tasks.prompt'(request) {
            // Preview of what a run would actually send: the stored order plus the
            // runtime contract. Read-only, so the form shows both without saving.
            const id = request.url.searchParams.get('id') || '';
            const svc = await ctx.getTaskService();
            const task = await svc.get(id);
            if (!task) {
                request.json(404, { error: ERROR_CODES.taskNotFound, id });
                return;
            }
            request.json(200, { id, instruction: task.instruction, assembled: await svc.promptFor(task) });
        },
        async 'tasks.notifications'(request) {
            // The task detail page owns only these switches; the webhook itself stays
            // in plugin config, so this endpoint never accepts a URL.
            const svc = await ctx.getTaskService();
            const body = await request.body();
            const id = String(body.id ?? '');
            if (!id)
                throw badRequest('id is required');
            const incoming = body.notifications;
            if (incoming === null || typeof incoming !== 'object')
                throw badRequest('notifications must be an object');
            // Only the four known switches, and only booleans: anything else would
            // let the page smuggle a delivery target into the task record.
            const allowed = ['inApp', 'onFailure', 'onSuccess', 'feishu'];
            const next = {};
            for (const key of allowed) {
                const value = incoming[key];
                if (typeof value === 'boolean')
                    next[key] = value;
            }
            if (Object.keys(next).length === 0)
                throw badRequest('no known switch supplied');
            try {
                const resolved = await svc.patch(id, { notifications: next });
                request.json(200, { id, notifications: resolved.notifications });
            }
            catch (error) {
                request.json(400, { error: ERROR_CODES.patchFailed, reason: errorMessage(error) });
            }
        },
        async 'tasks.save'(request) {
            const body = await request.body();
            const id = String(body.id ?? '');
            if (!id)
                throw badRequest('id is required');
            const wire = {};
            if (typeof body.title === 'string')
                wire.title = body.title.trim();
            // The form only edits the order. The contract is rebuilt from the stored
            // fields on every read/run, so an edit cannot strip it.
            if (typeof body.prompt === 'string')
                wire.instruction = extractInstruction(body.prompt).trim();
            if (typeof body.description === 'string')
                wire.description = body.description;
            if (typeof body.category === 'string')
                wire.category = body.category;
            if (typeof body.workspace === 'string')
                wire.workspace = body.workspace.trim();
            if (typeof body.workspaceTitle === 'string')
                wire.workspaceTitle = body.workspaceTitle.trim();
            if (typeof body.mode === 'string')
                wire.mode = body.mode.trim();
            const trigger = ctx.triggerFromTiming(body.timing, body.timeZone === undefined ? undefined : String(body.timeZone))
                || (body.trigger && typeof body.trigger === 'object' ? body.trigger : undefined);
            // The page states the day-of-month directly. Cron cannot spell "last day",
            // and reading a numeric 28 back would turn a real 28th into one, so this
            // explicit value wins over anything derived from the expression.
            if (trigger !== undefined && body.dayOfMonth !== undefined
                && String(trigger.cadence || '') === 'monthly') {
                const raw = body.dayOfMonth;
                trigger.dayOfMonth = raw === 'last'
                    ? 'last'
                    : (Number.isFinite(Number(raw)) ? Math.min(31, Math.max(1, Math.round(Number(raw)))) : 1);
            }
            if (trigger !== undefined)
                wire.trigger = trigger;
            if (body.notifications && typeof body.notifications === 'object')
                wire.notifications = body.notifications;
            if (body.limits && typeof body.limits === 'object')
                wire.limits = body.limits;
            try {
                const result = await (await ctx.getTaskService()).patch(id, wire);
                request.json(200, { result });
            }
            catch (error) {
                const code = errorCode(error);
                const status = code === 'NOT_FOUND' ? 404 : (code === 'INVALID_INPUT' ? 400 : 422);
                request.json(status, { error: code || ERROR_CODES.saveFailed, message: errorMessage(error) });
            }
        },
        async 'tasks.create'(request) {
            // Custom task creation from the "new task" modal. This is distinct from
            // template activation: the user typed the title and instruction.
            const body = await request.body();
            try {
                const result = await (await ctx.getTaskService()).create({
                    title: String(body.title ?? '').trim(),
                    description: String(body.description ?? '').trim(),
                    instruction: String(body.instruction ?? '').trim(),
                    category: String(body.category ?? 'research'),
                    workspace: String(body.workspace ?? '').trim(),
                    workspaceTitle: String(body.workspaceTitle ?? '').trim(),
                    mode: String(body.mode ?? '').trim() || 'dsh-dti-intel',
                    trigger: body.trigger,
                    notifications: body.notifications,
                    limits: body.limits,
                });
                request.json(200, { task: result });
            }
            catch (error) {
                const code = errorCode(error);
                const status = code === 'INVALID_INPUT' ? 400 : 422;
                request.json(status, { error: code || ERROR_CODES.createFailed, message: errorMessage(error) });
            }
        },
        async 'tasks.copyByTemplate'(request) {
            // Copy a built-in template straight into an editable custom task without
            // first enabling it (CapGen's "copy as my task" from the template list).
            const svc = await ctx.getTaskService();
            const body = await request.body();
            const templateId = String(body.templateId ?? '');
            const template = ctx.listAllTemplates().find(row => row.id === templateId);
            if (template === undefined) {
                request.json(404, { error: ERROR_CODES.templateNotFound, templateId });
                return;
            }
            // Two layers, kept apart the way CapGen keeps them: the order the user
            // may edit, and the plugin-owned execution scaffolding. The scaffolding
            // must never become the order — it carries the run header, run_id and the
            // pipeline root, so promoting it duplicated the whole prompt and showed a
            // run transcript where the user's own instruction belongs. It rides in the
            // contract's background section instead, which is marked as data, and it
            // keeps its {{placeholders}}: rendering here would freeze the creation
            // moment's run id into a task that runs every day. prompt-builder renders
            // them per run.
            const executionLogic = template.body ? template.body.trim() : '';
            const instruction = template.instruction
                || (template.body ? '' : String(template.prompt || '').trim())
                || String(template.summary || template.title || '').trim();
            try {
                const created = await svc.create({
                    title: String(template.title || '').slice(0, 40) + String(body.copySuffix || '（副本）').slice(0, 20),
                    description: template.summary || '',
                    instruction,
                    ...(executionLogic ? { context: executionLogic } : {}),
                    ...(template.output && String(template.output).trim() ? { output: String(template.output).trim() } : {}),
                    category: template.category || template.cadence || 'daily',
                    trigger: {
                        cadence: template.cadence || 'daily',
                        time: template.time || (template.cadence === 'weekly'
                            ? (String(ctx.defaultSchedule.weekly).split(' ').pop() || '09:00')
                            : ctx.defaultSchedule.daily),
                        timeZone: template.timeZone || 'Asia/Shanghai',
                        weekdays: template.weekdays || [],
                        // A monthly copy without its day silently fires on the 1st.
                        ...(template.cadence === 'monthly' && template.dayOfMonth !== undefined
                            ? { dayOfMonth: template.dayOfMonth }
                            : {}),
                    },
                });
                const paused = await svc.setState(created.id, 'paused');
                request.json(200, {
                    id: paused.id, carrierId: paused.carrierId, title: paused.title,
                    origin: paused.origin, state: paused.state,
                });
            }
            catch (error) {
                request.json(422, { error: errorCode(error) || ERROR_CODES.copyFailed, message: errorMessage(error) });
            }
        },
        async 'tasks.copy'(request) {
            // CapGen copy-as-mine: a builtin becomes an editable, paused custom task.
            const svc = await ctx.getTaskService();
            const body = await request.body();
            const id = String(body.id ?? '');
            if (!id)
                throw badRequest('id is required');
            try {
                const copied = await svc.copy(id);
                request.json(200, {
                    id: copied.id, carrierId: copied.carrierId, title: copied.title,
                    origin: copied.origin, state: copied.state,
                });
            }
            catch (error) {
                request.json(errorCode(error) === 'NOT_FOUND' ? 404 : 422, {
                    error: errorCode(error) || ERROR_CODES.copyFailed,
                    message: errorMessage(error),
                });
            }
        },
        async 'tasks.hibernate'(request) {
            // Restore a builtin to its dormant definition, clearing overrides.
            const svc = await ctx.getTaskService();
            const body = await request.body();
            const id = String(body.id ?? '');
            if (!id)
                throw badRequest('id is required');
            try {
                const task = await svc.hibernate(id);
                request.json(200, { id: task.id, title: task.title, state: task.state });
            }
            catch (error) {
                request.json(errorCode(error) === 'NOT_FOUND' ? 404 : 422, {
                    error: errorCode(error) || ERROR_CODES.hibernateFailed,
                    message: errorMessage(error),
                });
            }
        },
        async 'tasks.sync'(request) {
            // Re-apply the current template to a builtin task, keeping its state.
            const svc = await ctx.getTaskService();
            const body = await request.body();
            const id = String(body.id ?? '');
            if (!id)
                throw badRequest('id is required');
            try {
                const task = await svc.syncTemplate(id);
                request.json(200, { id: task.id, title: task.title, state: task.state });
            }
            catch (error) {
                request.json(errorCode(error) === 'NOT_FOUND' ? 404 : 422, {
                    error: errorCode(error) || ERROR_CODES.syncFailed,
                    message: errorMessage(error),
                });
            }
        },
        async 'tasks.action'(request) {
            const body = await request.body();
            const id = String(body.id ?? '');
            const action = String(body.action ?? '');
            if (!id || !action)
                throw badRequest('id and action are required');
            const svc = await ctx.getTaskService();
            try {
                if (action === 'run') {
                    const result = await svc.run(id);
                    request.json(200, { result });
                    return;
                }
                if (action === 'duplicate') {
                    // Copy the stored task fields; only the title gets a suffix so the
                    // copy is distinguishable. The duplicate starts paused.
                    const source = await svc.get(id);
                    if (!source) {
                        request.json(404, { error: ERROR_CODES.taskNotFound, id });
                        return;
                    }
                    // The suffix is display text, so the page supplies it in its own
                    // language; the zh default keeps the API usable without one.
                    const copySuffix = String(body.copySuffix || '（副本）').slice(0, 20);
                    const baseTitle = String(source.title || '').replace(/（副本）$/, '').replace(/\s*\(Copy\)$/i, '');
                    const result = await svc.create({
                        title: baseTitle + copySuffix,
                        description: source.description,
                        instruction: source.instruction,
                        category: source.category,
                        workspace: source.workspace,
                        workspaceTitle: source.workspaceTitle,
                        mode: source.mode,
                        trigger: source.trigger,
                        notifications: source.notifications,
                        limits: source.limits,
                    });
                    const paused = await svc.setState(result.id, 'paused');
                    request.json(200, { result: paused });
                    return;
                }
                if (action === 'pause' || action === 'resume') {
                    const result = await svc.setState(id, action === 'resume' ? 'active' : 'paused');
                    request.json(200, { result });
                    return;
                }
                if (action === 'delete') {
                    const result = await svc.remove(id);
                    request.json(200, { result });
                    return;
                }
                request.json(400, { error: ERROR_CODES.unknownAction, action });
            }
            catch (error) {
                const code = errorCode(error);
                const status = code === 'NOT_FOUND' ? 404 : (code === 'UPSTREAM' ? 503 : 422);
                request.json(status, { error: code || ERROR_CODES.actionFailed, message: errorMessage(error) });
            }
        },
        async 'tasks.fromTemplate'(request) {
            const body = await request.body();
            const templateId = String(body.templateId ?? '');
            if (!templateId || !/^[\w.-]+$/.test(templateId))
                throw badRequest('templateId is required');
            // Re-read the template on the host: the timing must come from the file
            // the service is actually scheduled against, not from the browser.
            const template = ctx.listAllTemplates().find(row => row.id === templateId);
            if (!template) {
                request.json(404, { error: ERROR_CODES.templateNotFound, templateId });
                return;
            }
            // A listed row already carries a resolved timing; re-deriving from the
            // row object would lose its cadence and silently fall back to daily.
            const timing = template.timing || templateTiming(template, template.timeZone);
            if (!timing) {
                request.json(422, { error: ERROR_CODES.templateHasNoTiming, templateId });
                return;
            }
            // The template card is an entry point, not a submit button. The detail
            // screen may override title/description/instruction/category/trigger;
            // keep the template body as the immutable execution context.
            const rawTitle = String(body.title ?? '').trim() || template.title;
            // CapGen model: the instruction is the authored order, and the body is
            // plugin-owned execution scaffolding carried on the definition. The user
            // may override the order here; the scaffolding stays inherited, so a
            // template fix reaches this task without a re-add.
            const instruction = String(body.instruction ?? '').trim()
                || template.instruction
                || String(template.prompt || '').trim()
                || String(template.summary || template.title || '').trim();
            // The class follows the rule actually derived: a JSON weekly template
            // must not fall back to the daily guidance just because it has no
            // `cadence` field.
            const timingKind = timing.kind === 'cron' ? 'monthly' : String(timing.kind || '');
            // `template.category` is a display label in markdown frontmatter, not
            // the DTI category code; the cadence is the only safe code source here.
            const category = String(body.category ?? '').trim() || template.cadence || timingKind || 'daily';
            // The add flow may carry the schedule the user edited while the template
            // was dormant, in either shape: a `trigger` object (DTI's own model) or a
            // `timing` block (the shape the config screen builds). Without this the
            // task was added on the template's default schedule and the edit vanished.
            const overrideTrigger = body.trigger && typeof body.trigger === 'object'
                ? body.trigger
                : (body.timing && typeof body.timing === 'object'
                    ? ctx.triggerFromTiming(body.timing, template.timeZone)
                    : undefined);
            try {
                const svc = await ctx.getTaskService();
                const created = await svc.enableTemplate(templateId);
                const trigger = overrideTrigger || ctx.triggerFromTiming(timing, template.timeZone);
                const description = body.description !== undefined
                    ? String(body.description).trim().slice(0, 500)
                    : (template.summary ? String(template.summary).slice(0, 500) : '');
                // The template form may leave the workspace blank: fall back to the
                // plugin's configured default workspace so templates land in one place.
                const requestedWorkspace = body.workspace !== undefined ? String(body.workspace).trim() : '';
                const effectiveWorkspace = requestedWorkspace || getRuntimeConfig().defaultWorkspace || '';
                const effectiveTitle = body.workspaceTitle !== undefined
                    ? String(body.workspaceTitle).trim()
                    : (effectiveWorkspace ? ctx.getWorkspaceTitle(effectiveWorkspace) : '');
                const notifications = body.notifications && typeof body.notifications === 'object' ? body.notifications : undefined;
                const patched = await svc.patch(created.id, {
                    title: rawTitle,
                    instruction,
                    category,
                    ...(effectiveWorkspace ? { workspace: effectiveWorkspace, workspaceTitle: effectiveTitle } : {}),
                    ...(description ? { description } : {}),
                    ...(trigger ? { trigger } : {}),
                    ...(notifications ? { notifications } : {}),
                });
                // The body already rides on the template definition as the background
                // section. Copying it onto the row would shadow that definition, and the
                // task would keep the first version forever — the exact staleness this
                // split exists to avoid. Only the revision stamp is per task.
                await ctx.taskStore.patch(patched.id, row => ({
                    ...row,
                    templateVersion: Number(template.version) || 1,
                }));
                const result = await svc.get(patched.id);
                const RUN_VARS = ['date', 'week', 'month', 'runId', 'issue', 'issueNo', 'workspaceRoot', 'reportRoot'];
                request.json(200, { result, templateId, unresolved: unresolvedPlaceholders(instruction).filter(k => !RUN_VARS.includes(k)) });
            }
            catch (error) {
                const code = errorCode(error);
                request.json(code === 'NOT_FOUND' ? 404 : 422, {
                    error: code || ERROR_CODES.templateCreateFailed,
                    message: errorMessage(error),
                });
            }
        },
    };
}
