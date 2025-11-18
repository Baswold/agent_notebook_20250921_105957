/**
 * Advanced share utilities and helpers
 * Provides extended functionality for note sharing
 */

import {
  createShareLink,
  ShareOptions,
  ShareLink,
  getAllShares,
  deleteShareLink,
  getShareStats,
} from './share';

/**
 * Share permission levels
 */
export enum SharePermission {
  VIEW_ONLY = 'view',
  COMMENT = 'comment',
  EDIT = 'edit',
  FULL_ACCESS = 'full',
}

/**
 * Share analytics and tracking
 */
export interface ShareAnalytics {
  shareId: string;
  views: number;
  uniqueViewers: Set<string>;
  lastAccessed: Date;
  accessLog: Array<{
    timestamp: Date;
    viewer: string;
    action: 'view' | 'edit' | 'download';
  }>;
}

/**
 * Share analytics manager
 */
export class ShareAnalyticsManager {
  private static analytics: Map<string, ShareAnalytics> = new Map();

  static track(
    shareId: string,
    viewer: string,
    action: 'view' | 'edit' | 'download'
  ): void {
    let analytics = this.analytics.get(shareId);

    if (!analytics) {
      analytics = {
        shareId,
        views: 0,
        uniqueViewers: new Set(),
        lastAccessed: new Date(),
        accessLog: [],
      };
      this.analytics.set(shareId, analytics);
    }

    analytics.views++;
    analytics.uniqueViewers.add(viewer);
    analytics.lastAccessed = new Date();
    analytics.accessLog.push({
      timestamp: new Date(),
      viewer,
      action,
    });

    // Keep only last 100 access logs
    if (analytics.accessLog.length > 100) {
      analytics.accessLog.shift();
    }
  }

  static getAnalytics(shareId: string): ShareAnalytics | null {
    return this.analytics.get(shareId) || null;
  }

  static getAllAnalytics(): Map<string, ShareAnalytics> {
    return new Map(this.analytics);
  }

  static clear(shareId?: string): void {
    if (shareId) {
      this.analytics.delete(shareId);
    } else {
      this.analytics.clear();
    }
  }
}

/**
 * Advanced share creation with permissions
 */
export interface AdvancedShareOptions extends ShareOptions {
  permission?: SharePermission;
  maxViews?: number;
  allowDownload?: boolean;
  notifyOnAccess?: boolean;
  customDomain?: string;
}

export async function createAdvancedShare(
  options: AdvancedShareOptions
): Promise<ShareLink & { permission: SharePermission }> {
  const shareLink = await createShareLink(options);

  // Store additional metadata
  const metadata = {
    permission: options.permission || SharePermission.VIEW_ONLY,
    maxViews: options.maxViews,
    allowDownload: options.allowDownload !== false,
    notifyOnAccess: options.notifyOnAccess || false,
    currentViews: 0,
  };

  try {
    const stored = localStorage.getItem('share_metadata') || '{}';
    const allMetadata = JSON.parse(stored);
    allMetadata[shareLink.shortCode] = metadata;
    localStorage.setItem('share_metadata', JSON.stringify(allMetadata));
  } catch (error) {
    console.error('Failed to store share metadata:', error);
  }

  return {
    ...shareLink,
    permission: metadata.permission,
  };
}

/**
 * Bulk share operations
 */
export class BulkShareManager {
  static async shareMultiple(
    notes: Array<{ id: string; title: string; content: string }>,
    options: Partial<AdvancedShareOptions> = {}
  ): Promise<ShareLink[]> {
    const shareLinks: ShareLink[] = [];

    for (const note of notes) {
      try {
        const link = await createAdvancedShare({
          noteId: note.id,
          noteTitle: note.title,
          noteContent: note.content,
          ...options,
        });
        shareLinks.push(link);
      } catch (error) {
        console.error(`Failed to share note ${note.id}:`, error);
      }
    }

    return shareLinks;
  }

  static async revokeMultiple(shareCodes: string[]): Promise<{
    success: string[];
    failed: string[];
  }> {
    const success: string[] = [];
    const failed: string[] = [];

    for (const code of shareCodes) {
      try {
        const deleted = deleteShareLink(code);
        if (deleted) {
          success.push(code);
          ShareAnalyticsManager.clear(code);
        } else {
          failed.push(code);
        }
      } catch (error) {
        failed.push(code);
        console.error(`Failed to revoke share ${code}:`, error);
      }
    }

    return { success, failed };
  }
}

/**
 * Share expiration manager
 */
export class ShareExpirationManager {
  private static checkInterval: number | null = null;
  private static onExpireCallback?: (shortCode: string) => void;

  static startMonitoring(
    onExpire?: (shortCode: string) => void,
    checkIntervalMs: number = 60000 // Check every minute
  ): void {
    this.onExpireCallback = onExpire;

    if (this.checkInterval !== null) {
      this.stopMonitoring();
    }

    this.checkInterval = window.setInterval(() => {
      this.checkExpiredShares();
    }, checkIntervalMs);

    console.log('Share expiration monitoring started');
  }

  static stopMonitoring(): void {
    if (this.checkInterval !== null) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
      console.log('Share expiration monitoring stopped');
    }
  }

  private static checkExpiredShares(): void {
    const shares = getAllShares();
    const now = new Date();

    shares.forEach(share => {
      if (share.expiresAt && share.expiresAt < now) {
        console.log(`Share ${share.shortCode} expired, cleaning up`);
        deleteShareLink(share.shortCode);

        if (this.onExpireCallback) {
          this.onExpireCallback(share.shortCode);
        }
      }
    });
  }

  static getExpiringShares(withinHours: number = 24): Array<{
    shortCode: string;
    noteTitle: string;
    expiresAt: Date;
    hoursRemaining: number;
  }> {
    const shares = getAllShares();
    const now = new Date();
    const cutoff = new Date(now.getTime() + withinHours * 60 * 60 * 1000);

    return shares
      .filter(share => share.expiresAt && share.expiresAt <= cutoff && share.expiresAt > now)
      .map(share => ({
        shortCode: share.shortCode,
        noteTitle: share.noteTitle,
        expiresAt: share.expiresAt!,
        hoursRemaining: (share.expiresAt!.getTime() - now.getTime()) / (1000 * 60 * 60),
      }))
      .sort((a, b) => a.hoursRemaining - b.hoursRemaining);
  }
}

/**
 * Share templates for common use cases
 */
export const shareTemplates = {
  quickView: {
    name: 'Quick View',
    expiresIn: 24 * 60 * 60 * 1000, // 24 hours
    allowEditing: false,
    requirePassword: false,
    permission: SharePermission.VIEW_ONLY,
  },
  collaboration: {
    name: 'Collaboration',
    expiresIn: 7 * 24 * 60 * 60 * 1000, // 7 days
    allowEditing: true,
    requirePassword: false,
    permission: SharePermission.EDIT,
  },
  secure: {
    name: 'Secure Share',
    expiresIn: 24 * 60 * 60 * 1000, // 24 hours
    allowEditing: false,
    requirePassword: true,
    permission: SharePermission.VIEW_ONLY,
  },
  longTerm: {
    name: 'Long Term',
    expiresIn: 30 * 24 * 60 * 60 * 1000, // 30 days
    allowEditing: false,
    requirePassword: false,
    permission: SharePermission.VIEW_ONLY,
  },
};

export async function createShareFromTemplate(
  templateName: keyof typeof shareTemplates,
  noteOptions: Pick<ShareOptions, 'noteId' | 'noteTitle' | 'noteContent'>,
  password?: string
): Promise<ShareLink> {
  const template = shareTemplates[templateName];

  return createAdvancedShare({
    ...noteOptions,
    ...template,
    password: template.requirePassword ? password : undefined,
  });
}

/**
 * Share notification system
 */
export interface ShareNotification {
  type: 'created' | 'accessed' | 'edited' | 'expired' | 'revoked';
  shareCode: string;
  noteTitle: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

export class ShareNotificationManager {
  private static notifications: ShareNotification[] = [];
  private static subscribers: Array<(notification: ShareNotification) => void> = [];

  static notify(notification: ShareNotification): void {
    this.notifications.push(notification);

    // Keep only last 50 notifications
    if (this.notifications.length > 50) {
      this.notifications.shift();
    }

    // Notify subscribers
    this.subscribers.forEach(callback => {
      try {
        callback(notification);
      } catch (error) {
        console.error('Notification subscriber error:', error);
      }
    });
  }

  static subscribe(callback: (notification: ShareNotification) => void): () => void {
    this.subscribers.push(callback);

    // Return unsubscribe function
    return () => {
      const index = this.subscribers.indexOf(callback);
      if (index > -1) {
        this.subscribers.splice(index, 1);
      }
    };
  }

  static getNotifications(
    filter?: (notification: ShareNotification) => boolean
  ): ShareNotification[] {
    if (filter) {
      return this.notifications.filter(filter);
    }
    return [...this.notifications];
  }

  static clearNotifications(): void {
    this.notifications = [];
  }
}

/**
 * Share link shortener
 */
export function createVanityShareLink(
  shareLink: ShareLink,
  vanitySlug: string
): string {
  // Store mapping from vanity slug to actual share code
  try {
    const stored = localStorage.getItem('vanity_links') || '{}';
    const vanityLinks = JSON.parse(stored);

    if (vanityLinks[vanitySlug]) {
      throw new Error(`Vanity slug '${vanitySlug}' already exists`);
    }

    vanityLinks[vanitySlug] = shareLink.shortCode;
    localStorage.setItem('vanity_links', JSON.stringify(vanityLinks));

    const baseUrl = window.location.origin;
    return `${baseUrl}/s/${vanitySlug}`;
  } catch (error) {
    console.error('Failed to create vanity link:', error);
    return shareLink.url;
  }
}

/**
 * Share statistics dashboard data
 */
export interface ShareDashboardStats {
  totalShares: number;
  activeShares: number;
  expiredShares: number;
  totalViews: number;
  topShared: Array<{ noteTitle: string; views: number }>;
  recentActivity: ShareNotification[];
}

export function getShareDashboardStats(): ShareDashboardStats {
  const shares = getAllShares();
  const analytics = ShareAnalyticsManager.getAllAnalytics();

  const now = new Date();
  const activeShares = shares.filter(s => !s.expiresAt || s.expiresAt > now);
  const expiredShares = shares.filter(s => s.expiresAt && s.expiresAt <= now);

  let totalViews = 0;
  const viewsByTitle = new Map<string, number>();

  analytics.forEach(analytics => {
    totalViews += analytics.views;
    const share = shares.find(s => s.shortCode === analytics.shareId);
    if (share) {
      viewsByTitle.set(
        share.noteTitle,
        (viewsByTitle.get(share.noteTitle) || 0) + analytics.views
      );
    }
  });

  const topShared = Array.from(viewsByTitle.entries())
    .map(([noteTitle, views]) => ({ noteTitle, views }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 10);

  const recentActivity = ShareNotificationManager.getNotifications()
    .slice(-10)
    .reverse();

  return {
    totalShares: shares.length,
    activeShares: activeShares.length,
    expiredShares: expiredShares.length,
    totalViews,
    topShared,
    recentActivity,
  };
}

/**
 * Export shares to CSV for reporting
 */
export function exportSharesToCSV(): string {
  const shares = getAllShares();

  let csv = 'Short Code,Note Title,Created At,Expires At,URL,Status\n';

  const now = new Date();

  shares.forEach(share => {
    const status =
      share.expiresAt && share.expiresAt < now ? 'Expired' : 'Active';

    csv += [
      share.shortCode,
      `"${share.noteTitle}"`,
      share.createdAt.toISOString(),
      share.expiresAt?.toISOString() || 'Never',
      share.url,
      status,
    ].join(',') + '\n';
  });

  return csv;
}

/**
 * Download shares report as CSV file
 */
export function downloadSharesReport(): void {
  const csv = exportSharesToCSV();
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `shares-report-${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
