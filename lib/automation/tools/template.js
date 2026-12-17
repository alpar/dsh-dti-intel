/**
 * Template discovery and preview tools.
 *
 * Both tools stay on the render path the scheduler uses: preview must match
 * exactly what a scheduled run receives, including the layered run prompt.
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { buildRunPrompt } from '../roles/prompt-builder.js';
import { getRuntimeConfig } from '../../config/index.js';
import { defaultVars, unresolvedVars } from '../tasks/template-engine.js';
import { TASK_PREFIX } from '../tasks/task-model.js';
import { invalidInput } from '../errors.js';
import { renderJson } from './types.js';
export function registerTemplateTools(ctx, deps) {
    ctx.tools.register(defineTool({
        name: 'dti_template_list',
        description: deps.t('tools.templateList'),
        parameters: {},
        output: {
            render: renderJson,
            schema: {
                type: 'object',
                additionalProperties: false,
                properties: {
                    templates: { type: 'array', required: true, items: { type: 'object', additionalProperties: true, properties: {} } },
                    total: { type: 'number', required: true },
                },
            },
        },
        async execute() {
            const list = await deps.templates();
            return {
                templates: list.map(t => ({
                    id: t.id, title: t.title, description: t.description, cadence: t.cadence,
                    time: t.time, timezone: t.timezone,
                    output: t.output, variables: t.variables,
                })),
                total: list.length,
            };
        },
    }));
    ctx.tools.register(defineTool({
        name: 'dti_template_preview',
        description: deps.t('tools.templatePreview'),
        parameters: {
            id: { type: 'string', required: true, description: deps.t('params.templateId') },
            date: { type: 'string', description: deps.t('params.date') },
            runId: { type: 'string', description: deps.t('params.runId') },
            week: { type: 'string', description: deps.t('params.week') },
            month: { type: 'string', description: deps.t('params.month') },
            workspaceRoot: { type: 'string', description: deps.t('params.workspaceRoot') },
        },
        output: {
            render: renderJson,
            schema: {
                type: 'object',
                additionalProperties: false,
                properties: {
                    id: { type: 'string', required: true },
                    title: { type: 'string', required: true },
                    prompt: { type: 'string', required: true },
                    unresolved: { type: 'array', required: true, items: { type: 'string' } },
                },
            },
        },
        async execute(args) {
            const list = await deps.templates();
            const template = list.find(t => t.id === args.id);
            if (!template)
                throw invalidInput(deps.t('errors.unknownTemplate', { id: args.id }), { id: args.id });
            // Preview must show what a run receives: the authored order, with the
            // scaffolding in the background section. Rendering the body as the order
            // made the preview a wall of run metadata instead of the task itself.
            // The vars are only for this sample render — nothing is stored.
            const RUN_VARS = ['date', 'week', 'month', 'runId', 'issue', 'issueNo', 'workspaceRoot', 'reportRoot'];
            const unresolvedList = unresolvedVars(template.body).filter(key => !RUN_VARS.includes(key));
            const vars = defaultVars(template, args, { workspaceRoot: String(args.workspaceRoot || process.cwd()) });
            const sampleAt = Date.parse(String(vars.date) + 'T' + String(template.time || '08:00') + ':00+08:00');
            // Preview must match what a scheduled run actually receives: the layered
            // contract, not the bare template body. One builder for every surface.
            const prompt = buildRunPrompt({
                id: template.id,
                title: TASK_PREFIX + template.title,
                description: template.description,
                instruction: template.instruction.trim(),
                context: template.body.trim(),
                output: template.output.trim(),
                category: template.category || template.cadence,
                runId: vars.runId,
                occurrence: vars.runId,
                trigger: 'scheduled',
                cadence: template.cadence,
                profileName: 'desktop',
                now: Number.isFinite(sampleAt) ? sampleAt : Date.now(),
                timeZone: template.timezone || deps.config.timezone,
                timeoutMinutes: 60,
                idleMinutes: 5,
                pushEnabled: getRuntimeConfig().pushEnabled,
                // A preview has no run history of its own: it shows issue 1, which is
                // what a first run would print. The real number comes from the workspace
                // at run time (see session-runner's publishedReports).
                published: [],
            });
            deps.log('info', deps.t('logs.templateRendered'), { id: template.id, unresolved: unresolvedList.length });
            return { id: template.id, title: template.title, prompt, unresolved: unresolvedList };
        },
    }));
}
