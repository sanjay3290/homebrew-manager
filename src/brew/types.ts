/**
 * Homebrew Manager - Type Definitions
 * Interfaces for Homebrew CLI JSON output
 */

/**
 * Installed version information for a formula
 */
export interface InstalledVersion {
    version: string;
    installed_as_dependency: boolean;
    installed_on_request: boolean;
}

/**
 * Formula (CLI package) information
 */
export interface Formula {
    name: string;
    full_name: string;
    desc: string;
    homepage: string;
    versions: {
        stable: string;
        head?: string;
        bottle: boolean;
    };
    installed: InstalledVersion[];
    outdated: boolean;
    pinned: boolean;
    dependencies?: string[];
}

/**
 * Cask (GUI application) information
 */
export interface Cask {
    token: string;
    name: string[];
    desc: string;
    homepage: string;
    version: string;
    installed: string | null;
    outdated: boolean;
    auto_updates?: boolean;
}

/**
 * Homebrew service information
 */
export interface BrewService {
    name: string;
    status: 'started' | 'stopped' | 'error' | 'unknown';
    user: string;
    file: string;
    pid?: number;
}

/**
 * Search results from brew search
 */
export interface SearchResults {
    formulae: string[];
    casks: string[];
}

/**
 * Outdated packages result
 */
export interface OutdatedResult {
    formulae: Formula[];
    casks: Cask[];
}

/**
 * Package type for tree view items
 */
export type PackageType = 'formula' | 'cask';
