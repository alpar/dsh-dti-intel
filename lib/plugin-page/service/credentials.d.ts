import type { PageContext, PageHandlers } from './context.js';
/** One credential row the settings page may manage. */
export interface CredentialField {
    /** Host credential reference (`GITHUB_TOKEN`). */
    ref: string;
    /** What reads it, so the page can say what breaks without it. */
    purpose: string;
    /** true when the feature degrades rather than fails without the key. */
    optional: boolean;
    /** Human label for the settings row; the ref stays visible beside it. */
    label: string;
}
/**
 * Every credential this plugin resolves on its own.
 *
 * Deliberately one row: Feishu (IM plugin state), AnySearch/Wind/Fuyao (CapGen)
 * and the CX MCP header belong to the plugins that own them, so listing them
 * here would invite the page to overwrite another plugin's secret.
 */
export declare const CREDENTIAL_FIELDS: readonly CredentialField[];
export declare function createCredentialHandlers(ctx: PageContext): PageHandlers;
