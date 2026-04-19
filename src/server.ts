import express from 'express';
import { CheckResult, SiteConfig } from './types';

const PORT = 3000;

export function startServer(
    store: Map<string, CheckResult>,
    sites: SiteConfig[]
): import('http').Server {
    const app = express();
    const contentMap = new Map(sites.map((s) => [s.url, s.contentRequirement]));

    app.get('/', (_req, res) => {
        const results = Array.from(store.values());
        const rows = results
            .map(
                (r) => `
          <tr>
            <td>${r.url}</td>
            <td style="color:${r.status === 'ok' ? 'green' : 'red'}">${r.status}</td>
            <td>${contentMap.get(r.url) ?? '-'}</td>
            <td>${r.responseTimeMs ?? 'N/A'}ms</td>
            <td>${r.checkedAt}</td>
            <td>${r.error ?? '-'}</td>
          </tr>`
            )
            .join('');

        res.send(`
      <html>
        <head>
          <title>Web Monitor</title>
          <meta http-equiv="refresh" content="30">
          <style>
            body { font-family: sans-serif; padding: 2rem; }
            table { border-collapse: collapse; width: 100%; }
            th, td { border: 1px solid #ccc; padding: 8px 12px; text-align: left; }
            th { background: #f4f4f4; }
          </style>
        </head>
        <body>
          <h1>Web Monitor Status</h1>
          <table>
            <tr><th>URL</th><th>Status</th><th>Content Check</th><th>Response Time</th><th>Last Checked</th><th>Error</th></tr>
            ${rows || '<tr><td colspan="6">No checks run yet</td></tr>'}
          </table>
        </body>
      </html>
    `);
    });

    return app.listen(PORT, () => console.log(`Status page running at http://localhost:${PORT}`));
}
