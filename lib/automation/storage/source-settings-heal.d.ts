/** Roles that must be able to call the webfetch source. Mirrors registry RETRIEVAL_ROLES. */
export declare const WEBFETCH_RETRIEVAL_ROLES: readonly string[];
export interface WebfetchGrantHealResult {
    changed: boolean;
    /** Roles added to the stored grant (empty when nothing changed). */
    added: string[];
    /** `absent` (fresh install or no stored row), `already_granted` or `done`. */
    reason: 'absent' | 'already_granted' | 'done';
}
/**
 * 把存量 webfetch 授权补齐到检索角色。只补缺口（并集），不收回任何已授权
 * 角色；写前留备份、原子替换，与 builtin-id 迁移同一套安全写法。
 */
export declare function healWebfetchGrantInFile(file: string, at?: string): WebfetchGrantHealResult;
export declare function healWebfetchGrant(domainName: string, dir?: string): WebfetchGrantHealResult;
