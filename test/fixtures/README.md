# Committed test fixtures

Real pipeline artifacts, copied into the repo so a fresh clone can run the
guards that judge them. Their originals live in directories this repo
deliberately ignores, which made those guards fail with `ENOENT` in CI instead
of asserting anything.

| Fixture | Origin | Guarded by |
| :-- | :-- | :-- |
| `p5-manifest.json` | `shadow/p5-drill/` | `test/p5-switch.test.mjs` |
| `shadow-acceptance.json` | `shadow/p4-real/` | `test/p4-shadow.test.mjs` |
| `token-accounting.json` | `shadow/p4-real/` | `test/p4-shadow.test.mjs` |
| `p4-milestones.json` | `../docs/` (outside the repo) | `test/p4-shadow.test.mjs` |

## Why copies rather than the originals

- `shadow/` is gitignored (`.gitignore`): it holds local run scratch, not
  source. A guard that reads it only works on the machine that produced it.
- The milestone file sat one directory above the repo and was under no version
  control at all, so it could never exist in CI.

These are dated records, not live data. When a drill is re-run and the numbers
change, refresh the fixture deliberately and update the assertions in the same
commit — a silently stale fixture is worse than a missing one.
