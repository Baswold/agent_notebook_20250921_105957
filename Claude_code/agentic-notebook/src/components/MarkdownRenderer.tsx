'use client';

import { memo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { DisplaySettings } from '@/types';
import 'katex/dist/katex.min.css';

interface MarkdownRendererProps {
  content: string;
  displaySettings: DisplaySettings;
  className?: string;
}

const MarkdownRenderer = memo(function MarkdownRenderer({ 
  content, 
  displaySettings,
  className = '' 
}: MarkdownRendererProps) {
  if (!displaySettings.renderMarkdown) {
    return (
      <div 
        className={`whitespace-pre-wrap ${className}`}
        style={{
          fontSize: `${displaySettings.fontSize}px`,
          lineHeight: displaySettings.lineHeight,
          fontFamily: getFontFamily(displaySettings.fontFamily, displaySettings.customFontFamily),
        }}
      >
        {content}
      </div>
    );
  }

  return (
    <div
      className={`prose prose-gray dark:prose-invert max-w-none ${className}`}
      style={{
        fontSize: `${displaySettings.fontSize}px`,
        lineHeight: displaySettings.lineHeight,
        fontFamily: getFontFamily(displaySettings.fontFamily, displaySettings.customFontFamily),
      }}
    >
      <ReactMarkdown
        remarkPlugins={[
          remarkGfm,
          ...(displaySettings.mathRendering ? [remarkMath] : [])
        ]}
        rehypePlugins={[
          ...(displaySettings.mathRendering ? [rehypeKatex] : [])
        ]}
        components={{
          // Custom components for better styling
          h1: ({ children }) => (
            <h1 className="text-2xl font-bold mb-4 mt-6 text-gray-900 dark:text-white">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-xl font-semibold mb-3 mt-5 text-gray-900 dark:text-white">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-lg font-medium mb-2 mt-4 text-gray-900 dark:text-white">
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className="mb-3 text-gray-700 dark:text-gray-300">
              {children}
            </p>
          ),
          ul: ({ children }) => (
            <ul className="list-disc list-outside ml-6 mb-3 text-gray-700 dark:text-gray-300">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal list-outside ml-6 mb-3 text-gray-700 dark:text-gray-300">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="mb-1">
              {children}
            </li>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-blue-500 pl-4 py-2 my-4 bg-blue-50 dark:bg-blue-900/20 text-gray-700 dark:text-gray-300">
              {children}
            </blockquote>
          ),
          code: ({ inline, children, ...props }) => {
            if (inline) {
              return (
                <code 
                  className="bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded text-sm font-mono text-pink-600 dark:text-pink-400"
                  {...props}
                >
                  {children}
                </code>
              );
            }
            return (
              <code 
                className="block bg-gray-100 dark:bg-gray-800 p-3 rounded-md text-sm font-mono overflow-x-auto text-gray-800 dark:text-gray-200"
                {...props}
              >
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre className="bg-gray-100 dark:bg-gray-800 p-4 rounded-md overflow-x-auto mb-4">
              {children}
            </pre>
          ),
          a: ({ href, children }) => (
            <a 
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 underline"
            >
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto mb-4">
              <table className="min-w-full border border-gray-300 dark:border-gray-600">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-gray-50 dark:bg-gray-800">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="px-4 py-2 border border-gray-300 dark:border-gray-600 font-semibold text-left text-gray-900 dark:text-white">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300">
              {children}
            </td>
          ),
          hr: () => (
            <hr className="my-6 border-gray-300 dark:border-gray-600" />
          ),
          strong: ({ children }) => (
            <strong className="font-bold text-gray-900 dark:text-white">
              {children}
            </strong>
          ),
          em: ({ children }) => (
            <em className="italic text-gray-800 dark:text-gray-200">
              {children}
            </em>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});

function getFontFamily(family: string, customFamily?: string): string {
  switch (family) {
    case 'serif':
      return 'Georgia, serif';
    case 'mono':
      return 'ui-monospace, SFMono-Regular, "SF Mono", Monaco, Consolas, "Liberation Mono", "Courier New", monospace';
    case 'custom':
      return customFamily || 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    case 'system':
    default:
      return 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  }
}

export default MarkdownRenderer;