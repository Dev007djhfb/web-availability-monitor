export interface SiteConfig {
    url: string;
    contentRequirement: string;
}

export interface Config {
    interval: number;
    sites: SiteConfig[];
}

export type CheckStatus = 'ok' | 'content_error' | 'connection_error';

export interface CheckResult {
    url: string;
    status: CheckStatus;
    responseTimeMs: number | null;
    checkedAt: string;
    error?: string;
}
