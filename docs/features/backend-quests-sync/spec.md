# Sync quests with the backend

Status: draft

## Goal

Replace the in-memory mock with the existing Questeria Backend API. Quests still load from Realm and remain available offline.

## Behavior

- Sync sends the outbox to `POST /sync/quests`, then fetches batches from `GET /sync/quests`. The app uses the server's sync token unchanged and fetches a server snapshot after a `410 Gone`.
- On upgrade, discard mock quests that have no local update and clear the mock sync token and synced at. Keep the outbox and the quests it references.
- iOS simulator and Android emulator debug builds connect to the local FastAPI server. Release builds stay disconnected because the backend uses one shared user without authentication.

The API contract lives in [the backend sync routes](https://github.com/vahn-gh/Questeria_Backend/blob/main/quest_sync/router.py) and is served at `http://localhost:8000/docs`. The [existing sync feature](../offline-first-quests-sync/spec.md) describes the Realm and store behavior this feature builds on.

## Slices

1. [Connect quests sync to FastAPI](slices/01-connect-quests-sync.md)
2. [Verify live sync with agent-device](slices/02-verify-live-sync.md)

## Out of scope

Authentication, production deployment, physical-device setup, and quest editing screens. Live device QA is iOS-only.
