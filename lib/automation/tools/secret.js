/**
 * Credential status/write/clear tools.
 *
 * Secrets are write-only: `dti_secret_set` only ever returns a mask, and the
 * host credentials service owns the encrypted storage.
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { guardUpstream, invalidInput, notConfigured } from '../errors.js';
import { isObjectLike } from '../../shared/guards.js';
import { renderJson } from './types.js';
export function registerSecretTools(ctx, deps) {
    ctx.tools.register(defineTool({
        name: 'dti_secret_status',
        description: deps.t('tools.secretStatus'),
        parameters: {
            ref: { type: 'string', description: deps.t('params.ref') },
        },
        output: {
            render: renderJson,
            schema: {
                type: 'object',
                additionalProperties: false,
                properties: {
                    configured: { type: 'boolean', required: true },
                    writable: { type: 'boolean', required: true },
                    mask: { type: 'string', required: true },
                },
            },
        },
        async execute(args) {
            const ref = String(args.ref || 'FEISHU_APP_SECRET');
            const info = await guardUpstream('credentials.describe', () => deps.credentials.describe(ref));
            const record = isObjectLike(info) ? info : {};
            return { configured: Boolean(record.configured), writable: Boolean(record.writable), mask: String(record.masked || '••••••••') };
        },
    }));
    ctx.tools.register(defineTool({
        name: 'dti_secret_set',
        description: deps.t('tools.secretSet'),
        parameters: {
            value: { type: 'string', required: true, description: deps.t('params.secretValue') },
            ref: { type: 'string', description: deps.t('params.ref') },
        },
        output: {
            render: renderJson,
            schema: {
                type: 'object',
                additionalProperties: false,
                properties: {
                    ok: { type: 'boolean', required: true },
                    configured: { type: 'boolean', required: true },
                    writable: { type: 'boolean', required: true },
                    mask: { type: 'string', required: true },
                },
            },
        },
        async execute(args) {
            const ref = String(args.ref || 'FEISHU_APP_SECRET');
            const value = String(args.value || '');
            if (value.length < 8 || value.length > 256 || /\s/.test(value)) {
                throw invalidInput(deps.t('errors.invalidSecret'), { length: value.length });
            }
            if (!ref)
                throw notConfigured(deps.t('errors.emptyRef'));
            await guardUpstream('credentials.set', () => deps.credentials.set(ref, value));
            const info = await guardUpstream('credentials.describe', () => deps.credentials.describe(ref));
            const record = isObjectLike(info) ? info : {};
            deps.log('info', deps.t('logs.secretWritten'), { ref, configured: Boolean(record.configured) });
            return { ok: true, configured: Boolean(record.configured), writable: Boolean(record.writable), mask: '••••••••' };
        },
    }));
    ctx.tools.register(defineTool({
        name: 'dti_secret_clear',
        description: deps.t('tools.secretClear'),
        parameters: {
            ref: { type: 'string', description: deps.t('params.ref') },
        },
        output: {
            render: renderJson,
            schema: {
                type: 'object',
                additionalProperties: false,
                properties: {
                    ok: { type: 'boolean', required: true },
                    configured: { type: 'boolean', required: true },
                },
            },
        },
        async execute(args) {
            const ref = String(args.ref || 'FEISHU_APP_SECRET');
            if (!ref)
                throw notConfigured(deps.t('errors.emptyRef'));
            await guardUpstream('credentials.unset', () => deps.credentials.unset(ref));
            deps.log('info', deps.t('logs.secretCleared'), { ref });
            return { ok: true, configured: false };
        },
    }));
}
