# Live quests sync QA

**Result: Pass** — iPhone 16 simulator (iOS 26.5), Questeria debug build, agent-device 0.21.20.

## Setup

- `yarn lint` passed. `yarn test --runInBand`: 27 tests passed in 4 suites.
- Reused the running Docker PostgreSQL container and ran `uv run --env-file .env alembic upgrade head` in `Questeria_Backend`. The original FastAPI process returned `500` from `GET /sync/quests` because it was missing `DATABASE_URL`. Restarted with `uv run --env-file .env fastapi dev`; the same request returned `200`.
- `yarn ios` hit a root-owned React Native CLI cache. Retried with a temporary `HOME` under `.tmp/`; the simulator build installed and launched. The CLI also detected a physical iPhone, so its build was canceled and the launch command was rerun with `--simulator 'iPhone 16 (26.5)'`.
- Read `agent-device help manual-qa` before opening the app. Dismissed the React Native warning overlay with `agent-device react-native dismiss-overlay`.

## Results

Fixture: `a30a639a-b4ff-4ba4-a1de-344bff896e96`, created at `2026-12-11T13:01:15.964Z`. Used `POST /sync/quests` for each write.

| Check | Evidence |
| --- | --- |
| Create | API returned `204`; agent-device matched the exact label `QA a30a639a` on the quests screen. |
| Rename | API returned `204`. Two short gestures did not trigger a request. Pulling down from the top with `agent-device scroll up --pixels 550 --duration-ms 1200 --settle` triggered an incremental GET (`200`). The exact label `QA a30a639a Renamed` appeared and the original label was absent. |
| Delete | API returned `204`. The same pull-to-refresh gesture triggered another incremental GET (`200`). Agent-device verified the renamed label was absent and `You have no active quest.` was visible. |

Closed the agent-device session. A final `GET /sync/quests` returned `200` and confirmed the fixture was gone. No existing quests were changed.
