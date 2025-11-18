/**
 * Share utilities for notes
 * Supports generating shareable links, copying to clipboard, and social sharing
 */

export interface ShareOptions {
  noteId: string;
  noteTitle: string;
  noteContent: string;
  expiresIn?: number; // milliseconds
  allowEditing?: boolean;
  requirePassword?: boolean;
  password?: string;
}

export interface ShareLink {
  url: string;
  shortCode: string;
  expiresAt?: Date;
  createdAt: Date;
}

/**
 * Generate a unique share code
 * Creates a short, URL-safe code for sharing
 */
function generateShareCode(length: number = 8): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  const randomValues = new Uint8Array(length);
  crypto.getRandomValues(randomValues);

  for (let i = 0; i < length; i++) {
    result += chars[randomValues[i] % chars.length];
  }

  return result;
}

/**
 * Create a shareable link for a note
 * Generates a unique URL that can be shared with others
 */
export async function createShareLink(options: ShareOptions): Promise<ShareLink> {
  const { noteId, noteTitle, noteContent, expiresIn, allowEditing = false, requirePassword = false, password } = options;

  // Generate unique share code
  const shortCode = generateShareCode();

  // Calculate expiration
  const expiresAt = expiresIn ? new Date(Date.now() + expiresIn) : undefined;

  // In a real application, you would:
  // 1. Store the share data in a database
  // 2. Generate a proper backend URL
  // For now, we'll create a client-side share using localStorage and URL hash

  const shareData = {
    noteId,
    noteTitle,
    noteContent,
    shortCode,
    expiresAt: expiresAt?.toISOString(),
    allowEditing,
    requirePassword,
    passwordHash: password ? await hashPassword(password) : undefined,
    createdAt: new Date().toISOString(),
  };

  // Store in localStorage (in production, this would be a backend API call)
  const existingShares = getStoredShares();
  existingShares[shortCode] = shareData;
  localStorage.setItem('noteShares', JSON.stringify(existingShares));

  // Generate shareable URL
  const baseUrl = window.location.origin;
  const url = `${baseUrl}/share/${shortCode}`;

  return {
    url,
    shortCode,
    expiresAt,
    createdAt: new Date(),
  };
}

/**
 * Get stored shares from localStorage
 */
function getStoredShares(): Record<string, any> {
  try {
    const stored = localStorage.getItem('noteShares');
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

/**
 * Retrieve a shared note by code
 */
export async function getSharedNote(shortCode: string, password?: string): Promise<{
  noteId: string;
  noteTitle: string;
  noteContent: string;
  allowEditing: boolean;
} | null> {
  const shares = getStoredShares();
  const shareData = shares[shortCode];

  if (!shareData) {
    return null;
  }

  // Check expiration
  if (shareData.expiresAt && new Date(shareData.expiresAt) < new Date()) {
    // Clean up expired share
    delete shares[shortCode];
    localStorage.setItem('noteShares', JSON.stringify(shares));
    return null;
  }

  // Check password if required
  if (shareData.requirePassword) {
    if (!password) {
      throw new Error('Password required');
    }
    const isValid = await verifyPassword(password, shareData.passwordHash);
    if (!isValid) {
      throw new Error('Invalid password');
    }
  }

  return {
    noteId: shareData.noteId,
    noteTitle: shareData.noteTitle,
    noteContent: shareData.noteContent,
    allowEditing: shareData.allowEditing,
  };
}

/**
 * Copy share link to clipboard
 */
export async function copyShareLink(url: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(url);
      return true;
    } else {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = url;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      document.body.appendChild(textArea);
      textArea.select();
      const success = document.execCommand('copy');
      document.body.removeChild(textArea);
      return success;
    }
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
}

/**
 * Share via Web Share API (mobile)
 */
export async function shareViaWebAPI(options: {
  title: string;
  text?: string;
  url: string;
}): Promise<boolean> {
  if (!navigator.share) {
    return false;
  }

  try {
    await navigator.share({
      title: options.title,
      text: options.text,
      url: options.url,
    });
    return true;
  } catch (error) {
    // User cancelled or share failed
    console.error('Web Share failed:', error);
    return false;
  }
}

/**
 * Generate social media share links
 */
export function generateSocialShareLinks(options: {
  url: string;
  title: string;
  description?: string;
}): {
  twitter: string;
  facebook: string;
  linkedin: string;
  reddit: string;
  email: string;
} {
  const { url, title, description = '' } = options;
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);
  const encodedDescription = encodeURIComponent(description);

  return {
    twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    reddit: `https://reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`,
    email: `mailto:?subject=${encodedTitle}&body=${encodedDescription}%0A%0A${encodedUrl}`,
  };
}

/**
 * Delete a share link
 */
export function deleteShareLink(shortCode: string): boolean {
  try {
    const shares = getStoredShares();
    if (shares[shortCode]) {
      delete shares[shortCode];
      localStorage.setItem('noteShares', JSON.stringify(shares));
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Get all active shares for the current user
 */
export function getAllShares(): Array<{
  shortCode: string;
  noteTitle: string;
  url: string;
  createdAt: Date;
  expiresAt?: Date;
}> {
  const shares = getStoredShares();
  const baseUrl = window.location.origin;
  const now = new Date();

  return Object.entries(shares)
    .filter(([_, data]) => {
      // Filter out expired shares
      if (data.expiresAt && new Date(data.expiresAt) < now) {
        return false;
      }
      return true;
    })
    .map(([shortCode, data]) => ({
      shortCode,
      noteTitle: data.noteTitle,
      url: `${baseUrl}/share/${shortCode}`,
      createdAt: new Date(data.createdAt),
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
    }));
}

/**
 * Clean up expired shares
 */
export function cleanupExpiredShares(): number {
  const shares = getStoredShares();
  const now = new Date();
  let cleanedCount = 0;

  Object.entries(shares).forEach(([shortCode, data]) => {
    if (data.expiresAt && new Date(data.expiresAt) < now) {
      delete shares[shortCode];
      cleanedCount++;
    }
  });

  if (cleanedCount > 0) {
    localStorage.setItem('noteShares', JSON.stringify(shares));
  }

  return cleanedCount;
}

/**
 * Simple password hashing (in production, use backend with proper hashing)
 */
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Verify password against hash
 */
async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const computedHash = await hashPassword(password);
  return computedHash === hash;
}

/**
 * Generate QR code data URL for share link
 * Returns a data URL that can be used as an image src
 */
export function generateQRCode(url: string): string {
  // Simple QR code generation using a public API
  // In production, consider using a library like 'qrcode' for offline generation
  return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(url)}`;
}

/**
 * Format share link for display
 * Creates a shortened, user-friendly version
 */
export function formatShareLink(url: string, maxLength: number = 50): string {
  if (url.length <= maxLength) {
    return url;
  }

  const urlObj = new URL(url);
  const path = urlObj.pathname + urlObj.search;
  const shortened = `${urlObj.origin}${path.substring(0, maxLength - urlObj.origin.length - 3)}...`;
  return shortened;
}

/**
 * Check if share is still valid
 */
export function isShareValid(shortCode: string): boolean {
  const shares = getStoredShares();
  const shareData = shares[shortCode];

  if (!shareData) {
    return false;
  }

  // Check expiration
  if (shareData.expiresAt && new Date(shareData.expiresAt) < new Date()) {
    return false;
  }

  return true;
}

/**
 * Update share settings
 */
export function updateShareSettings(
  shortCode: string,
  settings: {
    expiresIn?: number;
    allowEditing?: boolean;
    requirePassword?: boolean;
  }
): boolean {
  try {
    const shares = getStoredShares();
    const shareData = shares[shortCode];

    if (!shareData) {
      return false;
    }

    // Update settings
    if (settings.expiresIn !== undefined) {
      shareData.expiresAt = new Date(Date.now() + settings.expiresIn).toISOString();
    }
    if (settings.allowEditing !== undefined) {
      shareData.allowEditing = settings.allowEditing;
    }
    if (settings.requirePassword !== undefined) {
      shareData.requirePassword = settings.requirePassword;
    }

    shares[shortCode] = shareData;
    localStorage.setItem('noteShares', JSON.stringify(shares));
    return true;
  } catch {
    return false;
  }
}

/**
 * Get share statistics
 */
export function getShareStats(shortCode: string): {
  createdAt: Date;
  expiresAt?: Date;
  isExpired: boolean;
  daysUntilExpiration?: number;
} | null {
  const shares = getStoredShares();
  const shareData = shares[shortCode];

  if (!shareData) {
    return null;
  }

  const createdAt = new Date(shareData.createdAt);
  const expiresAt = shareData.expiresAt ? new Date(shareData.expiresAt) : undefined;
  const isExpired = expiresAt ? expiresAt < new Date() : false;
  const daysUntilExpiration = expiresAt
    ? Math.max(0, Math.ceil((expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : undefined;

  return {
    createdAt,
    expiresAt,
    isExpired,
    daysUntilExpiration,
  };
}
