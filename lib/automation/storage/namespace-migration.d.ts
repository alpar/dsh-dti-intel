/** 回退前的 domain 名，也是旧数据文件的名字。 */
export declare const LEGACY_DOMAIN_NAME = "ddi_automation";
/** 回退前的租约目录名。 */
export declare const LEGACY_LOCK_DIR = "ddi_automation-locks";
/** 内置任务 id 的旧前缀：`dti_builtin_<模板id>`。 */
export declare const LEGACY_BUILTIN_PREFIX = "dti_builtin_";
/** 内置任务 id 的新前缀：`builtin_<模板id>`。 */
export declare const BUILTIN_PREFIX = "builtin_";
/**
 * 去掉内置任务 id 前面的命名空间前缀。
 *
 * `dti_builtin_dti-daily-news` → `builtin_dti-daily-news`。只认整段前缀，
 * 普通任务的 `dti_xxxx` 不受影响。
 * @param text - 任务 id 或含它的字符串。
 * @returns 改写后的字符串；没有旧前缀时原样返回。
 */
export declare function stripBuiltinPrefix(text: string): string;
/**
 * 改写一段文本里的旧命名空间前缀。
 *
 * 只处理分隔符形式：`ddi_builtin_x` → `dti_builtin_x`，`ddi:task:slot` →
 * `dti:task:slot`。`reddit`、`additional` 这类词里连着出现的 `ddi` 不受影响。
 * @param text - 待改写的字符串。
 * @returns 改写后的字符串；没有旧前缀时原样返回。
 */
export declare function rewriteNamespaceText(text: string): string;
/**
 * 递归改写一份记录的命名空间。
 *
 * 键也要改：任务表、调度水位都拿标识当键。数组与纯对象逐层下探，其他值
 * 原样返回。
 * @param value - 反序列化后的记录。
 * @returns 改名后的新值，不修改入参。
 */
export declare function rewriteNamespace<T>(value: T): T;
/** 迁移结果。`reason` 说明为什么动或没动，日志与测试都读它。 */
export interface NamespaceMigrationResult {
    migrated: boolean;
    reason: 'done' | 'target_exists' | 'source_missing' | 'failed';
    from?: string;
    to?: string;
    backup?: string;
    message?: string;
}
/**
 * 把旧命名空间的 domain 文档搬到新名字下。
 *
 * 目标已存在时不覆盖：那说明迁移做过，或者新数据是现写的。来源缺失时什么
 * 也不做（全新安装）。任何一步失败都保留旧文档，只报告失败。
 * @param targetName - 新 domain 名，也是新文件名。
 * @param legacyName - 旧 domain 名，默认 {@link LEGACY_DOMAIN_NAME}。
 * @param dir - storages 目录，默认取 {@link storagesDir}。
 * @returns 迁移结果。
 */
export declare function migrateNamespaceDocument(targetName: string, legacyName?: string, dir?: string): NamespaceMigrationResult;
/**
 * 把旧的租约目录改名。
 *
 * 租约是一次性的短期锁，内容不需要改写；挪到新名字下只是为了不再留下旧
 * 命名空间的痕迹。目标已存在或来源缺失时什么都不做。
 * @param targetName - 新 domain 名（目录是 `<name>-locks`）。
 * @param dir - storages 目录。
 * @returns 是否真的改了一个目录。
 */
export declare function migrateLockDirectory(targetName: string, dir?: string): boolean;
/**
 * 就地清理一个 domain 文档里的重复旧键，写前留备份。
 * @param file - 文档路径。
 * @returns 是否真的改了文件。
 */
export declare function purgeLegacyKeysInFile(file: string): boolean;
/** 内置前缀迁移的结果：改了多少项，日志与测试都读它。 */
export interface BuiltinMigrationResult {
    changed: boolean;
    tasks: number;
    runs: number;
    scheduler: number;
}
/**
 * 把 domain 文档里的内置任务 id 换成 `builtin_` 前缀。
 *
 * 只碰任务 id 出现的字段：任务表的键与行内 id、运行记录的 `taskId`、调度
 * 水位的键和 `lastHandled` 值。运行的 `runId` 是记录主键、也是历史事实，
 * 不动它。幂等：没有旧前缀时直接返回。
 * @param file - domain 文档路径。
 * @returns 各表改动的项数。
 */
export declare function migrateBuiltinIdsInFile(file: string): BuiltinMigrationResult;
/**
 * 迁移 `<storages>/<domainName>.json` 里的内置任务 id。
 * @param domainName - domain 名，默认取新名字。
 * @param dir - storages 目录。
 */
export declare function migrateBuiltinIds(domainName: string, dir?: string): BuiltinMigrationResult;
