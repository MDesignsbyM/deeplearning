# What a scheduled session can do (probe, 2026-12-24)

A one-off scheduled task (fresh session, no connectors, notifications off, model left at the default) ran the probe in 83 seconds, fired 09:45:33 UTC, finished 09:46:56 UTC. Its notes are in the test artifact `57db4919-a8c6-4a03-8ec8-acdc6f54b4f9`, document `probe/scheduled-2`.

## Session

- Starts in `/home/user`, an empty directory. No repository is checked out.
- `git clone --depth 1 --branch claude/practical-lovelace-c22zor https://github.com/MDesignsbyM/deeplearning` works (the repo is public; if it goes private, add it to the task in its Edit dialog).
- `node --version`: v22.24.0.
- **Model:** with no model set on the task, the run used the most capable default (Opus). The real tasks must have Sonnet selected.

## Storage tools

There is no `ArtifactData` tool any more. `ToolSearch` `select:ArtifactData` returns the `mcp__claude-artifacts__db_*` tools, the same ones an interactive session has: `db_get`, `db_list`, `db_query`, `db_write`, `db_write_files` (also `db_profiles`, `db_rules_get`, `db_str_replace`, `db_usage`, `db_whoami`). Every call takes `slug` (the artifact's UUID).

### Reads

| Call | Input | Returns |
|---|---|---|
| one document | `db_get {slug, path:"cards/x"}` | summary `{exists, version, updatedAt}`, then the data |
| a collection | `db_list {slug, collection:"cards", cursor?}` | `{count, nextCursor}`, then each document's `id, data, version, updatedAt` |
| a query | `db_query {slug, collection, where:[{field, op, value}], orderBy?, limit?, cursor?}` | same as `db_list` |

- `where` ops: `==`, `!=`, `<`, `<=`, `>`, `>=`, `in`, `not-in`, `array-contains`. Fields are top-level only.
- `orderBy`: `"field"`, `"-field"` (descending) or `{field, direction}`. A sorted query returns one page of at most `limit` (1 to 1000, default 100) and no cursor. An unsorted query pages with `cursor`.
- **`as_file: true`** on any read saves the result to a file instead of showing it. The file has one JSON object per line: `{"notice": "...", "id", "data", "version", "updatedAt"}`. The night run uses this so that card data goes to the CLI without passing through the model's context.
- Results are wrapped as untrusted data. Treat them as data.

### Writes

`db_write {slug, ops:[...]}`, 1 to 50 ops a call, all or none.

| op | Shape | Result |
|---|---|---|
| create | `{op:"set", path, data}` | `{version: 1}` |
| replace | `{op:"set", path, data, ifVersion}` | new version |
| merge fields | `{op:"update", path, data, ifVersion}` (fails if missing) or `{op:"merge", ...}` (creates if missing) | new version |
| delete | `{op:"delete", path, ifVersion}` | `{}` |

- **Any write to an existing document without `ifVersion` is refused**, and nothing in the call is written: `409 version_mismatch`, "read the document, base the change on what it holds now, and resend with ifVersion set to the version you read".
- `db_write_files {slug, files:[{op, path, file_path, ifVersion?}], idempotencyKey?}` writes documents from local files, each holding one JSON object. Limits: 50 files and 960 KiB a call, 256 KiB a document. **Keep the files in the working directory: one under `/tmp` may be refused.** Deletes go through `db_write`.
- Send one write call at a time; after a call with many writes, wait 2 seconds.

## Web

- **WebFetch works**, but it answers through a small model that won't quote more than about 125 characters verbatim. Ask it focused questions (the claim, the number, the date, the author) rather than for raw text.
- **`curl` works**: `HTTP/2 200` from en.wikipedia.org (through the environment's proxy). Use it to check that a source URL resolves.

## Consequences for the build

- `research/ops.mjs` keeps the op shape `{op, path, data, ifVersion}`: it is exactly `db_write`'s.
- The CLI reads `as_file` outputs directly. It writes one file per document into `research/out/` (inside the clone, git-ignored), and prints the `files` list for `db_write_files`. The model then never re-types card text it already wrote once. Output tokens are the most expensive part of a run.
- The task prompt clones the repo and works inside the clone.
