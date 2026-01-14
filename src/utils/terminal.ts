/**
 * Homebrew Manager - Terminal Utilities
 * Helpers for running commands in integrated terminal
 */

import * as vscode from 'vscode';

let terminal: vscode.Terminal | undefined;

/**
 * Get or create a Homebrew terminal
 */
export function getTerminal(): vscode.Terminal {
    if (!terminal || terminal.exitStatus !== undefined) {
        terminal = vscode.window.createTerminal({
            name: 'Homebrew',
            iconPath: new vscode.ThemeIcon('beaker')
        });
    }
    return terminal;
}

/**
 * Run a command in the Homebrew terminal
 */
export function runInTerminal(command: string): void {
    const term = getTerminal();
    term.show();
    term.sendText(command);
}

/**
 * Dispose terminal on deactivation
 */
export function disposeTerminal(): void {
    if (terminal) {
        terminal.dispose();
        terminal = undefined;
    }
}
