/**
 * Homebrew Manager - Package Detail Panel
 * Webview panel for displaying detailed package information
 */

import * as vscode from 'vscode';
import { BrewCLI } from '../brew/BrewService';
import { Formula, Cask } from '../brew/types';

export class PackageDetailPanel {
    public static currentPanel: PackageDetailPanel | undefined;
    private static readonly viewType = 'homebrewPackageDetail';

    private readonly _panel: vscode.WebviewPanel;
    private readonly _brew: BrewCLI;
    private _disposables: vscode.Disposable[] = [];

    private constructor(panel: vscode.WebviewPanel, brew: BrewCLI) {
        this._panel = panel;
        this._brew = brew;

        // Handle panel disposal
        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
    }

    /**
     * Create or reveal the package detail panel
     */
    public static async show(
        brew: BrewCLI,
        packageName: string,
        isCask: boolean
    ): Promise<void> {
        const column = vscode.ViewColumn.Beside;

        // Reuse existing panel if available
        if (PackageDetailPanel.currentPanel) {
            PackageDetailPanel.currentPanel._panel.reveal(column);
            await PackageDetailPanel.currentPanel.update(packageName, isCask);
            return;
        }

        // Create new panel
        const panel = vscode.window.createWebviewPanel(
            PackageDetailPanel.viewType,
            `Package: ${packageName}`,
            column,
            {
                enableScripts: false,
                localResourceRoots: []
            }
        );

        PackageDetailPanel.currentPanel = new PackageDetailPanel(panel, brew);
        await PackageDetailPanel.currentPanel.update(packageName, isCask);
    }

    /**
     * Update panel with package information
     */
    private async update(packageName: string, isCask: boolean): Promise<void> {
        this._panel.title = `Package: ${packageName}`;

        const info = await this._brew.getInfo(packageName, isCask);

        if (!info) {
            this._panel.webview.html = this.getErrorHtml(packageName);
            return;
        }

        if (isCask) {
            this._panel.webview.html = this.getCaskHtml(info as Cask);
        } else {
            const deps = await this._brew.getDependencies(packageName);
            const dependents = await this._brew.getDependents(packageName);
            this._panel.webview.html = this.getFormulaHtml(info as Formula, deps, dependents);
        }
    }

    /**
     * Generate HTML for formula details
     */
    private getFormulaHtml(formula: Formula, deps: string[], dependents: string[]): string {
        const version = formula.installed[0]?.version || formula.versions.stable;
        const installedAsDependency = formula.installed[0]?.installed_as_dependency ? 'Yes' : 'No';

        return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${formula.name}</title>
        <style>
          body {
            font-family: var(--vscode-font-family);
            color: var(--vscode-foreground);
            background-color: var(--vscode-editor-background);
            padding: 20px;
            line-height: 1.6;
          }
          h1 {
            color: var(--vscode-textLink-foreground);
            border-bottom: 1px solid var(--vscode-panel-border);
            padding-bottom: 10px;
          }
          h2 {
            margin-top: 20px;
            color: var(--vscode-descriptionForeground);
          }
          .info-row {
            display: flex;
            margin: 8px 0;
          }
          .info-label {
            font-weight: bold;
            min-width: 150px;
            color: var(--vscode-descriptionForeground);
          }
          .info-value {
            color: var(--vscode-foreground);
          }
          a {
            color: var(--vscode-textLink-foreground);
          }
          .tag {
            display: inline-block;
            background: var(--vscode-badge-background);
            color: var(--vscode-badge-foreground);
            padding: 2px 8px;
            border-radius: 4px;
            margin: 2px;
            font-size: 12px;
          }
          .tag-warning {
            background: var(--vscode-editorWarning-foreground);
          }
          .tag-success {
            background: var(--vscode-gitDecoration-addedResourceForeground);
          }
          .description {
            font-style: italic;
            color: var(--vscode-descriptionForeground);
            margin: 10px 0 20px;
          }
        </style>
      </head>
      <body>
        <h1>🍺 ${formula.name}</h1>
        <p class="description">${formula.desc || 'No description available'}</p>
        
        <h2>📋 Package Info</h2>
        <div class="info-row">
          <span class="info-label">Full Name:</span>
          <span class="info-value">${formula.full_name}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Installed Version:</span>
          <span class="info-value">${version}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Latest Version:</span>
          <span class="info-value">${formula.versions.stable}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Homepage:</span>
          <span class="info-value"><a href="${formula.homepage}">${formula.homepage}</a></span>
        </div>
        <div class="info-row">
          <span class="info-label">Installed as Dependency:</span>
          <span class="info-value">${installedAsDependency}</span>
        </div>
        
        <h2>🔗 Dependencies (${deps.length})</h2>
        <div>
          ${deps.length ? deps.map(d => `<span class="tag">${d}</span>`).join('') : '<em>No dependencies</em>'}
        </div>
        
        <h2>⬅️ Used By (${dependents.length})</h2>
        <div>
          ${dependents.length ? dependents.map(d => `<span class="tag">${d}</span>`).join('') : '<em>Not used by any installed packages</em>'}
        </div>
        
        ${formula.outdated ? '<p><span class="tag tag-warning">⬆️ Update Available</span></p>' : ''}
        ${formula.pinned ? '<p><span class="tag">📌 Pinned</span></p>' : ''}
      </body>
      </html>
    `;
    }

    /**
     * Generate HTML for cask details
     */
    private getCaskHtml(cask: Cask): string {
        return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${cask.token}</title>
        <style>
          body {
            font-family: var(--vscode-font-family);
            color: var(--vscode-foreground);
            background-color: var(--vscode-editor-background);
            padding: 20px;
            line-height: 1.6;
          }
          h1 {
            color: var(--vscode-textLink-foreground);
            border-bottom: 1px solid var(--vscode-panel-border);
            padding-bottom: 10px;
          }
          h2 {
            margin-top: 20px;
            color: var(--vscode-descriptionForeground);
          }
          .info-row {
            display: flex;
            margin: 8px 0;
          }
          .info-label {
            font-weight: bold;
            min-width: 150px;
            color: var(--vscode-descriptionForeground);
          }
          .info-value {
            color: var(--vscode-foreground);
          }
          a {
            color: var(--vscode-textLink-foreground);
          }
          .tag {
            display: inline-block;
            background: var(--vscode-badge-background);
            color: var(--vscode-badge-foreground);
            padding: 2px 8px;
            border-radius: 4px;
            margin: 2px;
            font-size: 12px;
          }
          .tag-warning {
            background: var(--vscode-editorWarning-foreground);
          }
          .description {
            font-style: italic;
            color: var(--vscode-descriptionForeground);
            margin: 10px 0 20px;
          }
        </style>
      </head>
      <body>
        <h1>🖥️ ${cask.token}</h1>
        <p class="description">${cask.desc || 'No description available'}</p>
        
        <h2>📋 Cask Info</h2>
        <div class="info-row">
          <span class="info-label">Name:</span>
          <span class="info-value">${cask.name.join(', ')}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Installed Version:</span>
          <span class="info-value">${cask.installed || 'Not installed'}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Latest Version:</span>
          <span class="info-value">${cask.version}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Homepage:</span>
          <span class="info-value"><a href="${cask.homepage}">${cask.homepage}</a></span>
        </div>
        <div class="info-row">
          <span class="info-label">Auto Updates:</span>
          <span class="info-value">${cask.auto_updates ? 'Yes' : 'No'}</span>
        </div>
        
        ${cask.outdated ? '<p><span class="tag tag-warning">⬆️ Update Available</span></p>' : ''}
      </body>
      </html>
    `;
    }

    /**
     * Generate error HTML
     */
    private getErrorHtml(packageName: string): string {
        return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <style>
          body {
            font-family: var(--vscode-font-family);
            color: var(--vscode-errorForeground);
            background-color: var(--vscode-editor-background);
            padding: 20px;
            text-align: center;
          }
        </style>
      </head>
      <body>
        <h1>❌ Error</h1>
        <p>Could not load information for package: ${packageName}</p>
      </body>
      </html>
    `;
    }

    /**
     * Dispose of panel resources
     */
    public dispose(): void {
        PackageDetailPanel.currentPanel = undefined;

        this._panel.dispose();

        while (this._disposables.length) {
            const disposable = this._disposables.pop();
            if (disposable) {
                disposable.dispose();
            }
        }
    }
}
