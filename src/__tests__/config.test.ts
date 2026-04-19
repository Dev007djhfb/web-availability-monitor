import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { loadConfig } from '../config';

function writeTempConfig(content: string): string {
    const file = path.join(os.tmpdir(), `test-config-${Date.now()}.yaml`);
    fs.writeFileSync(file, content);
    return file;
}

describe('loadConfig', () => {
    it('loads a valid config', () => {
        const file = writeTempConfig(`
interval: 30
sites:
  - url: https://example.com
    contentRequirement: Example
`);
        const config = loadConfig(file);
        expect(config.interval).toBe(30);
        expect(config.sites).toHaveLength(1);
        expect(config.sites[0].url).toBe('https://example.com');
    });

    it('throws if config file does not exist', () => {
        expect(() => loadConfig('/nonexistent/config.yaml')).toThrow('Config file not found');
    });

    it('throws if sites array is empty', () => {
        const file = writeTempConfig('interval: 60\nsites: []');
        expect(() => loadConfig(file)).toThrow('at least one site');
    });

    it('throws if interval is missing', () => {
        const file = writeTempConfig(`
sites:
  - url: https://example.com
    contentRequirement: Example
`);
        expect(() => loadConfig(file)).toThrow('interval must be a positive number');
    });

    it('throws if a site is missing url', () => {
        const file = writeTempConfig(`
interval: 60
sites:
  - contentRequirement: Example
`);
        expect(() => loadConfig(file)).toThrow('url and contentRequirement');
    });
});
