import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { runChecks } from '../scheduler';
import * as checker from '../checker';
import * as logger from '../logger';
import { CheckResult } from '../types';

vi.mock('../checker');
vi.mock('../logger');

const mockResult: CheckResult = {
    url: 'https://example.com',
    status: 'ok',
    responseTimeMs: 100,
    checkedAt: new Date().toISOString(),
};

beforeEach(() => {
    vi.mocked(checker.checkSite).mockImplementation(async (site) => ({
        ...mockResult,
        url: site.url,
    }));
    vi.mocked(logger.logResult).mockImplementation(() => {});
});

afterEach(() => vi.clearAllMocks());

describe('runChecks', () => {
    it('checks all sites and stores results', async () => {
        const store = new Map<string, CheckResult>();
        const sites = [{ url: 'https://example.com', contentRequirement: 'Example' }];

        await runChecks(sites, store);

        expect(checker.checkSite).toHaveBeenCalledTimes(1);
        expect(logger.logResult).toHaveBeenCalledWith(mockResult);
        expect(store.get('https://example.com')).toEqual(mockResult);
    });

    it('checks all sites concurrently', async () => {
        const store = new Map<string, CheckResult>();
        const sites = [
            { url: 'https://site1.com', contentRequirement: 'Site1' },
            { url: 'https://site2.com', contentRequirement: 'Site2' },
            { url: 'https://site3.com', contentRequirement: 'Site3' },
        ];

        await runChecks(sites, store);

        expect(checker.checkSite).toHaveBeenCalledTimes(3);
        expect(store.size).toBe(3);
    });
});
