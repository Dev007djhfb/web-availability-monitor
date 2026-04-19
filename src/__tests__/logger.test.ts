import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'fs';
import { logResult } from '../logger';
import { CheckResult } from '../types';

vi.mock('fs');

afterEach(() => vi.clearAllMocks());

describe('logResult', () => {
    it('appends a log line to the log file', () => {
        const result: CheckResult = {
            url: 'https://example.com',
            status: 'ok',
            responseTimeMs: 200,
            checkedAt: '2024-01-01T00:00:00.000Z',
        };

        logResult(result);

        expect(fs.appendFileSync).toHaveBeenCalledOnce();
        const logLine = vi.mocked(fs.appendFileSync).mock.calls[0][1] as string;
        expect(logLine).toContain('https://example.com');
        expect(logLine).toContain('OK');
        expect(logLine).toContain('200ms');
    });

    it('includes error message in log line when present', () => {
        const result: CheckResult = {
            url: 'https://example.com',
            status: 'connection_error',
            responseTimeMs: 5000,
            checkedAt: '2024-01-01T00:00:00.000Z',
            error: 'ECONNREFUSED',
        };

        logResult(result);

        const logLine = vi.mocked(fs.appendFileSync).mock.calls[0][1] as string;
        expect(logLine).toContain('CONNECTION_ERROR');
        expect(logLine).toContain('ECONNREFUSED');
    });
});
