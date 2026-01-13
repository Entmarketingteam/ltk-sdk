/**
 * Type definitions for LTK API client
 */

export interface LTKAnalyticsParams {
  start_date?: string;
  end_date?: string;
  publisher_ids?: string;
  platform?: string;
  interval?: 'day' | 'week' | 'month';
  limit?: number;
  start?: string;
  end?: string;
  timezone?: string;
  sort_dir?: 'asc' | 'desc';
  dimension?: string;
  last_id?: string | number;
  currency?: string;
}
