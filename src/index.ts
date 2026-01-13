/**
 * LTK SDK - LikeToKnow.it / RewardStyle API SDK
 * 
 * Framework-agnostic SDK for LTK API integration
 * Works in browser and Node.js environments
 */

// Export authentication
export * from './auth';
export { LTKAuthService } from './auth/ltkAuth';

// Export API client
export * from './client';
export { LTKApiClient } from './client/ltkApiClient';

// Export utilities
export * from './utils';
export * from './utils/contentMatcher';

// Re-export types for convenience
export type {
  LTKTokens,
  LTKTokenPayload,
  LTKAuthState,
} from './auth/types';

export type {
  LTKAnalyticsParams,
} from './client/types';

export type {
  InstagramPost,
  LTKPost,
  MatchedContent,
} from './utils/contentMatcher';
