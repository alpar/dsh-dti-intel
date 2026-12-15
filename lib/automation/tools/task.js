/**
 * Local task-table tools.
 *
 * `dti_task_create` and `dti_task_list` read and write the plugin's own task
 * store; the host schedule service is never touched.
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { unresolvedVars } from '../tasks/template-engine.js';
import { invalidInput } from '../errors.js';
import { nextFireAt } from '../scheduling/schedule-calc.js';
import { renderJson } from './types.js';
export function registerTaskTools(ctx, deps) {
    ctx.tools.register(defineTool({
        name: 'dti_task_create',
        description: deps.t('tools.taskCreate'),
        parameters: {
            id: { type: 'string', required: true, description: deps.t('params.templateId') },
            // No date/runId/week/month: the order is static and prompt-builder renders
            // the placeholders per run, so a creation-time date did nothing. Advertising
            // it as "the first run date" was a lie callers could not detect.
            cwd: { type: 'string', description: deps.t('params.cwd') },
        },
        output: {
            render: renderJson,
            schema: {
                type: 'object',
                additionalProperties: false,
                properties: {
                    id: { type: 'string', required: true },
                    title: { type: 'string', required: true },
                    status: { type: 'string', required: true },
                    scheduledAt: { type: 'string', required: true },
                },
            },
        },
        async execute(args) {
            const list = await deps.templates();
            const template = list.find(t => t.id === args.id);
            if (!template)
                throw invalidInput(deps.t('errors.unknownTemplate', { id: args.id }), { id: args.id });
            // The order is the authored instruction; the body is plugin-owned
            // scaffolding marked as background. Storing the rendered body as the
            // order baked one run's date and run id into the task, and prompt-builder
            // then emitted its own header around it — the whole prompt twice.
            const instruction = template.instruction.trim();
            const body = template.body.trim();
            // Runtime variables are resolved by prompt-builder per run; only an
            // unknown placeholder blocks creation.
            const RUN_VARS = ['date', 'week', 'month', 'runId', 'issue', 'issueNo', 'workspaceRoot', 'reportRoot'];
            const unresolved = unresolvedVars(body).filter(key => !RUN_VARS.includes(key));
            if (unresolved.length > 0)
                throw invalidInput(deps.t('errors.unresolvedVars', { vars: unresolved.join(',') }), { unresolved });
            // S7b: the local task table replaces the host carrier. `enableTemplate`
            // creates (or reuses) the builtin row; prompt-builder renders the
            // placeholders per run, so nothing run-specific is frozen here.
            const svc = await deps.service();
            const created = await svc.enableTemplate(template.id);
            const output = template.output.trim();
            const patch = { instruction, ...(body ? { context: body } : {}), ...(output ? { output } : {}) };
            const task = await svc.patch(created.id, patch);
            const scheduledAt = nextFireAt(task.trigger, new Date());
            deps.log('info', deps.t('logs.taskCreated'), { id: task.id, template: template.id });
            return {
                id: task.id,
                title: task.title,
                status: task.state,
                scheduledAt: scheduledAt ? scheduledAt.toISOString() : '',
            };
        },
    }));
    ctx.tools.register(defineTool({
        name: 'dti_task_list',
        description: deps.t('tools.taskList'),
        parameters: {
            active: { type: 'boolean', description: deps.t('params.active') },
        },
        output: {
            render: renderJson,
            schema: {
                type: 'object',
                additionalProperties: false,
                properties: {
                    tasks: { type: 'array', required: true, items: { type: 'object', additionalProperties: true, properties: {} } },
                    total: { type: 'number', required: true },
                },
            },
        },
        async execute(args) {
            // S7b: list the local task table, never the host schedule. `active` keeps
            // its old meaning: true = active only, false = everything not active.
            const svc = await deps.service();
            const all = await svc.list();
            const tasks = args.active === undefined
                ? all
                : all.filter(task => (task.state === 'active') === Boolean(args.active));
            deps.log('info', deps.t('logs.taskListed'), { total: tasks.length });
            return { tasks, total: tasks.length };
        },
    }));
}
