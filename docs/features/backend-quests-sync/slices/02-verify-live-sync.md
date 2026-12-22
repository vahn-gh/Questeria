---
slice: 02
title: Verify live sync with agent-device
status: implemented
depends_on: [01]
spec: ../spec.md
---

# Slice 02: Verify live sync with agent-device

## Goal

Confirm on the iOS simulator that the running app reads new, changed, and deleted quests from the real API.

## Changes

### [`../qa.md`](../qa.md) (new)

- Record the simulator, steps run, and pass or fail evidence. Start the backend using its README, apply migrations, and check that `GET /sync/quests` succeeds. Build and launch the app with `yarn ios`.
- Run `agent-device --version` and `agent-device help manual-qa` before using it. Create a uniquely named fixture with a current `created_at` through the local API. Open the running app with agent-device and verify that exact label on the quests screen.
- Update the same fixture's label through the API. Pull to refresh with agent-device and verify the new label. Delete the fixture, refresh again, and verify that the new label is absent from the top of the list.
- Close the agent-device session and clean up the fixture if the run stops before the delete step.

## Decisions

- Run this slice last, after lint and Jest pass: the checks exercise the built app, Realm, and FastAPI together.
- Write the fixture through the API: the app has no quest editing screen. App-side POST mapping is covered by Jest, not by this device run.
- Use a fresh UUID and unique short labels: existing dev quests do not count as evidence and must not be changed.

### Plan

- [x] Start FastAPI, apply migrations, and check `GET /sync/quests`.
- [x] Launch the iOS simulator app with `yarn ios`.
- [x] Check the `agent-device` version and read its manual QA help.
  - [x] Create the API fixture; verify its label in the app.
  - [x] Rename the fixture; refresh and verify the new label.
  - [x] Delete the fixture; refresh and verify the label is gone.
- [x] Close the session, clean up any remaining fixture, and record results in `qa.md`.

## Out of scope

- Live QA on Android, and device QA for app-originated updates, authentication, and production.
