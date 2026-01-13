/**
 * LTK OAuth Authentication Service
 * 
 * Framework-agnostic authentication service for LTK API
 * Works in browser and Node.js environments
 */

import { jwtDecode } from 'jwt-decode';
import type { LTKTokens, LTKTokenPayload, LTKAuthState } from './types';
import type { TokenStorage } from './storage';
import { getDefaultStorage } from './storage';

const LTK_TOKENS_KEY = 'ltk_tokens';
const REFRESH_BUFFER = 5 * 60; // Refresh 5 minutes before expiration

export class LTKAuthService {
  private refreshTimer: NodeJS.Timeout | null = null;
  private onTokenRefreshCallbacks: Array<(tokens: LTKTokens) => void> = [];
  private onAuthErrorCallbacks: Array<(error: Error) => void> = [];
  private storage: TokenStorage;

  constructor(storage?: TokenStorage) {
    this.storage = storage || getDefaultStorage();
  }

  /**
   * Store LTK tokens securely
   */
  storeTokens(tokens: LTKTokens): void {
    this.storage.setItem(LTK_TOKENS_KEY, JSON.stringify(tokens));
    this.scheduleTokenRefresh(tokens);
    this.notifyTokenRefresh(tokens);
  }

  /**
   * Retrieve stored LTK tokens
   */
  getTokens(): LTKTokens | null {
    try {
      const stored = this.storage.getItem(LTK_TOKENS_KEY);
      if (!stored) return null;
      
      const parsed = JSON.parse(stored);
      // Validate that tokens have required fields (especially id_token for new API gateway)
      if (parsed && parsed.access_token) {
        // If old format (missing id_token), return null to force re-auth
        if (!parsed.id_token) {
          console.warn('Old token format detected (missing id_token), clearing tokens');
          this.clearTokens();
          return null;
        }
        return parsed;
      }
      return null;
    } catch (error) {
      // Silently handle any errors - corrupted storage, etc.
      console.warn('Error reading tokens from storage:', error);
      return null;
    }
  }

  /**
   * Clear stored tokens and cancel refresh timer
   */
  clearTokens(): void {
    this.storage.removeItem(LTK_TOKENS_KEY);
    this.cancelTokenRefresh();
  }

  /**
   * Decode JWT access token to extract payload
   */
  decodeToken(accessToken: string): LTKTokenPayload | null {
    try {
      return jwtDecode<LTKTokenPayload>(accessToken);
    } catch (error) {
      // Silently handle invalid tokens - they may not exist or be malformed
      return null;
    }
  }

  /**
   * Get current authentication state
   */
  getAuthState(): LTKAuthState {
    try {
      const tokens = this.getTokens();
      
      if (!tokens) {
        return {
          tokens: null,
          decodedToken: null,
          isAuthenticated: false,
          isExpired: false,
          expiresIn: null,
        };
      }

      const decodedToken = this.decodeToken(tokens.access_token);
      const now = Math.floor(Date.now() / 1000);
      const isExpired = tokens.expires_at <= now;
      const expiresIn = tokens.expires_at - now;

      return {
        tokens,
        decodedToken,
        isAuthenticated: !isExpired,
        isExpired,
        expiresIn: expiresIn > 0 ? expiresIn : null,
      };
    } catch (error) {
      console.error('Error getting auth state:', error);
      return {
        tokens: null,
        decodedToken: null,
        isAuthenticated: false,
        isExpired: false,
        expiresIn: null,
      };
    }
  }

  /**
   * Check if token needs refresh (within 5 minutes of expiration)
   */
  needsRefresh(): boolean {
    const tokens = this.getTokens();
    if (!tokens) return false;

    const now = Math.floor(Date.now() / 1000);
    return tokens.expires_at - now <= REFRESH_BUFFER;
  }

  /**
   * Refresh LTK tokens using refresh token
   * 
   * Uses Auth0 Token Endpoint: https://creator-auth.shopltk.com/oauth/token
   * Client ID: iKyQz7GfBMBPqUqCbbKSNBUlM2VpNWUT
   * 
   * IMPORTANT: Captures both access_token AND id_token from the response.
   * Both tokens are required for the new API gateway.
   */
  async refresh_ltk_tokens(refresh_token: string): Promise<LTKTokens> {
    const auth0TokenEndpoint = 'https://creator-auth.shopltk.com/oauth/token';
    const clientId = 'iKyQz7GfBMBPqUqCbbKSNBUlM2VpNWUT';
    
    const response = await fetch(auth0TokenEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refresh_token,
        client_id: clientId,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Token refresh failed: ${response.status} - ${errorText}`);
    }

    const data = await response.json() as {
      access_token?: string;
      id_token?: string;
      refresh_token?: string;
      expires_in?: number;
      token_type?: string;
    };
    
    // CRITICAL: Capture both access_token AND id_token
    if (!data.access_token) {
      throw new Error('Missing access_token in refresh response');
    }
    if (!data.id_token) {
      throw new Error('Missing id_token in refresh response - required for new API gateway');
    }

    const tokens: LTKTokens = {
      access_token: data.access_token,
      id_token: data.id_token, // Required for X-id-token header
      refresh_token: data.refresh_token || refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + (data.expires_in || 3600),
      token_type: data.token_type || 'Bearer',
    };

    this.storeTokens(tokens);
    return tokens;
  }

  /**
   * Refresh the access token using stored refresh token
   */
  async refreshAccessToken(): Promise<LTKTokens> {
    const tokens = this.getTokens();
    if (!tokens || !tokens.refresh_token) {
      throw new Error('No refresh token available');
    }

    return this.refresh_ltk_tokens(tokens.refresh_token);
  }

  /**
   * Schedule automatic token refresh before expiration
   */
  private scheduleTokenRefresh(tokens: LTKTokens): void {
    this.cancelTokenRefresh();

    const now = Math.floor(Date.now() / 1000);
    const timeUntilRefresh = (tokens.expires_at - now - REFRESH_BUFFER) * 1000;

    if (timeUntilRefresh > 0) {
      this.refreshTimer = setTimeout(async () => {
        try {
          await this.refreshAccessToken();
        } catch (error) {
          console.error('Auto-refresh failed:', error);
        }
      }, timeUntilRefresh);
    }
  }

  /**
   * Public method to schedule refresh on initialization
   */
  scheduleTokenRefreshOnInit(tokens: LTKTokens): void {
    this.scheduleTokenRefresh(tokens);
  }

  /**
   * Cancel scheduled token refresh
   */
  private cancelTokenRefresh(): void {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  /**
   * Register callback for token refresh events
   */
  onTokenRefresh(callback: (tokens: LTKTokens) => void): () => void {
    this.onTokenRefreshCallbacks.push(callback);
    return () => {
      this.onTokenRefreshCallbacks = this.onTokenRefreshCallbacks.filter(cb => cb !== callback);
    };
  }

  /**
   * Register callback for authentication errors
   */
  onAuthError(callback: (error: Error) => void): () => void {
    this.onAuthErrorCallbacks.push(callback);
    return () => {
      this.onAuthErrorCallbacks = this.onAuthErrorCallbacks.filter(cb => cb !== callback);
    };
  }

  /**
   * Notify all token refresh callbacks
   */
  private notifyTokenRefresh(tokens: LTKTokens): void {
    this.onTokenRefreshCallbacks.forEach(callback => callback(tokens));
  }

  /**
   * Notify all error callbacks
   */
  private notifyAuthError(error: Error): void {
    this.onAuthErrorCallbacks.forEach(callback => callback(error));
  }
}
