---
name: orange-cloud-minecraft-workflow
description: Develop, test, lint, and deploy minecraft-server-on-orange-cloud (fork of sshkeda/minecraft-server-on-orange-cloud). Use when editing Cloudflare Workers/Durable Objects/Spectrum TCP relay code, Minecraft handshake and VarInt protocol parsing, Effect-based TypeScript scripts, R2 world checkpoints, or Bun protocol and E2E tests.
---

# Minecraft Server on Orange Cloud Workflow

Develop and maintain `Kizuno18/minecraft-server-on-orange-cloud` (fork of `sshkeda/minecraft-server-on-orange-cloud`), a Bun + Effect 4 TypeScript stack that runs a Paper Minecraft Java server on Cloudflare Containers behind Spectrum, Workers, Durable Objects, and R2 world checkpoints.

## Repository Layout and Remotes

- Default branch: `main` (upstream `sshkeda/minecraft-server-on-orange-cloud`).
- Runtime toolchain: Bun `1.4.4+` (`bun.lock`), Node.js `22.12+`, Effect `4.1.4`, Alchemy (`@alchemy.run/cloudflare`), Wrangler, `@sshkeda/task`, and `@sshkeda/check` (`oxlint.config.ts`, `oxfmt.config.ts`).
- Worker and protocol code under `src/`:
  - `src/internal/minecraft-protocol.ts`: Minecraft TCP handshake, VarInt decoding, and `nextStateOf` inspection.
  - `src/internal/worker.ts`, `src/internal/relay.ts`, `src/internal/world-storage.ts`: Worker, Durable Object TCP relay, and R2 world backup/restore.
- Operational scripts under `scripts/`:
  - `scripts/setup-alchemy.ts`, `scripts/deploy.ts`, `scripts/stack.ts`, `scripts/container.ts`, `scripts/e2e.ts`, and `scripts/protocol-test.ts`.
  - `scripts/internal/`: Paper build/config/supervision, Spectrum routing, and R2 checkpointing.
- Tests under `tests/`: `tests/index.ts`, `tests/internal/handshake-validation.ts`, `tests/internal/minecraft-status.ts`, and `tests/internal/scenario.ts`.

## Core Commands

Install dependencies with the frozen Bun lockfile:

```bash
bun install --frozen-lockfile
```

Run the Effect-native protocol regression test (no Cloudflare account required):

```bash
bun scripts/protocol-test.ts
```

Run typechecking, linting, and formatting checks:

```bash
bunx tsc --noEmit
bunx oxlint
bunx oxfmt --check
```

Preview or apply a Cloudflare deployment (requires Alchemy OAuth with All Scopes, `.env`, and running Docker):

```bash
bun scripts/deploy.ts --dry-run
bun scripts/deploy.ts
```

Run end-to-end tests against a deployed or local stage:

```bash
bun scripts/e2e.ts
```

## Development Conventions

1. Branch off `main` using `feat/<topic>` or `fix/<topic>` and never push directly to `main`.
2. Guard all untrusted binary protocol parsing in `src/internal/minecraft-protocol.ts` against malformed lengths and bounds; for example, `fix/handshake-negative-host-length` enforces `host.value >= 0` in `nextStateOf` so crafted negative 5-byte VarInts cannot seek backwards into earlier handshake bytes.
3. Write new tests in Effect-native style under `tests/internal/`, export them from `tests/index.ts`, and wire standalone runnable tasks via `@sshkeda/task` in `scripts/` (such as `scripts/protocol-test.ts`).
4. Target macOS or Linux with glibc only (Windows and Alpine are unsupported by the container toolchain).
5. Never commit `.env` or Cloudflare/Alchemy credentials, and never downgrade a world's Minecraft version in place (use `--stage <name>` for a separate world).

## Pre-PR Verification

Before pushing or opening a PR:

- Run `bun scripts/protocol-test.ts` and `bunx tsc --noEmit`.
- Confirm `bunx oxlint` and `bunx oxfmt --check` pass cleanly.
- Verify no `.env` or local state files are staged.
