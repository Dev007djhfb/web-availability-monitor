# Design Notes

## Architecture

The application follows a simple pipeline architecture:

```
config.yaml → Scheduler → Checker → Logger
                                  → In-memory Store → Express Status Page
```

- **Config** (`config.ts`) — loads and parses `config.yaml` at startup. Single source of truth for URLs, content requirements, and check interval.
- **Checker** (`checker.ts`) — stateless function per site. Makes HTTP request, measures response time, validates content. Classifies errors into two distinct types.
- **Scheduler** (`scheduler.ts`) — runs all checks concurrently using `Promise.all` on each interval tick. Writes results to the log and updates the in-memory store.
- **Logger** (`logger.ts`) — appends structured log lines to `monitor.log` and mirrors to stdout.
- **Server** (`server.ts`) — Express HTTP server serving a single HTML page that reads from the in-memory store. Auto-refreshes every 30 seconds.

## Key Decisions

### Error classification
Two distinct error types are tracked:
- `connection_error` — network-level failure (DNS, timeout, refused connection). The site is unreachable.
- `content_error` — HTTP response received successfully but content requirement not met, or HTTP status >= 400.

This distinction matters operationally: a `connection_error` means the site is down, a `content_error` means the site is up but broken.

### Concurrency
All site checks run concurrently via `Promise.all`. This means the check cycle time is bounded by the slowest site, not the sum of all response times. For a large number of sites, this scales well.

### In-memory store
Only the latest result per URL is kept in memory. No database is needed for the current requirements. On restart, the store is empty until the first check completes (within seconds).

### No persistence across restarts
The task only requires "last check" status on the dashboard. Persisting to disk would add complexity with no benefit given the short check interval.

## Configuration
All configuration lives in `config.yaml`:
- `interval` — check period in seconds (also configurable via `--interval` CLI flag)
- `sites` — list of URLs with their content requirements

## Distributed Monitoring Design

### Problem
Monitor connectivity and latency from multiple geographically distributed locations and collect all data into a single unified report.

### Design Changes

**Agent/Aggregator architecture:**
- Deploy lightweight monitoring agents in each region (e.g. AWS Lambda or a small EC2/container per region).
- Each agent runs the same checker logic and pushes results to a central aggregator service.
- The aggregator merges results by URL and region, exposing a unified dashboard.

```
[Agent EU] ──┐
[Agent US] ──┼──→ [Aggregator API] → [Dashboard]
[Agent AP] ──┘
```

**Data transfer:**
- Agents POST results to the aggregator over HTTPS after each check cycle.
- Alternatively, use a message queue (e.g. AWS SQS, Kafka) for better reliability and decoupling — agents publish, aggregator consumes.
- Payload: `{ url, status, responseTimeMs, checkedAt, region }`.

**Security considerations:**
- All agent-to-aggregator communication over HTTPS/TLS.
- Agents authenticate using short-lived tokens (e.g. JWT signed with a shared secret, or AWS IAM roles if running on AWS).
- Aggregator validates tokens on every request and rejects unauthenticated agents.
- URLs and content requirements in config should not contain secrets — if auth is needed (e.g. monitoring a private endpoint), credentials should be injected via environment variables, not stored in config files.
- Rate limit the aggregator API to prevent a compromised agent from flooding it.
- Dashboard should be behind authentication — it exposes internal site status which could be useful to an attacker.

**Dashboard:**
- The aggregator maintains a store keyed by `(url, region)`.
- Dashboard shows a matrix: URLs as rows, regions as columns, with status and latency per cell.
- Highlights when a site is down in one region but up in others (partial outage vs full outage).
