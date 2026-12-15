/**
 * ddi → dti 命名空间回退的一次性迁移。
 *
 * 回退把 domain 名、任务 id、调度水位键一并改回 `dti`。旧数据就在同一个
 * `<dsh-home>/storages/` 目录里，只是名字带着 `ddi`；迁移在 domain 打开之前
 * 完成，所以打开它的人读到的已经是新命名空间的文档，不会看到一张空表。
 *
 * 替换只命中带分隔符的形式（`dti_` / `dti-` / `dti:` / `dti.`），不碰
 * `reddit` 这类普通单词——历史运行记录里就有 Reddit 的错误文本。
 *
 * 幂等：目标文件已存在、或来源缺失时什么都不做，第二次启动即空转。写之前
 * 留一份备份，迁移失败时旧文档原样保留。
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { storagesDir } from './json-domain.js';
import { isRecord } from '../../shared/guards.js';
/** 回退前的 domain 名，也是旧数据文件的名字。 */
export const LEGACY_DOMAIN_NAME = 'ddi_automation';
/** 回退前的租约目录名。 */
export const LEGACY_LOCK_DIR = 'ddi_automation-locks';
/** 内置任务 id 的旧前缀：`dti_builtin_<模板id>`。 */
export const LEGACY_BUILTIN_PREFIX = 'dti_builtin_';
/** 内置任务 id 的新前缀：`builtin_<模板id>`。 */
export const BUILTIN_PREFIX = 'builtin_';
/**
 * 去掉内置任务 id 前面的命名空间前缀。
 *
 * `dti_builtin_dti-daily-news` → `builtin_dti-daily-news`。只认整段前缀，
 * 普通任务的 `dti_xxxx` 不受影响。
 * @param text - 任务 id 或含它的字符串。
 * @returns 改写后的字符串；没有旧前缀时原样返回。
 */
export function stripBuiltinPrefix(text) {
    return text.includes(LEGACY_BUILTIN_PREFIX)
        ? text.replaceAll(LEGACY_BUILTIN_PREFIX, BUILTIN_PREFIX)
        : text;
}
/**
 * 改写一段文本里的旧命名空间前缀。
 *
 * 只处理分隔符形式：`ddi_builtin_x` → `dti_builtin_x`，`ddi:task:slot` →
 * `dti:task:slot`。`reddit`、`additional` 这类词里连着出现的 `ddi` 不受影响。
 * @param text - 待改写的字符串。
 * @returns 改写后的字符串；没有旧前缀时原样返回。
 */
export function rewriteNamespaceText(text) {
    let out = text;
    if (out.includes('ddi_'))
        out = out.replaceAll('ddi_', 'dti_');
    if (out.includes('ddi-'))
        out = out.replaceAll('ddi-', 'dti-');
    if (out.includes('ddi:'))
        out = out.replaceAll('ddi:', 'dti:');
    if (out.includes('ddi.'))
        out = out.replaceAll('ddi.', 'dti.');
    return out;
}
/**
 * 递归改写一份记录的命名空间。
 *
 * 键也要改：任务表、调度水位都拿标识当键。数组与纯对象逐层下探，其他值
 * 原样返回。
 * @param value - 反序列化后的记录。
 * @returns 改名后的新值，不修改入参。
 */
export function rewriteNamespace(value) {
    if (typeof value === 'string')
        return rewriteNamespaceText(value);
    if (Array.isArray(value))
        return value.map(item => rewriteNamespace(item));
    if (value !== null && typeof value === 'object') {
        const out = {};
        for (const [key, item] of Object.entries(value)) {
            out[rewriteNamespaceText(key)] = rewriteNamespace(item);
        }
        return out;
    }
    return value;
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
export function migrateNamespaceDocument(targetName, legacyName = LEGACY_DOMAIN_NAME, dir = storagesDir()) {
    const from = join(dir, legacyName + '.json');
    const to = join(dir, targetName + '.json');
    if (!existsSync(from))
        return { migrated: false, reason: 'source_missing', from, to };
    if (existsSync(to)) {
        // 新文档已在：上一版迁移可能已经跑过。但启动期的 legacy 导入会把旧前缀
        // 的 id 原样写回来，于是同一任务占两个键；这里补一次清理，幂等。
        const cleaned = purgeLegacyKeysInFile(to);
        return { migrated: cleaned, reason: cleaned ? 'done' : 'target_exists', from, to };
    }
    try {
        const parsed = JSON.parse(readFileSync(from, 'utf8'));
        const rewritten = rewriteNamespace(parsed);
        const backup = from + '.bak-' + stamp();
        copyFileSync(from, backup);
        mkdirSync(dirname(to), { recursive: true });
        const tmp = to + '.tmp';
        writeFileSync(tmp, JSON.stringify(rewritten, null, 2), 'utf8');
        renameSync(tmp, to);
        return { migrated: true, reason: 'done', from, to, backup };
    }
    catch (error) {
        return {
            migrated: false,
            reason: 'failed',
            from,
            to,
            message: error instanceof Error ? error.message : String(error),
        };
    }
}
/**
 * 把旧的租约目录改名。
 *
 * 租约是一次性的短期锁，内容不需要改写；挪到新名字下只是为了不再留下旧
 * 命名空间的痕迹。目标已存在或来源缺失时什么都不做。
 * @param targetName - 新 domain 名（目录是 `<name>-locks`）。
 * @param dir - storages 目录。
 * @returns 是否真的改了一个目录。
 */
export function migrateLockDirectory(targetName, dir = storagesDir()) {
    const from = join(dir, LEGACY_LOCK_DIR);
    const to = join(dir, targetName + '-locks');
    if (!existsSync(from) || existsSync(to))
        return false;
    try {
        renameSync(from, to);
        return true;
    }
    catch {
        return false;
    }
}
/** 备份文件名用的时间戳，精确到秒。 */
function stamp() {
    const iso = new Date().toISOString();
    return iso.replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
}
/**
 * 删掉“同一标识的新旧两个键并存”里的旧键。
 *
 * 只处理对象键，值里的字符串不动——值已经被 {@link rewriteNamespace} 改写
 * 过，而且运行记录里的文本属于历史事实。旧键没有对应新键时也会改名，保证
 * 文档里不再留旧前缀。
 * @param value - 反序列化后的文档。
 * @returns 清理后的值与删掉的键数。
 */
function purgeLegacyKeys(value) {
    if (Array.isArray(value)) {
        let removed = 0;
        const out = value.map(item => {
            const result = purgeLegacyKeys(item);
            removed += result.removed;
            return result.value;
        });
        return { value: out, removed };
    }
    if (value !== null && typeof value === 'object') {
        const entries = Object.entries(value);
        const existing = new Set(entries.map(([key]) => key));
        const out = {};
        let removed = 0;
        for (const [key, item] of entries) {
            const renamed = rewriteNamespaceText(key);
            // 新键已经在同一对象里：旧键是重复项，删掉。
            if (renamed !== key && existing.has(renamed)) {
                removed += 1;
                continue;
            }
            const result = purgeLegacyKeys(item);
            removed += result.removed;
            out[renamed] = result.value;
        }
        return { value: out, removed };
    }
    return { value, removed: 0 };
}
/**
 * 就地清理一个 domain 文档里的重复旧键，写前留备份。
 * @param file - 文档路径。
 * @returns 是否真的改了文件。
 */
export function purgeLegacyKeysInFile(file) {
    let doc;
    try {
        doc = JSON.parse(readFileSync(file, 'utf8'));
    }
    catch {
        return false;
    }
    const { value, removed } = purgeLegacyKeys(doc);
    if (removed === 0)
        return false;
    const backup = file + '.bak-' + stamp();
    copyFileSync(file, backup);
    const tmp = file + '.tmp';
    writeFileSync(tmp, JSON.stringify(value, null, 2), 'utf8');
    renameSync(tmp, file);
    return true;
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
export function migrateBuiltinIdsInFile(file) {
    const result = { changed: false, tasks: 0, runs: 0, scheduler: 0 };
    let doc;
    try {
        doc = JSON.parse(readFileSync(file, 'utf8'));
    }
    catch {
        return result;
    }
    if (!isRecord(doc) || !isRecord(doc.tables))
        return result;
    const tables = doc.tables;
    if (isRecord(tables.tasks)) {
        const next = {};
        for (const [key, row] of Object.entries(tables.tasks)) {
            const renamed = stripBuiltinPrefix(key);
            if (renamed !== key)
                result.tasks += 1;
            if (isRecord(row) && typeof row.id === 'string') {
                const nextId = stripBuiltinPrefix(row.id);
                if (nextId !== row.id) {
                    row.id = nextId;
                    result.tasks += 1;
                }
            }
            next[renamed] = row;
        }
        tables.tasks = next;
    }
    if (isRecord(tables.runs)) {
        for (const row of Object.values(tables.runs)) {
            if (!isRecord(row))
                continue;
            if (typeof row.taskId === 'string') {
                const nextId = stripBuiltinPrefix(row.taskId);
                if (nextId !== row.taskId) {
                    row.taskId = nextId;
                    result.runs += 1;
                }
            }
            // 早期记录把任务 id 当成标题存了；标题只用于显示，一并换成新 id，
            // 免得数据里多留一份旧前缀。正文里的历史文本不动。
            if (typeof row.title === 'string') {
                const nextTitle = stripBuiltinPrefix(row.title);
                if (nextTitle !== row.title) {
                    row.title = nextTitle;
                    result.runs += 1;
                }
            }
        }
    }
    const scheduler = isRecord(tables.scheduler) ? tables.scheduler : undefined;
    const state = scheduler !== undefined && isRecord(scheduler.state) ? scheduler.state : undefined;
    if (state !== undefined) {
        for (const field of ['lastFiredAt', 'lastHandled', 'leases']) {
            const map = state[field];
            if (!isRecord(map))
                continue;
            const next = {};
            for (const [key, value] of Object.entries(map)) {
                const renamed = stripBuiltinPrefix(key);
                if (renamed !== key)
                    result.scheduler += 1;
                let nextValue = value;
                if (typeof value === 'string') {
                    const swapped = stripBuiltinPrefix(value);
                    if (swapped !== value) {
                        nextValue = swapped;
                        result.scheduler += 1;
                    }
                }
                else if (isRecord(value) && typeof value.taskId === 'string') {
                    const swapped = stripBuiltinPrefix(value.taskId);
                    if (swapped !== value.taskId) {
                        value.taskId = swapped;
                        result.scheduler += 1;
                    }
                }
                next[renamed] = nextValue;
            }
            state[field] = next;
        }
    }
    result.changed = result.tasks + result.runs + result.scheduler > 0;
    if (!result.changed)
        return result;
    const backup = file + '.bak-builtin-' + stamp();
    copyFileSync(file, backup);
    const tmp = file + '.tmp';
    writeFileSync(tmp, JSON.stringify(doc, null, 2), 'utf8');
    renameSync(tmp, file);
    return result;
}
/**
 * 迁移 `<storages>/<domainName>.json` 里的内置任务 id。
 * @param domainName - domain 名，默认取新名字。
 * @param dir - storages 目录。
 */
export function migrateBuiltinIds(domainName, dir = storagesDir()) {
    return migrateBuiltinIdsInFile(join(dir, domainName + '.json'));
}
