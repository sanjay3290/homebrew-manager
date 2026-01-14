/**
 * Homebrew Manager - VS Code Extension
 * Main entry point for the extension
 * 
 * Provides a comprehensive GUI for managing Homebrew packages on macOS
 */

import * as vscode from 'vscode';
import { BrewCLI } from './brew/BrewService';
import { PackageTreeProvider, PackageItem } from './ui/PackageTreeProvider';
import { OutdatedTreeProvider, OutdatedItem } from './ui/OutdatedTreeProvider';
import { ServicesTreeProvider, ServiceItem } from './ui/ServicesTreeProvider';
import { PackageDetailPanel } from './ui/PackageDetailPanel';
import { disposeTerminal } from './utils/terminal';

let brew: BrewCLI;
let packageProvider: PackageTreeProvider;
let outdatedProvider: OutdatedTreeProvider;
let servicesProvider: ServicesTreeProvider;

/**
 * Extension activation
 */
export async function activate(context: vscode.ExtensionContext): Promise<void> {
    // Check if running on macOS
    if (process.platform !== 'darwin') {
        vscode.window.showErrorMessage(
            'Homebrew Manager is only available on macOS.'
        );
        return;
    }

    // Initialize Brew CLI service
    brew = new BrewCLI();

    // Check if Homebrew is installed
    const isInstalled = await brew.isInstalled();
    if (!isInstalled) {
        const selection = await vscode.window.showErrorMessage(
            'Homebrew is not installed. Please install it to use this extension.',
            'Open Homebrew Website',
            'Dismiss'
        );

        if (selection === 'Open Homebrew Website') {
            vscode.env.openExternal(vscode.Uri.parse('https://brew.sh'));
        }
        return;
    }

    // Initialize providers
    packageProvider = new PackageTreeProvider(brew);
    outdatedProvider = new OutdatedTreeProvider(brew);
    servicesProvider = new ServicesTreeProvider(brew);

    // Register tree views
    const packageTree = vscode.window.createTreeView('homebrewPackages', {
        treeDataProvider: packageProvider,
        showCollapseAll: true
    });

    const outdatedTree = vscode.window.createTreeView('homebrewOutdated', {
        treeDataProvider: outdatedProvider
    });

    const servicesTree = vscode.window.createTreeView('homebrewServices', {
        treeDataProvider: servicesProvider
    });

    // Add tree views to subscriptions for cleanup
    context.subscriptions.push(packageTree, outdatedTree, servicesTree);

    // Register all commands
    registerCommands(context);

    // Initial data load
    await loadAllData();

    // Show welcome message
    vscode.window.setStatusBarMessage('🍺 Homebrew Manager activated', 3000);
}

/**
 * Register all extension commands
 */
function registerCommands(context: vscode.ExtensionContext): void {
    // Refresh command
    context.subscriptions.push(
        vscode.commands.registerCommand('homebrew.refresh', async () => {
            await loadAllData();
            vscode.window.setStatusBarMessage('🍺 Homebrew data refreshed', 2000);
        })
    );

    // Install command
    context.subscriptions.push(
        vscode.commands.registerCommand('homebrew.install', async () => {
            const query = await vscode.window.showInputBox({
                prompt: 'Enter package name to search',
                placeHolder: 'e.g., node, python, visual-studio-code'
            });

            if (!query) {
                return;
            }

            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: 'Searching packages...',
                cancellable: false
            }, async () => {
                const results = await brew.search(query);
                const items = [
                    ...results.formulae.map(f => ({
                        label: f,
                        description: '$(beaker) Formula',
                        isCask: false
                    })),
                    ...results.casks.map(c => ({
                        label: c,
                        description: '$(device-desktop) Cask',
                        isCask: true
                    }))
                ];

                if (items.length === 0) {
                    vscode.window.showInformationMessage(`No packages found for "${query}"`);
                    return;
                }

                const selected = await vscode.window.showQuickPick(items, {
                    placeHolder: 'Select package to install',
                    matchOnDescription: true
                });

                if (selected) {
                    await installPackage(selected.label, selected.isCask);
                }
            });
        })
    );

    // Search command (alias for install)
    context.subscriptions.push(
        vscode.commands.registerCommand('homebrew.search', async () => {
            await vscode.commands.executeCommand('homebrew.install');
        })
    );

    // Uninstall command
    context.subscriptions.push(
        vscode.commands.registerCommand('homebrew.uninstall', async (item?: PackageItem) => {
            if (!item) {
                vscode.window.showWarningMessage('Please select a package to uninstall');
                return;
            }

            const name = item.packageName;
            const isCask = item.isCask;

            if (!name) {
                return;
            }

            // Check for dependents
            const dependents = await brew.getDependents(name);
            let confirmMessage = `Are you sure you want to uninstall ${name}?`;

            if (dependents.length > 0) {
                confirmMessage += `\n\n⚠️ Warning: The following packages depend on ${name}:\n${dependents.join(', ')}`;
            }

            const confirm = await vscode.window.showWarningMessage(
                confirmMessage,
                { modal: true },
                'Uninstall'
            );

            if (confirm === 'Uninstall') {
                await vscode.window.withProgress({
                    location: vscode.ProgressLocation.Notification,
                    title: `Uninstalling ${name}...`,
                    cancellable: false
                }, async () => {
                    try {
                        await brew.uninstall(name, isCask);
                        await loadAllData();
                        vscode.window.showInformationMessage(`✓ ${name} uninstalled successfully`);
                    } catch (error: any) {
                        vscode.window.showErrorMessage(`Failed to uninstall ${name}: ${error.message}`);
                    }
                });
            }
        })
    );

    // Upgrade single package command
    context.subscriptions.push(
        vscode.commands.registerCommand('homebrew.upgrade', async (item?: PackageItem | OutdatedItem) => {
            let name: string | undefined;
            let isCask = false;

            if (item) {
                if (item instanceof PackageItem) {
                    name = item.packageName;
                    isCask = item.isCask;
                } else if (item instanceof OutdatedItem) {
                    name = item.packageName;
                    isCask = item.isCask;
                }
            }

            if (!name) {
                vscode.window.showWarningMessage('Please select a package to upgrade');
                return;
            }

            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: `Upgrading ${name}...`,
                cancellable: false
            }, async () => {
                try {
                    await brew.upgrade(name, isCask);
                    await loadAllData();
                    vscode.window.showInformationMessage(`✓ ${name} upgraded successfully`);
                } catch (error: any) {
                    vscode.window.showErrorMessage(`Failed to upgrade ${name}: ${error.message}`);
                }
            });
        })
    );

    // Upgrade all packages command
    context.subscriptions.push(
        vscode.commands.registerCommand('homebrew.upgradeAll', async () => {
            const outdatedCount = outdatedProvider.getCount();

            if (outdatedCount === 0) {
                vscode.window.showInformationMessage('All packages are up to date!');
                return;
            }

            const confirm = await vscode.window.showInformationMessage(
                `Upgrade all ${outdatedCount} outdated package(s)?`,
                'Upgrade All',
                'Cancel'
            );

            if (confirm === 'Upgrade All') {
                await vscode.window.withProgress({
                    location: vscode.ProgressLocation.Notification,
                    title: 'Upgrading all packages...',
                    cancellable: false
                }, async () => {
                    try {
                        await brew.upgrade();
                        await loadAllData();
                        vscode.window.showInformationMessage('✓ All packages upgraded successfully');
                    } catch (error: any) {
                        vscode.window.showErrorMessage(`Failed to upgrade packages: ${error.message}`);
                    }
                });
            }
        })
    );

    // Show package info command
    context.subscriptions.push(
        vscode.commands.registerCommand('homebrew.showInfo', async (item?: PackageItem) => {
            if (!item) {
                vscode.window.showWarningMessage('Please select a package to view');
                return;
            }

            const name = item.packageName;
            if (!name) {
                return;
            }

            await PackageDetailPanel.show(brew, name, item.isCask);
        })
    );

    // Start service command
    context.subscriptions.push(
        vscode.commands.registerCommand('homebrew.startService', async (item?: ServiceItem) => {
            if (!item) {
                vscode.window.showWarningMessage('Please select a service to start');
                return;
            }

            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: `Starting ${item.service.name}...`,
                cancellable: false
            }, async () => {
                try {
                    await brew.startService(item.service.name);
                    await servicesProvider.reload();
                    vscode.window.showInformationMessage(`✓ Service ${item.service.name} started`);
                } catch (error: any) {
                    vscode.window.showErrorMessage(`Failed to start ${item.service.name}: ${error.message}`);
                }
            });
        })
    );

    // Stop service command
    context.subscriptions.push(
        vscode.commands.registerCommand('homebrew.stopService', async (item?: ServiceItem) => {
            if (!item) {
                vscode.window.showWarningMessage('Please select a service to stop');
                return;
            }

            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: `Stopping ${item.service.name}...`,
                cancellable: false
            }, async () => {
                try {
                    await brew.stopService(item.service.name);
                    await servicesProvider.reload();
                    vscode.window.showInformationMessage(`✓ Service ${item.service.name} stopped`);
                } catch (error: any) {
                    vscode.window.showErrorMessage(`Failed to stop ${item.service.name}: ${error.message}`);
                }
            });
        })
    );

    // Restart service command
    context.subscriptions.push(
        vscode.commands.registerCommand('homebrew.restartService', async (item?: ServiceItem) => {
            if (!item) {
                vscode.window.showWarningMessage('Please select a service to restart');
                return;
            }

            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: `Restarting ${item.service.name}...`,
                cancellable: false
            }, async () => {
                try {
                    await brew.restartService(item.service.name);
                    await servicesProvider.reload();
                    vscode.window.showInformationMessage(`✓ Service ${item.service.name} restarted`);
                } catch (error: any) {
                    vscode.window.showErrorMessage(`Failed to restart ${item.service.name}: ${error.message}`);
                }
            });
        })
    );

    // Cleanup command
    context.subscriptions.push(
        vscode.commands.registerCommand('homebrew.cleanup', async () => {
            // First show dry run
            const dryRunOutput = await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: 'Checking for items to clean up...',
                cancellable: false
            }, async () => {
                return await brew.cleanup(true);
            });

            if (!dryRunOutput || dryRunOutput.trim() === '') {
                vscode.window.showInformationMessage('Nothing to clean up!');
                return;
            }

            // Show what would be cleaned
            const doc = await vscode.workspace.openTextDocument({
                content: `# Homebrew Cleanup Preview\n\nThe following items would be removed:\n\n${dryRunOutput}`,
                language: 'markdown'
            });
            await vscode.window.showTextDocument(doc, { preview: true });

            const confirm = await vscode.window.showInformationMessage(
                'Proceed with cleanup?',
                'Clean Up',
                'Cancel'
            );

            if (confirm === 'Clean Up') {
                await vscode.window.withProgress({
                    location: vscode.ProgressLocation.Notification,
                    title: 'Running cleanup...',
                    cancellable: false
                }, async () => {
                    await brew.cleanup(false);
                    vscode.window.showInformationMessage('✓ Cleanup completed');
                });
            }
        })
    );

    // Doctor command
    context.subscriptions.push(
        vscode.commands.registerCommand('homebrew.doctor', async () => {
            const output = await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: 'Running brew doctor...',
                cancellable: false
            }, async () => {
                return await brew.doctor();
            });

            const doc = await vscode.workspace.openTextDocument({
                content: `# Homebrew Doctor Report\n\n${output}`,
                language: 'markdown'
            });
            await vscode.window.showTextDocument(doc, { preview: true });
        })
    );
}

/**
 * Install a package with progress
 */
async function installPackage(name: string, isCask: boolean): Promise<void> {
    await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: `Installing ${name}...`,
        cancellable: false
    }, async () => {
        try {
            await brew.install(name, isCask);
            await loadAllData();
            vscode.window.showInformationMessage(`✓ ${name} installed successfully`);
        } catch (error: any) {
            vscode.window.showErrorMessage(`Failed to install ${name}: ${error.message}`);
        }
    });
}

/**
 * Load all data from Homebrew
 */
async function loadAllData(): Promise<void> {
    await Promise.all([
        packageProvider.reload(),
        outdatedProvider.reload(),
        servicesProvider.reload()
    ]);
}

/**
 * Extension deactivation
 */
export function deactivate(): void {
    if (brew) {
        brew.dispose();
    }
    if (packageProvider) {
        packageProvider.dispose();
    }
    if (outdatedProvider) {
        outdatedProvider.dispose();
    }
    if (servicesProvider) {
        servicesProvider.dispose();
    }
    disposeTerminal();
}
