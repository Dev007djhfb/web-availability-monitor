import path from 'path';
import { Command } from 'commander';
import { loadConfig } from './config';
import { startScheduler } from './scheduler';
import { startServer } from './server';
import { CheckResult } from './types';

const program = new Command();

program
    .name('web-monitor')
    .description('Monitors web sites and reports their availability')
    .version('1.0.0')
    .option('-c, --config <path>', 'path to config file', 'config.yaml')
    .option('-i, --interval <seconds>', 'override check interval from config (seconds)')
    .parse(process.argv);

const opts = program.opts<{ config: string; interval?: string }>();
const configPath = path.resolve(opts.config);

let config;
try {
    config = loadConfig(configPath);
} catch (err) {
    console.error(`Failed to load config: ${(err as Error).message}`);
    process.exit(1);
}

if (opts.interval !== undefined) {
    const cliInterval = parseInt(opts.interval, 10);
    if (isNaN(cliInterval) || cliInterval < 1) {
        console.error('--interval must be a positive integer (seconds)');
        process.exit(1);
    }
    config.interval = cliInterval;
}

const store = new Map<string, CheckResult>();

const { scheduler } = startScheduler(config.sites, config.interval, store);
const server = startServer(store, config.sites);

function shutdown() {
    console.log('\nShutting down gracefully...');
    clearInterval(scheduler);
    server.close(() => {
        console.log('Server closed. Goodbye.');
        process.exit(0);
    });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
