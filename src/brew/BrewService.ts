/**
 * Homebrew Manager - Brew CLI Service
 * Wrapper around Homebrew CLI commands with JSON parsing
 */

import * as cp from 'child_process';
import * as vscode from 'vscode';
import { Formula, Cask, BrewService, SearchResults, OutdatedResult } from './types';

export class BrewCLI {
    private outputChannel: vscode.OutputChannel;

    constructor() {
        this.outputChannel = vscode.window.createOutputChannel('Homebrew');
    }

    /**
     * Execute a brew command and return stdout
     */
    private async exec(command: string): Promise<string> {
        return new Promise((resolve, reject) => {
            // Security: Validate command doesn't contain shell injection attempts
            const sanitizedCommand = command.replace(/[;&|`$()]/g, '');

            cp.exec(
                `brew ${sanitizedCommand}`,
                {
                    maxBuffer: 10 * 1024 * 1024, // 10MB buffer for large outputs
                    env: { ...process.env, HOMEBREW_NO_AUTO_UPDATE: '1' }
                },
                (error, stdout, stderr) => {
                    if (error) {
                        this.outputChannel.appendLine(`Error: ${stderr || error.message}`);
                        reject(new Error(stderr || error.message));
                    } else {
                        resolve(stdout);
                    }
                }
            );
        });
    }

    /**
     * Show the output channel to user
     */
    showOutput(): void {
        this.outputChannel.show();
    }

    /**
     * Log a message to output channel
     */
    log(message: string): void {
        this.outputChannel.appendLine(`[${new Date().toLocaleTimeString()}] ${message}`);
    }

    /**
     * Check if Homebrew is installed on the system
     */
    async isInstalled(): Promise<boolean> {
        try {
            await this.exec('--version');
            return true;
        } catch {
            return false;
        }
    }

    /**
     * Get all installed formulae with detailed info
     */
    async getInstalledFormulae(): Promise<Formula[]> {
        try {
            const output = await this.exec('info --json=v2 --installed');
            const data = JSON.parse(output);
            return data.formulae || [];
        } catch (error: any) {
            this.log(`Failed to get installed formulae: ${error.message}`);
            return [];
        }
    }

    /**
     * Get all installed casks with detailed info
     */
    async getInstalledCasks(): Promise<Cask[]> {
        try {
            const output = await this.exec('info --json=v2 --installed');
            const data = JSON.parse(output);
            return data.casks || [];
        } catch (error: any) {
            this.log(`Failed to get installed casks: ${error.message}`);
            return [];
        }
    }

    /**
     * Get list of outdated packages
     */
    async getOutdated(): Promise<OutdatedResult> {
        try {
            const output = await this.exec('outdated --json=v2');
            const data = JSON.parse(output);
            return {
                formulae: data.formulae || [],
                casks: data.casks || []
            };
        } catch (error: any) {
            this.log(`Failed to get outdated packages: ${error.message}`);
            return { formulae: [], casks: [] };
        }
    }

    /**
     * Search for packages by query
     */
    async search(query: string): Promise<SearchResults> {
        try {
            // Sanitize query to prevent injection
            const sanitizedQuery = query.replace(/[^a-zA-Z0-9@_\-./]/g, '');
            const output = await this.exec(`search --json ${sanitizedQuery}`);
            const data = JSON.parse(output);
            return {
                formulae: data.formulae || [],
                casks: data.casks || []
            };
        } catch (error: any) {
            this.log(`Search failed: ${error.message}`);
            return { formulae: [], casks: [] };
        }
    }

    /**
     * Get detailed info for a specific package
     */
    async getInfo(name: string, isCask: boolean = false): Promise<Formula | Cask | null> {
        try {
            // Sanitize package name
            const sanitizedName = name.replace(/[^a-zA-Z0-9@_\-./]/g, '');
            const flag = isCask ? '--cask' : '--formula';
            const output = await this.exec(`info --json=v2 ${flag} ${sanitizedName}`);
            const data = JSON.parse(output);
            return isCask ? data.casks?.[0] : data.formulae?.[0];
        } catch (error: any) {
            this.log(`Failed to get info for ${name}: ${error.message}`);
            return null;
        }
    }

    /**
     * Install a package
     */
    async install(name: string, isCask: boolean = false): Promise<void> {
        const sanitizedName = name.replace(/[^a-zA-Z0-9@_\-./]/g, '');
        const flag = isCask ? '--cask' : '';

        this.showOutput();
        this.log(`Installing ${sanitizedName}...`);

        try {
            await this.exec(`install ${flag} ${sanitizedName}`.trim());
            this.log(`✓ ${sanitizedName} installed successfully`);
        } catch (error: any) {
            this.log(`✗ Failed to install ${sanitizedName}: ${error.message}`);
            throw error;
        }
    }

    /**
     * Uninstall a package
     */
    async uninstall(name: string, isCask: boolean = false): Promise<void> {
        const sanitizedName = name.replace(/[^a-zA-Z0-9@_\-./]/g, '');
        const flag = isCask ? '--cask' : '';

        this.showOutput();
        this.log(`Uninstalling ${sanitizedName}...`);

        try {
            await this.exec(`uninstall ${flag} ${sanitizedName}`.trim());
            this.log(`✓ ${sanitizedName} uninstalled successfully`);
        } catch (error: any) {
            this.log(`✗ Failed to uninstall ${sanitizedName}: ${error.message}`);
            throw error;
        }
    }

    /**
     * Upgrade a package or all packages
     */
    async upgrade(name?: string, isCask: boolean = false): Promise<void> {
        this.showOutput();

        if (name) {
            const sanitizedName = name.replace(/[^a-zA-Z0-9@_\-./]/g, '');
            const flag = isCask ? '--cask' : '';

            this.log(`Upgrading ${sanitizedName}...`);

            try {
                await this.exec(`upgrade ${flag} ${sanitizedName}`.trim());
                this.log(`✓ ${sanitizedName} upgraded successfully`);
            } catch (error: any) {
                this.log(`✗ Failed to upgrade ${sanitizedName}: ${error.message}`);
                throw error;
            }
        } else {
            this.log('Upgrading all packages...');

            try {
                await this.exec('upgrade');
                this.log('✓ All packages upgraded successfully');
            } catch (error: any) {
                this.log(`✗ Failed to upgrade packages: ${error.message}`);
                throw error;
            }
        }
    }

    /**
     * Get dependencies of a formula
     */
    async getDependencies(name: string): Promise<string[]> {
        try {
            const sanitizedName = name.replace(/[^a-zA-Z0-9@_\-./]/g, '');
            const output = await this.exec(`deps ${sanitizedName}`);
            return output.trim().split('\n').filter(Boolean);
        } catch {
            return [];
        }
    }

    /**
     * Get what packages depend on this formula
     */
    async getDependents(name: string): Promise<string[]> {
        try {
            const sanitizedName = name.replace(/[^a-zA-Z0-9@_\-./]/g, '');
            const output = await this.exec(`uses --installed ${sanitizedName}`);
            return output.trim().split('\n').filter(Boolean);
        } catch {
            return [];
        }
    }

    /**
     * Get list of Homebrew services
     */
    async getServices(): Promise<BrewService[]> {
        try {
            const output = await this.exec('services list');
            const lines = output.trim().split('\n').slice(1); // Skip header line

            return lines.map(line => {
                const parts = line.split(/\s+/);
                return {
                    name: parts[0] || '',
                    status: this.parseStatus(parts[1] || ''),
                    user: parts[2] || '',
                    file: parts[3] || '',
                    pid: parts[4] ? parseInt(parts[4], 10) : undefined
                };
            }).filter(s => s.name);
        } catch (error: any) {
            this.log(`Failed to get services: ${error.message}`);
            return [];
        }
    }

    /**
     * Parse service status string
     */
    private parseStatus(status: string): BrewService['status'] {
        if (status === 'started') { return 'started'; }
        if (status === 'stopped' || status === 'none') { return 'stopped'; }
        if (status === 'error') { return 'error'; }
        return 'unknown';
    }

    /**
     * Start a Homebrew service
     */
    async startService(name: string): Promise<void> {
        const sanitizedName = name.replace(/[^a-zA-Z0-9@_\-./]/g, '');
        this.log(`Starting service ${sanitizedName}...`);

        try {
            await this.exec(`services start ${sanitizedName}`);
            this.log(`✓ Service ${sanitizedName} started`);
        } catch (error: any) {
            this.log(`✗ Failed to start service ${sanitizedName}: ${error.message}`);
            throw error;
        }
    }

    /**
     * Stop a Homebrew service
     */
    async stopService(name: string): Promise<void> {
        const sanitizedName = name.replace(/[^a-zA-Z0-9@_\-./]/g, '');
        this.log(`Stopping service ${sanitizedName}...`);

        try {
            await this.exec(`services stop ${sanitizedName}`);
            this.log(`✓ Service ${sanitizedName} stopped`);
        } catch (error: any) {
            this.log(`✗ Failed to stop service ${sanitizedName}: ${error.message}`);
            throw error;
        }
    }

    /**
     * Restart a Homebrew service
     */
    async restartService(name: string): Promise<void> {
        const sanitizedName = name.replace(/[^a-zA-Z0-9@_\-./]/g, '');
        this.log(`Restarting service ${sanitizedName}...`);

        try {
            await this.exec(`services restart ${sanitizedName}`);
            this.log(`✓ Service ${sanitizedName} restarted`);
        } catch (error: any) {
            this.log(`✗ Failed to restart service ${sanitizedName}: ${error.message}`);
            throw error;
        }
    }

    /**
     * Run brew cleanup to remove old versions
     */
    async cleanup(dryRun: boolean = true): Promise<string> {
        const flag = dryRun ? '--dry-run' : '';
        this.log(`Running cleanup${dryRun ? ' (dry run)' : ''}...`);

        try {
            const output = await this.exec(`cleanup ${flag}`.trim());
            this.log('✓ Cleanup completed');
            return output;
        } catch (error: any) {
            this.log(`✗ Cleanup failed: ${error.message}`);
            return error.message;
        }
    }

    /**
     * Run brew doctor to check system
     */
    async doctor(): Promise<string> {
        this.log('Running brew doctor...');

        try {
            const output = await this.exec('doctor');
            this.log('✓ Doctor check completed');
            return output || 'Your system is ready to brew.';
        } catch (error: any) {
            // Doctor returns non-zero exit on warnings
            return error.message || 'Unknown error running brew doctor';
        }
    }

    /**
     * Dispose of resources
     */
    dispose(): void {
        this.outputChannel.dispose();
    }
}
