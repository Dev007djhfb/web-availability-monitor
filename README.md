# Web Monitor

A website availability monitoring tool that periodically checks HTTP URLs, validates response content, measures response times, and logs results.

## Features

- Reads URLs and content requirements from a YAML config file
- Periodically checks each site concurrently
- Distinguishes between connection errors (site down) and content errors (site up but broken)
- Measures and logs response times
- Writes structured logs to `monitor.log`
- Optional HTTP status page at `http://localhost:3000`

## Requirements

- Node.js >= 18
- npm

## Setup

```bash
npm install
```

## Usage

### With Node.js

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start

# With a custom config file
npm start -- --config path/to/config.yaml

# Override check interval via CLI (overrides config file value)
npm start -- --interval 30
```

### With Docker

```bash
docker compose up
```

Then open `http://localhost:3000`. Edit `config.yaml` and restart to apply changes.

## Configuration

Edit `config.yaml`:

```yaml
interval: 60 # seconds between checks

sites:
  - url: https://www.example.com
    contentRequirement: Example
  - url: https://www.github.com
    contentRequirement: GitHub
```

- `interval` — how often to check each site (in seconds)
- `url` — the full HTTP/HTTPS URL to check
- `contentRequirement` — a string that must appear in the response body

## Error Types

| Type | Meaning |
|---|---|
| `ok` | Site reachable, content requirement met, HTTP status < 400 |
| `connection_error` | Network-level failure (DNS, timeout, refused) |
| `content_error` | Response received but content missing or HTTP status >= 400 |

## Logs

Results are appended to `monitor.log` in the working directory:

```
[2024-01-01T00:00:00.000Z] OK | https://www.github.com | 320ms
[2024-01-01T00:00:00.001Z] CONTENT_ERROR | https://www.example.com | 210ms | Expected content "Login" not found
[2024-01-01T00:00:00.002Z] CONNECTION_ERROR | https://www.down.com | 5001ms | connect ECONNREFUSED
```

## Status Page

Open `http://localhost:3000` in your browser to see the current status of all monitored sites. The page auto-refreshes every 30 seconds.

## Known Limitations

- **Log rotation** — `monitor.log` grows indefinitely. For production use, pipe through `logrotate` or replace the logger with a structured logging library that supports rotation (e.g. `winston`, `pino`).
- **Retry** — on connection errors, the checker retries once after 1 second before reporting failure. This reduces false positives from transient blips but does not guarantee delivery.

## Architecture & Design

See [DESIGN.md](./DESIGN.md) for architectural decisions and the distributed monitoring design.
