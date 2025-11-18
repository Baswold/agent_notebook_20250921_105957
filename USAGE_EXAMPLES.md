# Usage Examples

This document contains practical, real-world examples of using the implemented features.

## Export Examples

### Example 1: Export Meeting Notes
```typescript
import { exportNote } from '@/lib/export';

// Export meeting notes as PDF for distribution
exportNote({
  format: 'pdf',
  noteTitle: 'Q4 Strategy Meeting - November 2024',
  noteContent: `
# Q4 Strategy Meeting

## Attendees
- John Doe (CEO)
- Jane Smith (CTO)
- Bob Johnson (CFO)

## Key Decisions
1. Launch new product line in January
2. Increase marketing budget by 20%
3. Hire 5 new engineers

## Action Items
- [ ] John: Finalize product specs by Dec 1
- [ ] Jane: Complete technical assessment
- [ ] Bob: Prepare budget proposal
  `,
  includeMetadata: true,
  timestamp: new Date(),
});
```

### Example 2: Batch Export Project Notes
```typescript
import { batchExport } from '@/lib/export';

const projectNotes = [
  {
    title: 'Architecture Design',
    content: '# System Architecture\n\n...',
  },
  {
    title: 'API Documentation',
    content: '# API Endpoints\n\n...',
  },
  {
    title: 'Deployment Guide',
    content: '# Deployment Steps\n\n...',
  },
];

// Export all project documentation as Markdown
await batchExport(projectNotes, 'markdown');
```

## Share Examples

### Example 3: Share Code Snippet with Team
```typescript
import { createShareLink, copyShareLink } from '@/lib/share';

// Share a code snippet with your team for 24 hours
const snippet = `
function calculateFibonacci(n) {
  if (n <= 1) return n;
  return calculateFibonacci(n - 1) + calculateFibonacci(n - 2);
}
`;

const shareLink = await createShareLink({
  noteId: 'snippet-001',
  noteTitle: 'Fibonacci Implementation',
  noteContent: snippet,
  expiresIn: 24 * 60 * 60 * 1000, // 24 hours
  allowEditing: true, // Team can suggest edits
});

await copyShareLink(shareLink.url);
console.log('Share link copied! Send it to your team.');
```

### Example 4: Share Confidential Document
```typescript
import { createShareLink } from '@/lib/share';

// Share sensitive document with password protection
const shareLink = await createShareLink({
  noteId: 'confidential-001',
  noteTitle: 'Q4 Financial Report (Confidential)',
  noteContent: '...',
  expiresIn: 7 * 24 * 60 * 60 * 1000, // 7 days
  allowEditing: false,
  requirePassword: true,
  password: 'SecureP@ss2024',
});

console.log(`Share URL: ${shareLink.url}`);
console.log('Password: SecureP@ss2024');
console.log(`Expires: ${shareLink.expiresAt}`);
```

### Example 5: Social Media Sharing
```typescript
import { createShareLink, generateSocialShareLinks } from '@/lib/share';

// Create a public blog post share
const shareLink = await createShareLink({
  noteId: 'blog-post-001',
  noteTitle: '10 Tips for Better Productivity',
  noteContent: 'Full blog post content...',
  expiresIn: 30 * 24 * 60 * 60 * 1000, // 30 days
  allowEditing: false,
});

// Generate social media links
const socialLinks = generateSocialShareLinks({
  url: shareLink.url,
  title: '10 Tips for Better Productivity',
  description: 'Check out my latest blog post on productivity!',
});

// Post to social media
window.open(socialLinks.twitter, '_blank');
window.open(socialLinks.linkedin, '_blank');
```

## Web Search Examples

### Example 6: Research Competitor Analysis
```typescript
import { searchWeb, searchAndSummarize } from '@/lib/ai';

// Search for competitor information
const results = await searchWeb('top project management tools 2024', {
  maxResults: 15,
  timeRange: 'year',
  safeSearch: true,
});

// Group by domain for analysis
const competitors = {};
results.forEach(result => {
  const domain = new URL(result.url).hostname;
  if (!competitors[domain]) competitors[domain] = [];
  competitors[domain].push(result);
});

console.log('Competitor mentions:', Object.keys(competitors));
```

### Example 7: Automated Research Report
```typescript
import { searchAndSummarize } from '@/lib/ai';

async function createResearchReport(topic) {
  const { results, summary } = await searchAndSummarize(
    topic,
    { maxResults: 10, timeRange: 'month' },
    aiProvider
  );

  let report = `# Research Report: ${topic}\n\n`;
  report += `## AI Summary\n${summary}\n\n`;
  report += `## Top Sources\n\n`;

  results.slice(0, 5).forEach((result, i) => {
    report += `### ${i + 1}. ${result.title}\n`;
    report += `**Source**: ${result.source}\n`;
    report += `**URL**: ${result.url}\n`;
    report += `**Summary**: ${result.snippet}\n\n`;
  });

  return report;
}

const report = await createResearchReport('AI coding assistants 2024');
console.log(report);
```

### Example 8: Real-time Search Suggestions
```typescript
import { getSearchSuggestions } from '@/lib/ai';

// Implement autocomplete search
async function handleSearchInput(query) {
  if (query.length < 2) return [];

  const suggestions = await getSearchSuggestions(query);
  return suggestions.slice(0, 5); // Show top 5 suggestions
}

// Usage in a search box
const suggestions = await handleSearchInput('artificial int');
// Returns: ['artificial intelligence', 'artificial intelligence applications', ...]
```

## Image Generation Examples

### Example 9: Generate Blog Post Illustrations
```typescript
import { generateImage, enhanceImagePrompt } from '@/lib/ai';

async function generateBlogIllustration(topic, aiProvider) {
  // Enhance the prompt for better results
  const enhancedPrompt = await enhanceImagePrompt(
    `illustration for blog post about ${topic}`,
    aiProvider
  );

  console.log('Enhanced prompt:', enhancedPrompt);

  // Generate image
  const images = await generateImage(enhancedPrompt, {
    size: '1792x1024', // Wide format for blog header
    quality: 'hd',
    style: 'vivid',
  });

  return images[0];
}

const illustration = await generateBlogIllustration('remote work productivity', aiProvider);
console.log('Image URL:', illustration.url);
```

### Example 10: Product Mockup Generator
```typescript
import { generateImageVariations, downloadGeneratedImage } from '@/lib/ai';

async function createProductMockups(productDescription) {
  // Generate multiple variations for A/B testing
  const mockups = await generateImageVariations(
    `modern ${productDescription}, professional product photography, white background`,
    4, // Generate 4 variations
    { size: '1024x1024', quality: 'hd' }
  );

  // Download all variations
  for (let i = 0; i < mockups.length; i++) {
    await downloadGeneratedImage(mockups[i], `mockup-variant-${i + 1}.png`);
  }

  return mockups;
}

const mockups = await createProductMockups('smart water bottle');
console.log(`Generated ${mockups.length} product mockups`);
```

### Example 11: AI Art Gallery
```typescript
import { generateImage, getImageGenerationProviders } from '@/lib/ai';

// Create an AI art gallery with different styles
const styles = [
  'oil painting',
  'watercolor',
  'digital art',
  'pencil sketch',
  '3D render',
];

const subject = 'serene Japanese garden';

const gallery = [];
for (const style of styles) {
  const prompt = `${subject}, ${style} style, professional quality, masterpiece`;

  try {
    const images = await generateImage(prompt, { size: '1024x1024' });
    gallery.push({
      style,
      image: images[0],
    });
    console.log(`Generated ${style} version`);
  } catch (error) {
    console.error(`Failed to generate ${style}:`, error);
  }
}

console.log(`Gallery complete: ${gallery.length} artworks`);
```

## Command Palette Examples

### Example 12: Quick Research Workflow
```typescript
// User workflow:
// 1. User presses Cmd+K to open command palette
// 2. Types "/research"
// 3. Presses Enter
// 4. AI automatically researches the topic in their note
// 5. Results are inserted into the document

// Implementation is handled by CommandPalette component
// No additional code needed - just use Cmd+K!
```

### Example 13: Export Pipeline
```typescript
// Automated export pipeline triggered from command palette
function setupExportPipeline(note) {
  return {
    exportToMarkdown: () => {
      // Open command palette (Cmd+K)
      // Type "export markdown"
      // Press Enter
      // File downloads automatically
    },
    exportToPDF: () => {
      // Open command palette (Cmd+K)
      // Type "export pdf"
      // Press Enter
      // Print dialog opens
    },
  };
}
```

## Advanced Integration Examples

### Example 14: AI-Powered Content Creation Pipeline
```typescript
import { searchAndSummarize, generateImage, exportNote } from '@/lib/ai';

async function createContentPipeline(topic, aiProvider) {
  console.log(`Starting content creation for: ${topic}`);

  // 1. Research the topic
  const { results, summary } = await searchAndSummarize(
    topic,
    { maxResults: 10 },
    aiProvider
  );

  // 2. Generate illustrations
  const image = await generateImage(
    `professional illustration for ${topic}`,
    { size: '1792x1024', quality: 'hd' }
  );

  // 3. Compile content
  let content = `# ${topic}\n\n`;
  content += `![Illustration](${image.url})\n\n`;
  content += `## Summary\n${summary}\n\n`;
  content += `## Sources\n\n`;

  results.slice(0, 5).forEach((result, i) => {
    content += `${i + 1}. [${result.title}](${result.url})\n`;
  });

  // 4. Export as PDF
  exportNote({
    format: 'pdf',
    noteTitle: topic,
    noteContent: content,
    includeMetadata: true,
    timestamp: new Date(),
  });

  console.log('Content creation complete!');
  return content;
}

await createContentPipeline('Future of AI in Healthcare', aiProvider);
```

### Example 15: Collaborative Note Sharing with Notifications
```typescript
import { createShareLink, copyShareLink, generateQRCode } from '@/lib/share';

async function shareWithTeam(note, teamMembers) {
  // Create shareable link
  const shareLink = await createShareLink({
    noteId: note.id,
    noteTitle: note.title,
    noteContent: note.content,
    expiresIn: 14 * 24 * 60 * 60 * 1000, // 2 weeks
    allowEditing: true,
  });

  // Generate QR code for mobile access
  const qrCode = generateQRCode(shareLink.url);

  // Prepare notification content
  const message = `
New shared document: ${note.title}

Access link: ${shareLink.url}
QR Code: ${qrCode}

Expires: ${shareLink.expiresAt?.toLocaleDateString()}

You can edit this document until expiration.
  `;

  // Send to team (pseudo-code for email/Slack notification)
  for (const member of teamMembers) {
    await sendNotification(member.email, message);
  }

  console.log(`Shared with ${teamMembers.length} team members`);
  return shareLink;
}

const teamMembers = [
  { email: 'alice@company.com' },
  { email: 'bob@company.com' },
  { email: 'charlie@company.com' },
];

await shareWithTeam(myNote, teamMembers);
```

## Error Handling Examples

### Example 16: Robust Web Search with Fallbacks
```typescript
import { searchWeb } from '@/lib/ai';

async function robustSearch(query, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const results = await searchWeb(query, {
        maxResults: 10,
        provider: i === 0 ? 'brave' : i === 1 ? 'serper' : 'duckduckgo',
      });

      if (results.length > 0) {
        console.log(`Search successful using attempt ${i + 1}`);
        return results;
      }
    } catch (error) {
      console.warn(`Search attempt ${i + 1} failed:`, error.message);

      if (i === retries - 1) {
        console.error('All search attempts failed');
        return [];
      }

      // Wait before retry
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }

  return [];
}

const results = await robustSearch('climate change solutions');
```

### Example 17: Image Generation with Quality Fallback
```typescript
import { generateImage } from '@/lib/ai';

async function generateImageWithFallback(prompt) {
  const qualities = [
    { provider: 'openai', options: { quality: 'hd', size: '1024x1024' } },
    { provider: 'stability', options: { size: '1024x1024' } },
    { provider: 'pollinations', options: { size: '1024x1024' } },
  ];

  for (const config of qualities) {
    try {
      console.log(`Trying ${config.provider}...`);

      const images = await generateImage(prompt, {
        ...config.options,
        provider: config.provider,
      });

      if (images.length > 0) {
        console.log(`Success with ${config.provider}`);
        return images[0];
      }
    } catch (error) {
      console.warn(`${config.provider} failed:`, error.message);
    }
  }

  throw new Error('All image generation providers failed');
}

const image = await generateImageWithFallback('sunset over mountains');
```

---

## Tips and Tricks

### Performance Optimization
- Cache web search results to avoid repeated API calls
- Pre-generate common image variations
- Use localStorage for frequently accessed shares
- Implement request throttling for rate-limited APIs

### UX Best Practices
- Show loading indicators during long operations
- Provide progress feedback for batch operations
- Display estimated file sizes before export
- Offer preview before sharing

### Security Considerations
- Always validate user input before processing
- Sanitize HTML in exports to prevent XSS
- Use HTTPS for all API communications
- Implement rate limiting on share creation
- Clean up expired shares regularly

---

## Next Steps

After mastering these examples:
1. Combine features for powerful workflows
2. Create custom integrations
3. Extend with additional providers
4. Build automation scripts
5. Contribute improvements back to the project

Happy coding! 🚀
