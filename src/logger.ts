import fs from 'fs';
import { CheckResult } from './types';

const LOG_FILE = 'monitor.log';

export function logResult(result: CheckResult): void {
    const line = `[${result.checkedAt}] ${result.status.toUpperCase()} | ${result.url} | ${result.responseTimeMs ?? 'N/A'}ms${result.error ? ` | ${result.error}` : ''}\n`;
    console.log(line.trim());
    fs.appendFileSync(LOG_FILE, line);
}
