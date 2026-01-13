/**
 * LTK API Client
 * 
 * Framework-agnostic client for LTK API
 * Supports both direct API calls and backend proxy
 */

import type { LTKAnalyticsParams } from './types';

const LTK_API_BASE = 'https://api-gateway.rewardstyle.com';

export interface LTKApiClientOptions {
  /**
   * Backend proxy base URL (optional)
   * If provided, requests go through proxy instead of directly to LTK API
   * Example: 'http://localhost:3001' or 'https://api.example.com'
   */
  proxyBaseUrl?: string;
  
  /**
   * Custom fetch implementation (for Node.js environments)
   */
  fetch?: typeof fetch;
}

export class LTKApiClient {
  private proxyBase: string;
  private fetchImpl: typeof fetch;

  constructor(
    private getAccessToken: () => string,
    private getIdToken: () => string,
    options: LTKApiClientOptions = {}
  ) {
    this.proxyBase = options.proxyBaseUrl ? `${options.proxyBaseUrl}/api/ltk` : '';
    this.fetchImpl = options.fetch || (typeof fetch !== 'undefined' ? fetch : require('node-fetch'));
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const accessToken = this.getAccessToken();
    const idToken = this.getIdToken();
    
    if (!accessToken || !idToken) {
      throw new Error('Both Access Token and ID Token are required');
    }

    // Use proxy if configured, otherwise direct API call
    const url = this.proxyBase 
      ? `${this.proxyBase}${endpoint}`
      : `${LTK_API_BASE}${endpoint}`;

    const baseHeaders: Record<string, string> = this.proxyBase
      ? {
          'Content-Type': 'application/json',
          'x-ltk-access-token': accessToken,
          'x-ltk-id-token': idToken,
        }
      : {
          'Authorization': `Bearer ${accessToken}`,
          'X-id-token': idToken, // CRITICAL: Both headers required
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        };
    
    const headers: Record<string, string> = {
      ...baseHeaders,
      ...(options.headers as Record<string, string> || {}),
    };
    
    const response = await this.fetchImpl(url, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      throw new Error('Unauthorized - token expired and no refresh handler configured');
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    return response.json();
  }

  // Analytics Endpoints
  async getContributors() {
    return this.request('/analytics/contributors');
  }

  async getHeroChart(params: LTKAnalyticsParams) {
    // Filter out undefined/null values and build query string
    const cleanParams: Record<string, string> = {};
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        cleanParams[key] = String(value);
      }
    });
    const query = new URLSearchParams(cleanParams).toString();
    return this.request(`/analytics/hero_chart${query ? `?${query}` : ''}`);
  }

  async getPerformanceSummary(params: LTKAnalyticsParams) {
    const query = new URLSearchParams(params as any).toString();
    return this.request(`/api/creator-analytics/v1/performance_summary${query ? `?${query}` : ''}`);
  }

  async getPerformanceStats(params: LTKAnalyticsParams) {
    const query = new URLSearchParams(params as any).toString();
    return this.request(`/api/creator-analytics/v1/performance_stats${query ? `?${query}` : ''}`);
  }

  async getTopPerformers(params: LTKAnalyticsParams) {
    const query = new URLSearchParams(params as any).toString();
    return this.request(`/analytics/top_performers/links${query ? `?${query}` : ''}`);
  }

  async getItemsSold(params: { limit?: number; next?: string; start?: string; end?: string; currency?: string } = {}) {
    const query = new URLSearchParams(params as any).toString();
    return this.request(`/api/creator-analytics/v1/items_sold${query ? `?${query}` : ''}`);
  }

  async getCommissionsSummary(params: { currency?: string } = {}) {
    const query = new URLSearchParams(params as any).toString();
    return this.request(`/api/creator-analytics/v1/commissions_summary${query ? `?${query}` : ''}`);
  }

  // User & Account Endpoints
  async getUser(publisherId: number) {
    return this.request(`/api/creator-account-service/v1/users/${publisherId}`);
  }

  async getAccount(accountId: number) {
    return this.request(`/api/creator-account-service/v1/accounts/${accountId}`);
  }

  async getAccountUsers(accountId: number) {
    return this.request(`/api/creator-account-service/v1/accounts/${accountId}/users`);
  }

  async getUserInfo() {
    return this.request('/api/co-api/v1/get_user_info');
  }

  async getPublicProfile(accountId: number) {
    return this.request(`/api/pub/v2/profiles/?rs_account_id=${accountId}`);
  }

  // Integration Endpoints
  async getAmazonIdentities() {
    return this.request('/api/co-api/v1/get_amazon_identities');
  }

  async getLTKSearchTrends() {
    return this.request('/api/ltk/v2/ltk_search_trends/');
  }

  async getTopPerformersAdvertisers(params: LTKAnalyticsParams) {
    const query = new URLSearchParams(params as any).toString();
    return this.request(`/analytics/top_performers/advertisers${query ? `?${query}` : ''}`);
  }

  async getTopPerformersLinks(params: LTKAnalyticsParams) {
    const query = new URLSearchParams(params as any).toString();
    return this.request(`/analytics/top_performers/links${query ? `?${query}` : ''}`);
  }

  async getTopPerformersLTKs(params: LTKAnalyticsParams) {
    const query = new URLSearchParams(params as any).toString();
    return this.request(`/analytics/top_performers/ltks${query ? `?${query}` : ''}`);
  }
}
