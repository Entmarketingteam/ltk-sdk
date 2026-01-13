/**
 * Storage abstraction for token management
 * Works in both browser and Node.js environments
 */

export interface TokenStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Browser localStorage implementation
 */
export class LocalStorage implements TokenStorage {
  getItem(key: string): string | null {
    if (typeof window === 'undefined' || !(window as any).localStorage) {
      return null;
    }
    return (window as any).localStorage.getItem(key);
  }

  setItem(key: string, value: string): void {
    if (typeof window !== 'undefined' && (window as any).localStorage) {
      (window as any).localStorage.setItem(key, value);
    }
  }

  removeItem(key: string): void {
    if (typeof window !== 'undefined' && (window as any).localStorage) {
      (window as any).localStorage.removeItem(key);
    }
  }
}

/**
 * In-memory storage for Node.js environments
 */
export class MemoryStorage implements TokenStorage {
  private data: Record<string, string> = {};

  getItem(key: string): string | null {
    return this.data[key] || null;
  }

  setItem(key: string, value: string): void {
    this.data[key] = value;
  }

  removeItem(key: string): void {
    delete this.data[key];
  }
}

/**
 * Get default storage based on environment
 */
export function getDefaultStorage(): TokenStorage {
  if (typeof window !== 'undefined' && (window as any).localStorage) {
    return new LocalStorage();
  }
  return new MemoryStorage();
}
