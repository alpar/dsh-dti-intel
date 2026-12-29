> **Note**: DTi Intelligence (DTi) is an intelligence-curation plugin. It gives no investment advice and does not guarantee the completeness or accuracy of sources. Verify every claim against its original source.

DTi Intelligence (DTi) runs in [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) for multi-domain intelligence curation covering news, tenders and awards, and patents. After install, a new **DTi Intelligence** mode appears in new sessions.

## First run

1. Open "Plugins" → **DTi Intelligence**; the config card is **below this article**. You can also click "Plugin settings" next to the title on the DTI page, which opens this page and scrolls to the config card.
2. The card has four tabs: Sources, General, Components, and Environment check. General holds the default workspace, per-run limits, and notifications. Sources manages source access, probes, and credentials.
3. The Feishu App ID and secret are not here; dsh-plugin-feishu-im owns them (`~/.dsh/feishu-im/state.json`). DTi stores only the chat id, and a blank value follows the feishu-im default chat.
4. Start a new session and pick the **Intelligence Expert** preset.

Install and troubleshooting: [README quick start](../README.md#安装).

## The Intelligence Expert preset

Intelligence Expert is the main-session preset. It orchestrates seven subagents to produce a daily report and periodic research:

| Stage | Role | Duty |
|---|---|---|
| Collect | collector-cn / collector-en | Gather Chinese and English sources in full, no filtering |
| Verify | verifier | Deduplicate, check first-publish date, grade sources, close counts, lint format |
| Analyze | analyst | Cluster, rank, and find trends and counterexamples |
| Write | daily-writer / research-writer | Draft the daily or research report from the template |
| Illustrate | painter | Draw illustrations and layout notes for pictorial tasks without editing the report text |

The Intelligence Expert preset never searches directly, pads counts, fabricates, or recycles old news. Every claim must trace back to a source and date. Full architecture: [README](../README.md#架构).

## Automation tasks

Built-in templates cover digital twin, policy, technology, and healthcare (daily, weekly, and monthly each), plus AI news, newspaper, bedtime story, tender & award monitoring, and patent monitoring, 17 templates in total. The task page is under the "DTi Intelligence" sidebar → "Tasks" tab:

- **Add** a template = enable the built-in task (dormant→active, no new record).
- **Copy as my task** = create an editable copy; change its category and instruction.
- **Restore default** = discard edits and return to the template definition.

The task instruction is the only executable order at runtime. The description, category guidance, and execution budget are filled in by the plugin. A wall-clock overrun nudges the lead session to wrap up, while an idle timeout stops the run. The step cap counts lead-session steps only; tool-call counts aggregate the lead and child session tree. Exceeding either cap cancels the root and drains subagents, and records the run as failed. The detail page shows origin, category, run history, and a heatmap.

## Deliverables

- Daily: 15–25 items, four emoji categories, each with source, date, and link.
- Weekly: 3–5 deep themes, each with an event chain, impact judgment, counterexamples and uncertainty, and watch indicators.
- Monthly: cross-month trends and a data-quality audit; trends must be backed by scripted numbers.

The only push channel supported today is Feishu. No push happens during quiet hours.

## Config and rollback

Field bounds live in `config/plugin-config.schema.json` (machine readable); field labels live in the locale files next to it. Secrets are write-only.

Environment check matches two optional dependencies by exact package name; each missing row carries its own install guide:

| Dependency | Role | Note |
|---|---|---|
| `dsh-plugin-feishu-im` | Feishu push | DTi's delivery script resolves this package only, not `@xmanrui/dsh-im` |
| `dsh-cost-meter` | Run cost | The run page reads role costs from its ledger |

The check reads the **current profile's** plugin inventory: a package installed in another profile does not show as detected. It calls the host's `pluginManager.listBundles`, which must be given a `{}` argument; a bare call throws and reads as an empty inventory.

~~~bash
# uninstall
dsh plugin --profile dti remove @alpar/dsh-dti-intel
~~~

## More

- [README](../README.md)
- [Changelog](../CHANGELOG.md)
