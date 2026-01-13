/**
 * Content Matcher: Links Instagram posts to LTK sales data
 * 
 * Revenue matching utilities for Instagram Story attribution
 */

export interface InstagramPost {
  id: string;
  platform: string;
  external_post_id: string;
  post_url?: string;
  caption?: string;
  published_at: string;
  post_type: string;
  impressions?: number;
  reach?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  saves?: number;
  engagement_rate?: number;
}

export interface LTKPost {
  id: string;
  ltk_id: string;
  permalink?: string;
  rs_url?: string; // Required for matching Instagram Story links (format: https://rstyle.me/+XXXXX)
  published_at: string;
  clicks?: number;
  revenue?: number;
  items_sold?: number;
  conversion_rate?: number;
}

export interface MatchedContent {
  instagram: InstagramPost;
  ltk: LTKPost | null;
  matchType: 'direct_url' | 'time_window' | 'keyword' | 'none';
  confidence: number;
  combinedMetrics: {
    impressions?: number;
    reach?: number;
    engagement?: number;
    clicks?: number;
    revenue?: number;
    itemsSold?: number;
    conversionRate?: number;
    roas?: number; // Return on Ad Spend (revenue per engagement)
  };
}

/**
 * Extract LTK links from Instagram caption or bio
 */
export function extractLTKLinks(text: string): string[] {
  if (!text) return [];
  
  const links: string[] = [];
  
  // Match ltk.it/xxxxx patterns
  const ltkItPattern = /ltk\.it\/([a-zA-Z0-9_-]+)/gi;
  const ltkItMatches = text.matchAll(ltkItPattern);
  for (const match of ltkItMatches) {
    links.push(match[1]); // Store just the slug
  }
  
  // Match shopltk.com patterns
  const shopLtkPattern = /shopltk\.com\/([a-zA-Z0-9_/-]+)/gi;
  const shopLtkMatches = text.matchAll(shopLtkPattern);
  for (const match of shopLtkMatches) {
    links.push(match[1]);
  }
  
  // Match liketoknow.it patterns (legacy)
  const ltkLegacyPattern = /liketoknow\.it\/([a-zA-Z0-9_/-]+)/gi;
  const ltkLegacyMatches = text.matchAll(ltkLegacyPattern);
  for (const match of ltkLegacyMatches) {
    links.push(match[1]);
  }
  
  return [...new Set(links)]; // Remove duplicates
}

/**
 * Extract ltk.app.link short codes from Instagram Story link stickers
 * 
 * Instagram Stories use link stickers that contain URLs like:
 * - https://ltk.app.link/XXXXX
 * - ltk.app.link/XXXXX
 * 
 * Returns array of short codes found in the text
 */
export function extractLTKAppLinkCodes(text: string): string[] {
  if (!text) return [];
  
  const codes: string[] = [];
  
  // Match ltk.app.link/XXXXX patterns (with or without protocol)
  const ltkAppLinkPattern = /ltk\.app\.link\/([a-zA-Z0-9_-]+)/gi;
  const matches = text.matchAll(ltkAppLinkPattern);
  for (const match of matches) {
    codes.push(match[1]); // Store just the short code
  }
  
  return [...new Set(codes)]; // Remove duplicates
}

/**
 * Extract short code from rs_url
 * 
 * rs_url format: https://rstyle.me/+XXXXX or rstyle.me/+XXXXX
 * Returns the short code (the part after the +)
 */
export function extractRSUrlShortCode(rsUrl: string): string | null {
  if (!rsUrl) return null;
  
  // Match rstyle.me/+XXXXX pattern
  const rsUrlPattern = /rstyle\.me\/\+([a-zA-Z0-9_-]+)/i;
  const match = rsUrl.match(rsUrlPattern);
  
  return match ? match[1] : null;
}

/**
 * Match Instagram Story link codes to LTK commissions using rs_url
 * 
 * This utility matches:
 * - Instagram Story link stickers containing ltk.app.link/XXXXX
 * - To LTK commissions with rs_url containing rstyle.me/+XXXXX
 * 
 * The short code in the Instagram URL should match the short code in the rs_url
 * 
 * @param instagramStoryLinks - Array of ltk.app.link short codes from Instagram Stories
 * @param ltkCommissions - Array of LTK commission objects with rs_url field
 * @returns Map of Instagram Story link codes to matched LTK commission data
 */
export function matchStoryLinksToCommissions(
  instagramStoryLinks: string[],
  ltkCommissions: Array<{ rs_url?: string; [key: string]: any }>
): Map<string, any> {
  const matches = new Map<string, any>();
  
  // Create a map of rs_url short codes to commission data
  const rsUrlMap = new Map<string, any>();
  for (const commission of ltkCommissions) {
    if (commission.rs_url) {
      const shortCode = extractRSUrlShortCode(commission.rs_url);
      if (shortCode) {
        rsUrlMap.set(shortCode, commission);
      }
    }
  }
  
  // Match Instagram Story link codes to rs_url short codes
  for (const storyCode of instagramStoryLinks) {
    if (rsUrlMap.has(storyCode)) {
      matches.set(storyCode, rsUrlMap.get(storyCode));
    }
  }
  
  return matches;
}
