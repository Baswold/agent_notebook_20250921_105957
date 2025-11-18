# Implementation Guide

This document provides a comprehensive overview of all the features implemented in this codebase.

## Table of Contents

1. [Export Functionality](#export-functionality)
2. [Share Functionality](#share-functionality)
3. [Web Search API Integration](#web-search-api-integration)
4. [Image Generation API](#image-generation-api)
5. [Command Palette](#command-palette)

---

## Export Functionality

### Overview
The export functionality allows users to export their notes in multiple formats: Markdown and PDF.

### Location
- **Replit Project**: `Replit/client/src/lib/export.ts`
- **Command Palette Integration**: `Replit/client/src/components/command-palette.tsx`

### Features

#### Markdown Export
- **Format**: `.md` file
- **Includes**:
  - Frontmatter metadata (title, export date)
  - Note title as H1 heading
  - Full note content
- **Use Case**: Best for importing into other markdown editors, version control, or documentation

#### PDF Export
- **Implementation**: Browser-native print functionality
- **Features**:
  - Professional styling with proper typography
  - Markdown syntax support (headings, lists, code blocks, blockquotes)
  - Print-optimized layout with A4 page size
  - Automatic pagination
  - Metadata header with export timestamp
- **Use Case**: Best for sharing, archiving, or professional documentation

### Usage Example

```typescript
import { exportNote } from '@/lib/export';

// Export as Markdown
exportNote({
  format: 'markdown',
  noteTitle: 'My Note',
  noteContent: '# Hello\n\nThis is my note content.',
  includeMetadata: true,
  timestamp: new Date(),
});

// Export as PDF
exportNote({
  format: 'pdf',
  noteTitle: 'My Note',
  noteContent: '# Hello\n\nThis is my note content.',
  includeMetadata: true,
  timestamp: new Date(),
});
```

### Additional Functions

#### Batch Export
```typescript
import { batchExport } from '@/lib/export';

await batchExport([
  { title: 'Note 1', content: 'Content 1' },
  { title: 'Note 2', content: 'Content 2' },
], 'markdown');
```

#### Size Estimation
```typescript
import { getExportSizeEstimate } from '@/lib/export';

const sizeInBytes = getExportSizeEstimate(noteContent, 'pdf');
console.log(`Estimated file size: ${sizeInBytes} bytes`);
```

---

## Share Functionality

### Overview
The share functionality allows users to create shareable links for their notes with customizable permissions and expiration.

### Location
- **Replit Project**: `Replit/client/src/lib/share.ts`
- **Command Palette Integration**: `Replit/client/src/components/command-palette.tsx`

### Features

- **Unique Short Codes**: Each share generates a cryptographically secure short code
- **Expiration**: Set custom expiration times for shares
- **Password Protection**: Optional password protection for sensitive notes
- **Edit Permissions**: Control whether recipients can edit the note
- **Automatic Cleanup**: Expired shares are automatically removed

### Usage Example

#### Create a Share Link
```typescript
import { createShareLink, copyShareLink } from '@/lib/share';

const shareLink = await createShareLink({
  noteId: 'note-123',
  noteTitle: 'My Shared Note',
  noteContent: 'This is the content',
  expiresIn: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
  allowEditing: false,
  requirePassword: true,
  password: 'secret123',
});

console.log(shareLink.url); // https://example.com/share/abcd1234

// Copy to clipboard
const copied = await copyShareLink(shareLink.url);
```

#### Retrieve a Shared Note
```typescript
import { getSharedNote } from '@/lib/share';

const note = await getSharedNote('abcd1234', 'secret123');
if (note) {
  console.log(note.noteTitle);
  console.log(note.noteContent);
  console.log(note.allowEditing);
}
```

#### Social Media Sharing
```typescript
import { generateSocialShareLinks } from '@/lib/share';

const links = generateSocialShareLinks({
  url: 'https://example.com/share/abcd1234',
  title: 'Check out my note!',
  description: 'An interesting note I wanted to share.',
});

console.log(links.twitter);
console.log(links.facebook);
console.log(links.linkedin);
```

#### QR Code Generation
```typescript
import { generateQRCode } from '@/lib/share';

const qrCodeUrl = generateQRCode('https://example.com/share/abcd1234');
// Use qrCodeUrl as image src
```

### Management Functions

```typescript
import {
  getAllShares,
  deleteShareLink,
  updateShareSettings,
  cleanupExpiredShares,
  getShareStats,
} from '@/lib/share';

// Get all active shares
const shares = getAllShares();

// Delete a share
deleteShareLink('abcd1234');

// Update share settings
updateShareSettings('abcd1234', {
  expiresIn: 14 * 24 * 60 * 60 * 1000, // Extend to 14 days
  allowEditing: true,
});

// Clean up expired shares
const cleanedCount = cleanupExpiredShares();

// Get statistics
const stats = getShareStats('abcd1234');
console.log(stats.daysUntilExpiration);
```

---

## Web Search API Integration

### Overview
Comprehensive web search integration supporting multiple providers with automatic fallback.

### Location
- **Combined Project**: `combined/src/lib/ai.ts`

### Supported Providers

1. **DuckDuckGo** (Free, no API key required)
2. **Brave Search** (Requires API key: `VITE_BRAVE_SEARCH_API_KEY`)
3. **Serper.dev** (Requires API key: `VITE_SERPER_API_KEY`)

### Features

- **Automatic Provider Selection**: Chooses the best available provider based on API keys
- **Fallback Mechanism**: Automatically falls back to alternative providers if one fails
- **Search Suggestions**: Autocomplete suggestions for search queries
- **AI-Enhanced Summarization**: Optional AI-powered summaries of search results
- **Configurable Options**: Control result count, language, time range, and safe search

### Usage Example

#### Basic Search
```typescript
import { searchWeb } from '@/lib/ai';

const results = await searchWeb('artificial intelligence trends', {
  maxResults: 10,
  timeRange: 'week',
  language: 'en',
  safeSearch: true,
});

results.forEach(result => {
  console.log(result.title);
  console.log(result.url);
  console.log(result.snippet);
  console.log(result.source);
});
```

#### Search with AI Summarization
```typescript
import { searchAndSummarize } from '@/lib/ai';

const { results, summary } = await searchAndSummarize(
  'quantum computing applications',
  { maxResults: 10 },
  aiProvider // Optional AI provider instance
);

console.log(summary); // AI-generated summary of top results
```

#### Search Suggestions
```typescript
import { getSearchSuggestions } from '@/lib/ai';

const suggestions = await getSearchSuggestions('machine learn');
// Returns: ['machine learning', 'machine learning algorithms', ...]
```

### Configuration

Set environment variables to enable specific providers:

```bash
# .env file
VITE_BRAVE_SEARCH_API_KEY=your_brave_api_key
VITE_SERPER_API_KEY=your_serper_api_key
```

### Provider-Specific Search
```typescript
// Force a specific provider
const results = await searchWeb('query', { provider: 'brave' });
const results2 = await searchWeb('query', { provider: 'duckduckgo' });
const results3 = await searchWeb('query', { provider: 'serper' });
```

---

## Image Generation API

### Overview
Multi-provider image generation system supporting OpenAI DALL-E, Stability AI, and Pollinations AI.

### Location
- **Combined Project**: `combined/src/lib/ai.ts`

### Supported Providers

1. **OpenAI DALL-E 3** (Requires: `VITE_OPENAI_API_KEY`)
   - High quality
   - Excellent prompt interpretation
   - Sizes: 1024x1024, 1792x1024, 1024x1792

2. **Stability AI** (Requires: `VITE_STABILITY_API_KEY`)
   - Professional quality
   - Multiple aspect ratios
   - Fast generation

3. **Pollinations AI** (Free, no API key required)
   - Free and unlimited
   - Good quality
   - No authentication needed

### Features

- **Automatic Provider Selection**: Uses best available provider based on API keys
- **Fallback System**: Falls back to free provider if paid ones fail
- **Multiple Sizes**: Support for various image dimensions
- **Variations**: Generate multiple variations of the same prompt
- **Prompt Enhancement**: AI-powered prompt improvement
- **Download Support**: Direct download of generated images

### Usage Example

#### Basic Image Generation
```typescript
import { generateImage } from '@/lib/ai';

const images = await generateImage('a serene mountain landscape at sunset', {
  size: '1024x1024',
  quality: 'hd',
  style: 'vivid',
  n: 1,
});

const image = images[0];
console.log(image.url);
console.log(image.provider);
console.log(image.revisedPrompt); // DALL-E may revise prompts
```

#### Generate Multiple Variations
```typescript
import { generateImageVariations } from '@/lib/ai';

const variations = await generateImageVariations(
  'futuristic city skyline',
  3, // Generate 3 variations
  { size: '1024x1024' }
);

variations.forEach((image, index) => {
  console.log(`Variation ${index + 1}: ${image.url}`);
});
```

#### Enhance Prompts with AI
```typescript
import { enhanceImagePrompt } from '@/lib/ai';

const enhancedPrompt = await enhanceImagePrompt(
  'cat',
  aiProvider // Optional AI provider
);

// Result: "cat, highly detailed, professional photography,
// perfect lighting, 8k resolution, trending on artstation"

const images = await generateImage(enhancedPrompt);
```

#### Download Generated Images
```typescript
import { downloadGeneratedImage } from '@/lib/ai';

await downloadGeneratedImage(image, 'my-generated-image.png');
```

#### Check Available Providers
```typescript
import { getImageGenerationProviders } from '@/lib/ai';

const providers = getImageGenerationProviders();
providers.forEach(p => {
  console.log(`${p.provider}: ${p.available ? 'Available' : 'Not available'}`);
  console.log(`Requires API key: ${p.requiresApiKey}`);
});
```

### Configuration

Set environment variables to enable specific providers:

```bash
# .env file
VITE_OPENAI_API_KEY=sk-...
VITE_STABILITY_API_KEY=sk-...
# No key needed for Pollinations AI
```

---

## Command Palette

### Overview
A powerful, keyboard-driven command palette for quick access to all application features.

### Location
- **Agentic Notebook**: `Claude_code/agentic-notebook/src/components/CommandPalette.tsx`
- **Integration**: `Claude_code/agentic-notebook/src/app/page.tsx`

### Features

- **Keyboard Shortcuts**: Quick access with `Cmd+K` or `Ctrl+K`
- **Fuzzy Search**: Find commands by name, description, or keywords
- **Categories**: Organized by AI commands, note actions, and export options
- **Visual Feedback**: Highlighted selection with smooth animations
- **Accessibility**: Full keyboard navigation support

### Available Commands

#### AI Commands
- `/research` - Research topics automatically (Alt+R)
- `/plan` - Create structured plans (Alt+P)
- `/clarify` - Get clarification on concepts (Alt+C)
- `/expand` - Expand on topics (Alt+E)
- `/business` - Business analysis
- `/creative` - Creative development
- `/analyze` - Deep analysis
- `/cleanup` - Refine content

#### Note Actions
- `New Note` - Create a new note (Ctrl+N)

#### Export Options
- `Export as Markdown` - Download as .md
- `Export as PDF` - Download as PDF

### Usage

The command palette opens with `Cmd+K` (Mac) or `Ctrl+K` (Windows/Linux).

**Navigation:**
- `↑` / `↓` - Navigate commands
- `Enter` - Execute selected command
- `Esc` - Close palette
- Type to search and filter commands

### Customization

Add new commands by extending the `allCommands` array:

```typescript
{
  id: 'custom-command',
  label: 'Custom Command',
  description: 'Description of what it does',
  category: 'ai',
  icon: '🚀',
  keywords: ['custom', 'special'],
  action: () => {
    // Your custom action
  },
  shortcut: 'Alt+X',
}
```

---

## Best Practices

### Export
- Always include metadata for better organization
- Use Markdown for version control and collaboration
- Use PDF for final distribution and archiving

### Share
- Set appropriate expiration times (default: 7 days)
- Use password protection for sensitive content
- Regularly clean up expired shares
- Disable editing for public shares

### Web Search
- Use specific, descriptive queries
- Apply time filters for current information
- Enable AI summarization for research tasks
- Respect rate limits of paid APIs

### Image Generation
- Be descriptive in prompts
- Use prompt enhancement for better results
- Consider using multiple variations
- Download and save important generations (URLs may expire)

### Command Palette
- Learn keyboard shortcuts for frequent actions
- Use search to quickly find commands
- Customize with your most-used workflows

---

## API Reference

For detailed API documentation, see individual source files:
- Export API: `Replit/client/src/lib/export.ts`
- Share API: `Replit/client/src/lib/share.ts`
- Web Search & Image API: `combined/src/lib/ai.ts`
- Command Palette: `Claude_code/agentic-notebook/src/components/CommandPalette.tsx`

---

## Troubleshooting

### Export Issues
- **PDF not opening**: Ensure popup blockers are disabled
- **Missing content**: Verify note content before export

### Share Issues
- **Links not working**: Check expiration date and cleanup
- **Password errors**: Ensure password is provided correctly

### Web Search Issues
- **No results**: Check API keys are configured correctly
- **Rate limiting**: Implement request throttling for paid APIs

### Image Generation Issues
- **API errors**: Verify API keys and account status
- **Generation failures**: Try fallback to Pollinations AI
- **Slow generation**: Use standard quality instead of HD

---

## Contributing

To extend these features:
1. Follow existing code patterns
2. Add comprehensive error handling
3. Include TypeScript types
4. Update documentation
5. Add usage examples
6. Test with edge cases

---

## License

See the LICENSE file in the root directory for license information.
