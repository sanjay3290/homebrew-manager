/**
 * Homebrew Manager - Package Tree Provider
 * Tree view provider for displaying installed formulae and casks
 */

import * as vscode from 'vscode';
import { BrewCLI } from '../brew/BrewService';
import { Formula, Cask } from '../brew/types';

/**
 * Tree item representing a package or category
 */
export class PackageItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly contextValue: string,
        public readonly categoryId?: string,
        public readonly formula?: Formula,
        public readonly cask?: Cask
    ) {
        super(label, collapsibleState);

        if (formula) {
            const version = formula.installed[0]?.version || formula.versions.stable;
            this.description = version;
            this.tooltip = formula.desc || formula.full_name;
            this.iconPath = new vscode.ThemeIcon('package');

            if (formula.outdated) {
                this.contextValue = 'formula-outdated';
                this.iconPath = new vscode.ThemeIcon('arrow-up', new vscode.ThemeColor('charts.yellow'));
                this.description = `${version} → update available`;
            }

            if (formula.pinned) {
                this.iconPath = new vscode.ThemeIcon('pin', new vscode.ThemeColor('charts.blue'));
            }
        }

        if (cask) {
            this.description = cask.installed || cask.version;
            this.tooltip = cask.desc || cask.name.join(', ');
            this.iconPath = new vscode.ThemeIcon('desktop-download');

            if (cask.outdated) {
                this.contextValue = 'cask-outdated';
                this.iconPath = new vscode.ThemeIcon('arrow-up', new vscode.ThemeColor('charts.yellow'));
                this.description = `${cask.installed || cask.version} → update available`;
            }
        }

        if (contextValue === 'category') {
            this.iconPath = categoryId === 'formulae'
                ? new vscode.ThemeIcon('beaker')
                : new vscode.ThemeIcon('device-desktop');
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
 * Tree data provider for installed packages
 */
export class PackageTreeProvider implements vscode.TreeDataProvider<PackageItem> {
    private _onDidChangeTreeData = new vscode.EventEmitter<PackageItem | undefined>();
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
            const [formulae, casks] = await Promise.all([
                this.brew.getInstalledFormulae(),
                this.brew.getInstalledCasks()
            ]);

            this.formulae = formulae;
            this.casks = casks;
            this.refresh();
        } catch (error: any) {
            vscode.window.showErrorMessage(`Failed to load packages: ${error.message}`);
        } finally {
            this.isLoading = false;
        }
    }

    /**
     * Get counts for status bar
     */
    getCounts(): { formulae: number; casks: number } {
        return {
            formulae: this.formulae.length,
            casks: this.casks.length
        };
    }

    getTreeItem(element: PackageItem): vscode.TreeItem {
        return element;
    }

    async getChildren(element?: PackageItem): Promise<PackageItem[]> {
        if (!element) {
            // Root level - show categories
            return [
                new PackageItem(
                    `Formulae (${this.formulae.length})`,
                    vscode.TreeItemCollapsibleState.Expanded,
                    'category',
                    'formulae'
                ),
                new PackageItem(
                    `Casks (${this.casks.length})`,
                    vscode.TreeItemCollapsibleState.Expanded,
                    'category',
                    'casks'
                )
            ];
        }

        if (element.contextValue === 'category') {
            if (element.categoryId === 'formulae') {
                return this.formulae
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map(f => new PackageItem(
                        f.name,
                        vscode.TreeItemCollapsibleState.None,
                        'formula',
                        undefined,
                        f
                    ));
            } else {
                return this.casks
                    .sort((a, b) => a.token.localeCompare(b.token))
                    .map(c => new PackageItem(
                        c.token,
                        vscode.TreeItemCollapsibleState.None,
                        'cask',
                        undefined,
                        undefined,
                        c
                    ));
            }
        }

        return [];
    }

    /**
     * Dispose of resources
     */
    dispose(): void {
        this._onDidChangeTreeData.dispose();
    }
}
