/**
 * Homebrew Manager - Cache Management
 * Simple in-memory cache with TTL for package data
 */

interface CacheEntry<T> {
    data: T;
    timestamp: number;
    ttl: number;
}

export class CacheManager {
    private cache = new Map<string, CacheEntry<unknown>>();
    private defaultTTL = 5 * 60 * 1000; // 5 minutes default

    /**
     * Get cached data if still valid
     */
    get<T>(key: string): T | undefined {
        const entry = this.cache.get(key) as CacheEntry<T> | undefined;

        if (!entry) {
            return undefined;
        }

        const now = Date.now();
        if (now - entry.timestamp > entry.ttl) {
            this.cache.delete(key);
            return undefined;
        }

        return entry.data;
    }

    /**
     * Set cache data with optional custom TTL
     */
    set<T>(key: string, data: T, ttl?: number): void {
        this.cache.set(key, {
            data,
            timestamp: Date.now(),
            ttl: ttl ?? this.defaultTTL
        });
    }

    /**
     * Remove specific key from cache
     */
    invalidate(key: string): void {
        this.cache.delete(key);
    }

    /**
     * Clear all cached data
     */
    clear(): void {
        this.cache.clear();
    }

    /**
     * Check if cache has valid entry for key
     */
    has(key: string): boolean {
        return this.get(key) !== undefined;
    }
}

// Singleton cache instance
export const cache = new CacheManager();

// Cache keys
export const CACHE_KEYS = {
    INSTALLED_FORMULAE: 'installed_formulae',
    INSTALLED_CASKS: 'installed_casks',
    OUTDATED: 'outdated',
    SERVICES: 'services'
} as const;
