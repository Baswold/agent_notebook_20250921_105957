/**
 * Additional export utilities and helpers
 * Provides extended functionality for note exports
 */

import { exportNote, ExportOptions } from './export';

/**
 * Export formats enum for type safety
 */
export enum ExportFormat {
  MARKDOWN = 'markdown',
  PDF = 'pdf',
  HTML = 'html',
  PLAIN_TEXT = 'txt',
}

/**
 * Export note with preview
 * Shows a preview modal before actual export
 */
export interface ExportPreview {
  content: string;
  estimatedSize: number;
  format: string;
  timestamp: Date;
}

export function generateExportPreview(
  noteTitle: string,
  noteContent: string,
  format: 'markdown' | 'pdf'
): ExportPreview {
  let previewContent = '';
  let estimatedSize = 0;

  if (format === 'markdown') {
    previewContent = `# ${noteTitle}\n\n${noteContent}`;
    estimatedSize = new Blob([previewContent]).size;
  } else {
    // Estimate PDF size (roughly 2.5x content size)
    estimatedSize = new Blob([noteContent]).size * 2.5;
    previewContent = noteContent.substring(0, 500) + '...';
  }

  return {
    content: previewContent,
    estimatedSize,
    format,
    timestamp: new Date(),
  };
}

/**
 * Format bytes to human-readable size
 */
export function formatBytes(bytes: number, decimals: number = 2): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/**
 * Schedule automatic exports
 * Useful for creating backups
 */
export class ExportScheduler {
  private intervalId: number | null = null;
  private exportCallback: () => void;

  constructor(callback: () => void) {
    this.exportCallback = callback;
  }

  /**
   * Schedule exports at regular intervals
   * @param intervalMs Interval in milliseconds
   */
  start(intervalMs: number): void {
    if (this.intervalId !== null) {
      this.stop();
    }

    this.intervalId = window.setInterval(this.exportCallback, intervalMs);
    console.log(`Export scheduler started (interval: ${intervalMs}ms)`);
  }

  /**
   * Stop scheduled exports
   */
  stop(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log('Export scheduler stopped');
    }
  }

  /**
   * Check if scheduler is running
   */
  isRunning(): boolean {
    return this.intervalId !== null;
  }
}

/**
 * Export with version control
 * Adds version numbers to exported files
 */
export function exportWithVersion(
  options: ExportOptions,
  version: string | number
): void {
  const versionedTitle = `${options.noteTitle}-v${version}`;

  exportNote({
    ...options,
    noteTitle: versionedTitle,
  });
}

/**
 * Compare two note versions for export diff
 */
export function generateDiffExport(
  oldNote: { title: string; content: string },
  newNote: { title: string; content: string }
): string {
  const diffContent = `# Diff: ${newNote.title}\n\n`;

  // Simple diff generation (in production, use a proper diff library)
  const oldLines = oldNote.content.split('\n');
  const newLines = newNote.content.split('\n');

  let diff = diffContent;
  diff += `## Changes\n\n`;
  diff += `**Old version**: ${oldNote.title}\n`;
  diff += `**New version**: ${newNote.title}\n\n`;
  diff += `**Line count**: ${oldLines.length} → ${newLines.length}\n`;
  diff += `**Character count**: ${oldNote.content.length} → ${newNote.content.length}\n\n`;

  return diff;
}

/**
 * Export with custom templates
 */
export interface ExportTemplate {
  name: string;
  header: string;
  footer: string;
  styles?: string;
}

export const exportTemplates: Record<string, ExportTemplate> = {
  professional: {
    name: 'Professional',
    header: '---\ntype: Professional Document\nauthor: {{author}}\ndate: {{date}}\n---\n\n',
    footer: '\n\n---\n*Document generated on {{date}}*',
  },
  technical: {
    name: 'Technical',
    header: '```metadata\nTitle: {{title}}\nVersion: 1.0\nDate: {{date}}\n```\n\n',
    footer: '\n\n## Changelog\n- {{date}}: Initial version',
  },
  minimal: {
    name: 'Minimal',
    header: '',
    footer: '',
  },
};

export function exportWithTemplate(
  options: ExportOptions,
  templateName: keyof typeof exportTemplates,
  variables: Record<string, string> = {}
): void {
  const template = exportTemplates[templateName];

  if (!template) {
    throw new Error(`Template '${templateName}' not found`);
  }

  // Replace variables in template
  const replacements = {
    title: options.noteTitle,
    date: new Date().toISOString().split('T')[0],
    author: 'Unknown',
    ...variables,
  };

  let header = template.header;
  let footer = template.footer;

  Object.entries(replacements).forEach(([key, value]) => {
    header = header.replace(new RegExp(`{{${key}}}`, 'g'), value);
    footer = footer.replace(new RegExp(`{{${key}}}`, 'g'), value);
  });

  const enhancedContent = header + options.noteContent + footer;

  exportNote({
    ...options,
    noteContent: enhancedContent,
  });
}

/**
 * Export analytics
 */
export class ExportAnalytics {
  private static exports: Array<{
    format: string;
    size: number;
    timestamp: Date;
    noteTitle: string;
  }> = [];

  static track(format: string, size: number, noteTitle: string): void {
    this.exports.push({
      format,
      size,
      timestamp: new Date(),
      noteTitle,
    });

    // Keep only last 100 exports
    if (this.exports.length > 100) {
      this.exports.shift();
    }
  }

  static getStats(): {
    totalExports: number;
    byFormat: Record<string, number>;
    averageSize: number;
    mostExported: string | null;
  } {
    const byFormat: Record<string, number> = {};
    let totalSize = 0;
    const titleCounts: Record<string, number> = {};

    this.exports.forEach(exp => {
      byFormat[exp.format] = (byFormat[exp.format] || 0) + 1;
      totalSize += exp.size;
      titleCounts[exp.noteTitle] = (titleCounts[exp.noteTitle] || 0) + 1;
    });

    const mostExported = Object.entries(titleCounts).reduce(
      (max, [title, count]) => (count > max[1] ? [title, count] : max),
      ['', 0]
    )[0] || null;

    return {
      totalExports: this.exports.length,
      byFormat,
      averageSize: this.exports.length > 0 ? totalSize / this.exports.length : 0,
      mostExported,
    };
  }

  static clear(): void {
    this.exports = [];
  }
}

/**
 * Validate export content
 * Checks for potential issues before export
 */
export interface ValidationResult {
  valid: boolean;
  warnings: string[];
  errors: string[];
}

export function validateExportContent(content: string): ValidationResult {
  const warnings: string[] = [];
  const errors: string[] = [];

  // Check for empty content
  if (!content || content.trim().length === 0) {
    errors.push('Content is empty');
  }

  // Check for very large content
  if (content.length > 1000000) {
    warnings.push('Content is very large (>1MB), export may be slow');
  }

  // Check for special characters that might cause issues
  if (content.includes('\u0000')) {
    errors.push('Content contains null characters');
  }

  // Check for potentially broken markdown
  const codeBlockCount = (content.match(/```/g) || []).length;
  if (codeBlockCount % 2 !== 0) {
    warnings.push('Unmatched code blocks (``` markers)');
  }

  return {
    valid: errors.length === 0,
    warnings,
    errors,
  };
}

/**
 * Export with compression (for large notes)
 */
export async function exportCompressed(
  options: ExportOptions
): Promise<void> {
  // In a real implementation, use a compression library
  // For now, this is a placeholder

  const validation = validateExportContent(options.noteContent);

  if (!validation.valid) {
    throw new Error(`Export validation failed: ${validation.errors.join(', ')}`);
  }

  if (validation.warnings.length > 0) {
    console.warn('Export warnings:', validation.warnings);
  }

  // Track analytics
  const size = new Blob([options.noteContent]).size;
  ExportAnalytics.track(options.format, size, options.noteTitle);

  // Perform export
  exportNote(options);
}

/**
 * Auto-save export drafts
 */
export class ExportDraftManager {
  private static readonly STORAGE_KEY = 'export_drafts';

  static saveDraft(
    noteId: string,
    options: ExportOptions
  ): void {
    const drafts = this.getAllDrafts();
    drafts[noteId] = {
      ...options,
      savedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(drafts));
    } catch (error) {
      console.error('Failed to save export draft:', error);
    }
  }

  static loadDraft(noteId: string): (ExportOptions & { savedAt: string }) | null {
    const drafts = this.getAllDrafts();
    return drafts[noteId] || null;
  }

  static deleteDraft(noteId: string): void {
    const drafts = this.getAllDrafts();
    delete drafts[noteId];

    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(drafts));
    } catch (error) {
      console.error('Failed to delete export draft:', error);
    }
  }

  static getAllDrafts(): Record<string, ExportOptions & { savedAt: string }> {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  }

  static clearAllDrafts(): void {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch (error) {
      console.error('Failed to clear export drafts:', error);
    }
  }
}
