import fs from 'fs';
import yaml from 'js-yaml';
import { Config } from './types';

export function loadConfig(path: string): Config {
    if (!fs.existsSync(path)) {
        throw new Error(`Config file not found: ${path}`);
    }

    const file = fs.readFileSync(path, 'utf8');
    const config = yaml.load(file) as Config;

    if (!config || !Array.isArray(config.sites) || config.sites.length === 0) {
        throw new Error('Config must have at least one site defined');
    }

    if (!config.interval || config.interval < 1) {
        throw new Error('Config interval must be a positive number (seconds)');
    }

    for (const site of config.sites) {
        if (!site.url || !site.contentRequirement) {
            throw new Error(`Each site must have a url and contentRequirement. Invalid entry: ${JSON.stringify(site)}`);
        }
    }

    return config;
}
