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
 * GITHUB_TOKEN is DTi's own. The three search keys belonged to dsh-free-search;
 * that plugin is being removed after this round, so the Data Sources tab takes
 * over their write path before the old settings UI is gone. Other plugins'
 * secrets (Feishu, MCP, Wind/Fuyao, Magpie) stay out of this list.
 */
export declare const CREDENTIAL_FIELDS: readonly CredentialField[];
export declare function createCredentialHandlers(ctx: PageContext): PageHandlers;
