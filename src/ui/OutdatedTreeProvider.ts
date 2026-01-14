/**
 * Homebrew Manager - Outdated Tree Provider
 * Tree view provider for displaying outdated packages
 */

import * as vscode from 'vscode';
import { BrewCLI } from '../brew/BrewService';
import { Formula, Cask } from '../brew/types';

/**
 * Tree item representing an outdated package
 */
export class OutdatedItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly contextValue: string,
        public readonly formula?: Formula,
        public readonly cask?: Cask
    ) {
        super(label, vscode.TreeItemCollapsibleState.None);

        if (formula) {
            const currentVersion = formula.installed[0]?.version || 'unknown';
            const latestVersion = formula.versions.stable;
            this.description = `${currentVersion} → ${latestVersion}`;
            this.tooltip = `${formula.desc || formula.full_name}\n\nCurrent: ${currentVersion}\nLatest: ${latestVersion}`;
            this.iconPath = new vscode.ThemeIcon('arrow-up', new vscode.ThemeColor('charts.yellow'));
        }

        if (cask) {
            const currentVersion = cask.installed || 'unknown';
            const latestVersion = cask.version;
            this.description = `${currentVersion} → ${latestVersion}`;
            this.tooltip = `${cask.desc || cask.name.join(', ')}\n\nCurrent: ${currentVersion}\nLatest: ${latestVersion}`;
            this.iconPath = new vscode.ThemeIcon('arrow-up', new vscode.ThemeColor('charts.yellow'));
        }
    }

    /**
     * Get the package name
     */
    get packageName(): string | undefined {
        return this.formula?.name || this.cask?.token;
    }

    /**
     * Check if this is a cask
     */
    get isCask(): boolean {
        return !!this.cask;
    }
}

/**
 * Tree data provider for outdated packages
 */
export class OutdatedTreeProvider implements vscode.TreeDataProvider<OutdatedItem> {
    private _onDidChangeTreeData = new vscode.EventEmitter<OutdatedItem | undefined>();
    readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

    private formulae: Formula[] = [];
    private casks: Cask[] = [];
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
            const outdated = await this.brew.getOutdated();
            this.formulae = outdated.formulae;
            this.casks = outdated.casks;
            this.refresh();
        } catch (error: any) {
            vscode.window.showErrorMessage(`Failed to check for updates: ${error.message}`);
        } finally {
            this.isLoading = false;
        }
    }

    /**
     * Get total outdated count
     */
    getCount(): number {
        return this.formulae.length + this.casks.length;
    }

    getTreeItem(element: OutdatedItem): vscode.TreeItem {
        return element;
    }

    async getChildren(element?: OutdatedItem): Promise<OutdatedItem[]> {
        if (element) {
            return [];
        }

        const items: OutdatedItem[] = [];

        // Add outdated formulae
        for (const formula of this.formulae.sort((a, b) => a.name.localeCompare(b.name))) {
            items.push(new OutdatedItem(
                formula.name,
                'outdatedPackage',
                formula
            ));
        }

        // Add outdated casks
        for (const cask of this.casks.sort((a, b) => a.token.localeCompare(b.token))) {
            items.push(new OutdatedItem(
                cask.token,
                'outdatedPackage',
                undefined,
                cask
            ));
        }

        return items;
    }

    /**
     * Dispose of resources
     */
    dispose(): void {
        this._onDidChangeTreeData.dispose();
    }
}
