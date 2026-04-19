import axios, { AxiosError } from 'axios';
import { SiteConfig, CheckResult } from './types';

const MAX_RETRIES = 1;
const RETRY_DELAY_MS = 1000;

async function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function attemptCheck(site: SiteConfig): Promise<CheckResult> {
    const checkedAt = new Date().toISOString();
    const start = Date.now();

    try {
        const response = await axios.get(site.url, {
            timeout: 10000,
            validateStatus: () => true, // never throw on HTTP status — handle it ourselves
        });
        const responseTimeMs = Date.now() - start;
        const body =
            typeof response.data === 'string'
                ? response.data
                : JSON.stringify(response.data);

        if (response.status >= 400) {
            return {
                url: site.url,
                status: 'content_error',
                responseTimeMs,
                checkedAt,
                error: `HTTP ${response.status}`,
            };
        }

        if (!body.includes(site.contentRequirement)) {
            return {
                url: site.url,
                status: 'content_error',
                responseTimeMs,
                checkedAt,
                error: `Expected content "${site.contentRequirement}" not found`,
            };
        }

        return { url: site.url, status: 'ok', responseTimeMs, checkedAt };
    } catch (err: unknown) {
        const responseTimeMs = Date.now() - start;
        const message = err instanceof AxiosError ? err.message : String(err);
        return {
            url: site.url,
            status: 'connection_error',
            responseTimeMs,
            checkedAt,
            error: message,
        };
    }
}

export async function checkSite(site: SiteConfig): Promise<CheckResult> {
    const result = await attemptCheck(site);

    if (result.status === 'connection_error') {
        await sleep(RETRY_DELAY_MS);
        return attemptCheck(site);
    }

    return result;
}
