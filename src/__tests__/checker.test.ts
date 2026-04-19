import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { checkSite } from '../checker';

const mock = new MockAdapter(axios);

beforeEach(() => mock.reset());
afterEach(() => mock.reset());

describe('checkSite', () => {
    it('returns ok when content requirement is met and status < 400', async () => {
        mock.onGet('https://example.com').reply(200, '<html>Welcome to Example</html>');

        const result = await checkSite({ url: 'https://example.com', contentRequirement: 'Welcome' });

        expect(result.status).toBe('ok');
        expect(result.responseTimeMs).toBeGreaterThanOrEqual(0);
        expect(result.error).toBeUndefined();
    });

    it('returns content_error when content requirement is not met', async () => {
        mock.onGet('https://example.com').reply(200, '<html>Hello World</html>');

        const result = await checkSite({ url: 'https://example.com', contentRequirement: 'Login' });

        expect(result.status).toBe('content_error');
        expect(result.error).toContain('"Login" not found');
    });

    it('returns content_error when HTTP status is >= 400', async () => {
        mock.onGet('https://example.com').reply(500, 'Internal Server Error');

        const result = await checkSite({ url: 'https://example.com', contentRequirement: 'anything' });

        expect(result.status).toBe('content_error');
        expect(result.error).toBe('HTTP 500');
    });

    it('returns connection_error on network failure', async () => {
        mock.onGet('https://example.com').networkError();

        const result = await checkSite({ url: 'https://example.com', contentRequirement: 'anything' });

        expect(result.status).toBe('connection_error');
        expect(result.error).toBeDefined();
    });

    it('returns connection_error on timeout', async () => {
        mock.onGet('https://example.com').timeout();

        const result = await checkSite({ url: 'https://example.com', contentRequirement: 'anything' });

        expect(result.status).toBe('connection_error');
        expect(result.error).toBeDefined();
    });
});
