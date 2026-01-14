/**
 * Homebrew Manager - Services Tree Provider
 * Tree view provider for displaying Homebrew services
 */

import * as vscode from 'vscode';
import { BrewCLI } from '../brew/BrewService';
import { BrewService } from '../brew/types';

/**
 * Tree item representing a Homebrew service
 */
export class ServiceItem extends vscode.TreeItem {
    constructor(public readonly service: BrewService) {
        super(service.name, vscode.TreeItemCollapsibleState.None);

        this.contextValue = `service-${service.status}`;
        this.description = service.status;

        switch (service.status) {
            case 'started':
                this.iconPath = new vscode.ThemeIcon('play-circle', new vscode.ThemeColor('charts.green'));
                this.description = `Running${service.pid ? ` (PID: ${service.pid})` : ''}`;
                break;
            case 'stopped':
                this.iconPath = new vscode.ThemeIcon('circle-outline');
                this.description = 'Stopped';
                break;
            case 'error':
                this.iconPath = new vscode.ThemeIcon('error', new vscode.ThemeColor('charts.red'));
                this.description = 'Error';
                break;
            default:
                this.iconPath = new vscode.ThemeIcon('question');
                this.description = 'Unknown';
        }

        // Build tooltip with service details
        const tooltipParts = [`Service: ${service.name}`];
        if (service.status) {
            tooltipParts.push(`Status: ${service.status}`);
        }
        if (service.user) {
            tooltipParts.push(`User: ${service.user}`);
        }
        if (service.pid) {
            tooltipParts.push(`PID: ${service.pid}`);
        }
        if (service.file) {
            tooltipParts.push(`File: ${service.file}`);
        }
        this.tooltip = tooltipParts.join('\n');
    }
}

/**
 * Tree data provider for Homebrew services
 */
export class ServicesTreeProvider implements vscode.TreeDataProvider<ServiceItem> {
    private _onDidChangeTreeData = new vscode.EventEmitter<ServiceItem | undefined>();
    readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

    private services: BrewService[] = [];
    private isLoading = false;

    constructor(private brew: BrewCLI) { }

    /**
     * Notify tree view of data change
     */
    refresh(): void {
        this._onDidChangeTreeData.fire(undefined);
    }

    /**
     * Reload data from Homebrew CLI
     */
    async reload(): Promise<void> {
        if (this.isLoading) {
            return;
        }

        this.isLoading = true;

        try {
            this.services = await this.brew.getServices();
            this.refresh();
        } catch (error: any) {
            vscode.window.showErrorMessage(`Failed to load services: ${error.message}`);
        } finally {
            this.isLoading = false;
        }
    }

    /**
     * Get running service count
     */
    getRunningCount(): number {
        return this.services.filter(s => s.status === 'started').length;
    }

    getTreeItem(element: ServiceItem): vscode.TreeItem {
        return element;
    }

    async getChildren(element?: ServiceItem): Promise<ServiceItem[]> {
        if (element) {
            return [];
        }

        // Sort services: running first, then by name
        return this.services
            .sort((a, b) => {
                if (a.status === 'started' && b.status !== 'started') { return -1; }
                if (a.status !== 'started' && b.status === 'started') { return 1; }
                return a.name.localeCompare(b.name);
            })
            .map(s => new ServiceItem(s));
    }

    /**
     * Dispose of resources
     */
    dispose(): void {
        this._onDidChangeTreeData.dispose();
    }
}
