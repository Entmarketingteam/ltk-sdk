/**
 * Type definitions for LTK authentication
 */

export interface LTKTokens {
  access_token: string;
  id_token: string; // ID token required for new API gateway
  refresh_token: string;
  expires_at: number; // Unix timestamp in seconds
  token_type: string;
}

export interface LTKTokenPayload {
  sub: string; // User ID
  email?: string;
  name?: string;
  exp: number; // Expiration timestamp
  iat: number; // Issued at timestamp
  [key: string]: any; // Other claims
}

export interface LTKAuthState {
  tokens: LTKTokens | null;
  decodedToken: LTKTokenPayload | null;
  isAuthenticated: boolean;
  isExpired: boolean;
  expiresIn: number | null; // Seconds until expiration
}
