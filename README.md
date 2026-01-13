# LTK SDK

**LTK (LikeToKnow.it / RewardStyle) API SDK for TypeScript/JavaScript**

Framework-agnostic SDK for integrating with the LTK Creator API. Works in browser and Node.js environments.

## Features

✅ **Complete API Coverage** - All 14+ tested and working endpoints  
✅ **Framework Agnostic** - Works with React, Vue, Node.js, Python, etc.  
✅ **Type Safe** - Full TypeScript support  
✅ **Auto Token Refresh** - Automatic token refresh before expiration  
✅ **Revenue Matching** - Instagram Story link attribution utilities  
✅ **Dual-Header Auth** - Properly handles Authorization + X-id-token headers  

## Installation

```bash
npm install @ethanatchley/ltk-sdk
```

Or install from GitHub:

```bash
npm install github:ethanatchley/ltk-sdk
```

## Quick Start

### 1. Authenticate

```typescript
import { LTKAuthService } from '@ethanatchley/ltk-sdk';

const auth = new LTKAuthService();

// After OAuth flow, store tokens
auth.storeTokens({
  access_token: '...',
  id_token: '...',  // CRITICAL: Required for API
  refresh_token: '...',
  expires_at: Math.floor(Date.now() / 1000) + 36000,
  token_type: 'Bearer'
});
```

### 2. Create API Client

```typescript
import { LTKApiClient } from '@ethanatchley/ltk-sdk';

const client = new LTKApiClient(
  () => auth.getTokens()?.access_token || '',
  () => auth.getTokens()?.id_token || ''
);
```

### 3. Make API Calls

```typescript
// Get contributors
const contributors = await client.getContributors();

// Get performance summary
const summary = await client.getPerformanceSummary({
  start_date: '2025-10-01T00:00:00Z',
  end_date: '2025-10-07T23:59:59Z',
  publisher_ids: '293045',
  platform: 'rs,ltk'
});

// Get top performers with rs_url for revenue matching
const topLinks = await client.getTopPerformersLinks({
  start_date: '2025-10-01T00:00:00Z',
  end_date: '2025-10-07T23:59:59Z',
  publisher_ids: '293045',
  platform: 'rs,ltk'
});
```

### 4. Revenue Matching

```typescript
import { matchStoryLinksToCommissions, extractLTKAppLinkCodes } from '@ethanatchley/ltk-sdk';

// Extract link codes from Instagram Stories
const storyCodes = extractLTKAppLinkCodes(instagramStoryLinkText);

// Match to LTK commissions
const matches = matchStoryLinksToCommissions(storyCodes, ltkCommissions);
```

## Using with Backend Proxy

If using a backend proxy (recommended for production):

```typescript
const client = new LTKApiClient(
  () => auth.getTokens()?.access_token || '',
  () => auth.getTokens()?.id_token || '',
  {
    proxyBaseUrl: 'http://localhost:3001' // Your backend URL
  }
);
```

## Token Refresh

Tokens auto-refresh before expiration. Manual refresh:

```typescript
const newTokens = await auth.refresh_ltk_tokens(refreshToken);
```

## Complete Documentation

For complete API reference, authentication flows, and examples, see:
- [Complete API Reference](./docs/LTK-API-COMPLETE-REFERENCE.md)
- [Integration Guide](./docs/LTK-INTEGRATION-GUIDE.md)

## Available Endpoints

### Analytics
- `getContributors()` - Get contributor accounts
- `getHeroChart(params)` - Time-series chart data
- `getPerformanceSummary(params)` - Performance metrics
- `getPerformanceStats(params)` - Detailed stats
- `getTopPerformers(params)` - Top performing links
- `getTopPerformersLinks(params)` - Top links with rs_url
- `getTopPerformersAdvertisers(params)` - Top advertisers
- `getTopPerformersLTKs(params)` - Top LTK posts
- `getItemsSold(params)` - Individual sales
- `getCommissionsSummary(params)` - Commission summary

### User & Account
- `getUser(publisherId)` - User profile
- `getAccount(accountId)` - Account details
- `getAccountUsers(accountId)` - Account users
- `getUserInfo()` - Current user info
- `getPublicProfile(accountId)` - Public profile

### Integrations
- `getAmazonIdentities()` - Amazon affiliate identities
- `getLTKSearchTrends()` - Search trends

## Critical Requirements

⚠️ **Dual-Header Requirement**: Every API request requires BOTH:
- `Authorization: Bearer {access_token}`
- `X-id-token: {id_token}`

⚠️ **Base URL**: `https://api-gateway.rewardstyle.com`

⚠️ **Token Refresh**: Always capture `id_token` from refresh response

## License

MIT

## Support

For issues and questions, see the [complete reference documentation](./docs/LTK-API-COMPLETE-REFERENCE.md).
