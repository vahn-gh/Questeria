# Slices: offline-first quests with sync

Spec: `../spec.md`. Template: `../../../templates/slice.md`. Terms: `../../../glossary.md`. Agents: read `../../../AGENTS.md` first.

## Workflow

1. Answer the slice's **Questions** (if any) and set `status: ready`.
2. Implement the slice, then set `status: implemented`.
3. Review the code. Fixes go back through the same slice file.

## Order

| #   | Slice                          | Depends on |
| --- | ------------------------------ | ---------- |
| 01  | `01-quest-data-model.md`       | none       |
| 02  | `02-sync-api-and-mock-server.md` | 01       |
| 03  | `03-quests-repo.md`            | 01, 02     |
| 04  | `04-quests-sync.md`            | 03         |
| 05  | `05-quests-store.md`           | 04         |
| 06  | `06-quests-screen.md`          | 05         |
| 07  | `07-quests-screen-loading-fixes.md` | 06    |

## Conventions every slice must follow

Fixed dependency versions (`yarn add --exact`, never edit `package.json` by hand); `===` / `!==` only; blank line before every `return` unless it is the first statement of the block; no comments except non-obvious "why"; non-style object literals extracted to named consts and written one property per line; no `for` / `while` / `do` loops or generators outside mocks (array methods or recursion instead); every caught error goes through `ErrorAPI` (`show` to the user, `log` silently); every MobX class is a `…Store` in a `store/` directory; never keep a Promise in a variable or field (use a flag like `isSyncing`); see [sync terminology](04-quests-sync.md); temp files in `<project>/.tmp/`. Verify with `yarn lint` and `yarn test`.
