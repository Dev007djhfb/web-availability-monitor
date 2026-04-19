import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'http';
import { checkSite } from '../checker';

let server: http.Server;
let baseUrl: string;

beforeAll(async () => {
    server = http.createServer((req, res) => {
        switch (req.url) {
            case '/ok':
                res.writeHead(200);
                res.end('<html>Welcome to Example</html>');
                break;
            case '/missing-content':
                res.writeHead(200);
                res.end('<html>Hello World</html>');
                break;
            case '/server-error':
                res.writeHead(500);
                res.end('Internal Server Error');
                break;
            case '/slow':
                setTimeout(() => {
                    res.writeHead(200);
                    res.end('Slow response');
                }, 200);
                break;
            default:
                res.writeHead(404);
                res.end('Not Found');
        }
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address() as { port: number };
    baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
    await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
    );
});

describe('checkSite integration', () => {
    it('returns ok when content requirement is met', async () => {
        const result = await checkSite({ url: `${baseUrl}/ok`, contentRequirement: 'Welcome' });

        expect(result.status).toBe('ok');
        expect(result.responseTimeMs).toBeGreaterThan(0);
        expect(result.error).toBeUndefined();
    });

    it('returns content_error when content requirement is not met', async () => {
        const result = await checkSite({
            url: `${baseUrl}/missing-content`,
            contentRequirement: 'Login',
        });

        expect(result.status).toBe('content_error');
        expect(result.error).toContain('"Login" not found');
    });

    it('returns content_error when server responds with 500', async () => {
        const result = await checkSite({
            url: `${baseUrl}/server-error`,
            contentRequirement: 'anything',
        });

        expect(result.status).toBe('content_error');
        expect(result.error).toBe('HTTP 500');
    });

    it('returns content_error when server responds with 404', async () => {
        const result = await checkSite({
            url: `${baseUrl}/not-found`,
            contentRequirement: 'anything',
        });

        expect(result.status).toBe('content_error');
        expect(result.error).toBe('HTTP 404');
    });

    it('returns connection_error when server is unreachable', async () => {
        const result = await checkSite({
            url: 'http://127.0.0.1:1',
            contentRequirement: 'anything',
        });

        expect(result.status).toBe('connection_error');
        expect(result.error).toBeDefined();
    });

    it('measures response time accurately', async () => {
        const result = await checkSite({
            url: `${baseUrl}/slow`,
            contentRequirement: 'Slow',
        });

        expect(result.status).toBe('ok');
        expect(result.responseTimeMs).toBeGreaterThanOrEqual(200);
    });
});
