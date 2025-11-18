/**
 * Export utilities for notes
 * Supports exporting notes as Markdown and PDF formats
 * PDF generation uses browser's native print functionality
 */

export interface ExportOptions {
  format: 'markdown' | 'pdf';
  noteTitle: string;
  noteContent: string;
  timestamp?: Date;
  includeMetadata?: boolean;
}

/**
 * Export note as Markdown file
 * Creates a downloadable .md file with proper formatting
 */
export function exportAsMarkdown(options: ExportOptions): void {
  const { noteTitle, noteContent, timestamp, includeMetadata = true } = options;

  let markdownContent = '';

  // Add metadata header if requested
  if (includeMetadata) {
    markdownContent += `---\n`;
    markdownContent += `title: ${noteTitle}\n`;
    markdownContent += `exported: ${(timestamp || new Date()).toISOString()}\n`;
    markdownContent += `---\n\n`;
  }

  // Add title
  markdownContent += `# ${noteTitle}\n\n`;

  // Add content
  markdownContent += noteContent;

  // Create blob and download
  const blob = new Blob([markdownContent], { type: 'text/markdown;charset=utf-8' });
  downloadBlob(blob, `${sanitizeFilename(noteTitle)}.md`);
}

/**
 * Export note as PDF file using browser's print functionality
 * Creates a print-optimized HTML page and triggers the browser's print dialog
 */
export function exportAsPDF(options: ExportOptions): void {
  const { noteTitle, noteContent, timestamp, includeMetadata = true } = options;

  // Convert markdown-like content to HTML
  const htmlContent = convertMarkdownToHTML(noteContent);

  // Create a styled HTML document
  const printHTML = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <title>${noteTitle}</title>
        <style>
          @page {
            margin: 2cm;
            size: A4;
          }

          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            font-size: 11pt;
            line-height: 1.6;
            color: #000;
            max-width: 100%;
            margin: 0;
            padding: 0;
          }

          .header {
            border-bottom: 2px solid #333;
            padding-bottom: 1em;
            margin-bottom: 2em;
          }

          h1 {
            font-size: 24pt;
            margin: 0 0 0.5em 0;
            color: #000;
          }

          .metadata {
            font-size: 9pt;
            color: #666;
            margin: 0.5em 0;
          }

          h2 {
            font-size: 18pt;
            margin: 1.5em 0 0.5em 0;
            color: #333;
            border-bottom: 1px solid #ddd;
            padding-bottom: 0.3em;
          }

          h3 {
            font-size: 14pt;
            margin: 1.2em 0 0.5em 0;
            color: #444;
          }

          p {
            margin: 0.5em 0;
          }

          ul, ol {
            margin: 0.5em 0;
            padding-left: 2em;
          }

          li {
            margin: 0.3em 0;
          }

          code {
            background-color: #f5f5f5;
            padding: 2px 6px;
            border-radius: 3px;
            font-family: 'Courier New', Courier, monospace;
            font-size: 10pt;
          }

          pre {
            background-color: #f5f5f5;
            padding: 1em;
            border-radius: 5px;
            overflow-x: auto;
            font-family: 'Courier New', Courier, monospace;
            font-size: 10pt;
          }

          pre code {
            background-color: transparent;
            padding: 0;
          }

          blockquote {
            border-left: 4px solid #ddd;
            margin: 1em 0;
            padding-left: 1em;
            color: #666;
          }

          strong, b {
            font-weight: bold;
          }

          em, i {
            font-style: italic;
          }

          a {
            color: #0066cc;
            text-decoration: none;
          }

          .page-break {
            page-break-before: always;
          }

          @media print {
            body {
              background: white;
            }

            a {
              color: #000;
              text-decoration: underline;
            }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${escapeHTML(noteTitle)}</h1>
          ${includeMetadata ? `<div class="metadata">Exported: ${(timestamp || new Date()).toLocaleString()}</div>` : ''}
        </div>
        <div class="content">
          ${htmlContent}
        </div>
      </body>
    </html>
  `;

  // Open print dialog
  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.write(printHTML);
    printWindow.document.close();

    // Wait for content to load, then print
    printWindow.onload = () => {
      printWindow.focus();
      printWindow.print();

      // Close the window after printing (user can cancel)
      printWindow.onafterprint = () => {
        printWindow.close();
      };
    };
  } else {
    throw new Error('Failed to open print window. Please check popup blocker settings.');
  }
}

/**
 * Convert markdown-like content to HTML
 * Supports basic markdown syntax
 */
function convertMarkdownToHTML(content: string): string {
  let html = '';
  const lines = content.split('\n');
  let inCodeBlock = false;
  let codeBlockContent = '';
  let inList = false;
  let listType: 'ul' | 'ol' | null = null;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    // Handle code blocks
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        // End code block
        html += `<pre><code>${escapeHTML(codeBlockContent)}</code></pre>\n`;
        codeBlockContent = '';
        inCodeBlock = false;
      } else {
        // Start code block
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeBlockContent += line + '\n';
      continue;
    }

    // Close list if needed
    if (inList && !line.match(/^[\s]*[-*•]\s/) && !line.match(/^[\s]*\d+\.\s/)) {
      html += `</${listType}>\n`;
      inList = false;
      listType = null;
    }

    // Handle headings
    if (line.startsWith('### ')) {
      html += `<h3>${processInlineMarkdown(line.substring(4))}</h3>\n`;
    } else if (line.startsWith('## ')) {
      html += `<h2>${processInlineMarkdown(line.substring(3))}</h2>\n`;
    } else if (line.startsWith('# ')) {
      html += `<h1>${processInlineMarkdown(line.substring(2))}</h1>\n`;
    }
    // Handle bullet lists
    else if (line.match(/^[\s]*[-*•]\s/)) {
      const content = line.replace(/^[\s]*[-*•]\s/, '');
      if (!inList || listType !== 'ul') {
        if (inList) html += `</${listType}>\n`;
        html += '<ul>\n';
        inList = true;
        listType = 'ul';
      }
      html += `<li>${processInlineMarkdown(content)}</li>\n`;
    }
    // Handle numbered lists
    else if (line.match(/^[\s]*\d+\.\s/)) {
      const content = line.replace(/^[\s]*\d+\.\s/, '');
      if (!inList || listType !== 'ol') {
        if (inList) html += `</${listType}>\n`;
        html += '<ol>\n';
        inList = true;
        listType = 'ol';
      }
      html += `<li>${processInlineMarkdown(content)}</li>\n`;
    }
    // Handle blockquotes
    else if (line.startsWith('> ')) {
      html += `<blockquote>${processInlineMarkdown(line.substring(2))}</blockquote>\n`;
    }
    // Handle horizontal rules
    else if (line.match(/^[-*_]{3,}$/)) {
      html += '<hr>\n';
    }
    // Handle empty lines
    else if (line.trim() === '') {
      html += '<br>\n';
    }
    // Regular paragraphs
    else {
      html += `<p>${processInlineMarkdown(line)}</p>\n`;
    }
  }

  // Close any open lists
  if (inList && listType) {
    html += `</${listType}>\n`;
  }

  return html;
}

/**
 * Process inline markdown (bold, italic, code, links)
 */
function processInlineMarkdown(text: string): string {
  // Escape HTML first
  text = escapeHTML(text);

  // Bold (**text** or __text__)
  text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/__(.+?)__/g, '<strong>$1</strong>');

  // Italic (*text* or _text_)
  text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');
  text = text.replace(/_(.+?)_/g, '<em>$1</em>');

  // Inline code (`code`)
  text = text.replace(/`(.+?)`/g, '<code>$1</code>');

  // Links [text](url)
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

  return text;
}

/**
 * Escape HTML special characters
 */
function escapeHTML(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Sanitize filename for safe file downloads
 * Removes special characters and limits length
 */
function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[^a-z0-9\s-_]/gi, '') // Remove special chars
    .replace(/\s+/g, '-') // Replace spaces with dashes
    .substring(0, 100) // Limit length
    .toLowerCase();
}

/**
 * Download a blob as a file
 * Creates a temporary anchor element to trigger download
 */
function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Export note with automatic format detection
 * Main export function that delegates to specific exporters
 */
export function exportNote(options: ExportOptions): void {
  try {
    if (options.format === 'markdown') {
      exportAsMarkdown(options);
    } else if (options.format === 'pdf') {
      exportAsPDF(options);
    } else {
      throw new Error(`Unsupported export format: ${options.format}`);
    }
  } catch (error) {
    console.error('Export failed:', error);
    throw error;
  }
}

/**
 * Get file size estimate for export
 * Useful for showing user approximate file size before export
 */
export function getExportSizeEstimate(content: string, format: 'markdown' | 'pdf'): number {
  if (format === 'markdown') {
    // Markdown is roughly the same size as content
    return new Blob([content]).size;
  } else {
    // PDF is typically 2-3x the text size due to formatting
    return new Blob([content]).size * 2.5;
  }
}

/**
 * Batch export multiple notes
 * Creates a zip file with multiple exported notes
 */
export async function batchExport(
  notes: Array<{ title: string; content: string }>,
  format: 'markdown' | 'pdf'
): Promise<void> {
  // For simplicity, export each note individually
  // In a production app, you'd use JSZip to create a zip file
  for (const note of notes) {
    exportNote({
      format,
      noteTitle: note.title,
      noteContent: note.content,
      includeMetadata: true,
      timestamp: new Date(),
    });

    // Small delay between downloads to avoid browser blocking
    await new Promise(resolve => setTimeout(resolve, 100));
  }
}
