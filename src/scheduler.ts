import { SiteConfig, CheckResult } from './types';
import { checkSite } from './checker';
import { logResult } from './logger';

type ResultStore = Map<string, CheckResult>;

export async function runChecks(sites: SiteConfig[], store: ResultStore): Promise<void> {
    const results = await Promise.all(sites.map(checkSite));
    for (const result of results) {
        logResult(result);
        store.set(result.url, result);
    }
}

export function startScheduler(sites: SiteConfig[], intervalSeconds: number, store: ResultStore): { scheduler: NodeJS.Timeout } {
    console.log(`Starting monitor — checking ${sites.length} site(s) every ${intervalSeconds}s`);
    runChecks(sites, store);
    const scheduler = setInterval(() => runChecks(sites, store), intervalSeconds * 1000);
    return { scheduler };
}
