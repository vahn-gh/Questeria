# Slices: Auth app integration

Read the [spec](../spec.md) and [workflow rules](../../../AGENTS.md) before working on a slice.

- Keep HTTP requests in REST services and map API fields at the boundary with adapters.
- Use `AuthStore` for the active session, `Session` for token updates, and `NativeAuth` for secure storage.
- Follow the existing quest sync flow and see the [Realm database notes](../../../database.md) for the current schema.
- Build with the repository’s standard commands, then use `agent-device` for iOS QA. Implement changes on both iOS and Android.
