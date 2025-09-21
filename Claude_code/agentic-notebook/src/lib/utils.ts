import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Note, LifelineEntry, ContentSegment } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  return Math.random().toString(36).substr(2, 9);
}

export function createNote(title?: string, content?: string): Note {
  const now = new Date();
  return {
    id: generateId(),
    // Store empty title so UI can show a placeholder instead of literal text
    title: (title ?? '').trim(),
    content: content || '',
    segments: content ? [createContentSegment('user', content, 0, content.length)] : [],
    createdAt: now,
    updatedAt: now,
    lifeline: [],
  };
}

export function createContentSegment(type: 'user' | 'ai', text: string, startIndex: number, endIndex: number): ContentSegment {
  return {
    id: generateId(),
    type,
    text,
    startIndex,
    endIndex,
  };
}

export function createLifelineEntry(
  type: LifelineEntry['type'],
  content: string,
  isAuto = false,
  citations?: string[]
): LifelineEntry {
  return {
    id: generateId(),
    type,
    content,
    timestamp: new Date(),
    isAuto,
    citations,
  };
}

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

// Remove meta prefaces like "Here's an improved version:" and surrounding quotes
export function cleanAIText(text: string): string {
  if (!text) return '';
  let out = String(text).trim();

  // Remove a common first-line preface
  out = out.replace(/^(?:\*\*[^\n]*\*\*\s*)?(?:here'?s\s+(?:an?|the)\s+)?(?:(?:expanded|improved|revised|updated|refined)(?:\s*&\s*improved)?\s+version)\s*:\s*/i, '');

  // Remove other generic prefaces like "expanded version:" or "refined version:"
  out = out.replace(/^(?:expanded|refined|revised|improved)\s+version\s*:\s*/i, '');

  // Strip surrounding quotes if the entire content is wrapped
  if ((out.startsWith('"') && out.endsWith('"')) || (out.startsWith("'") && out.endsWith("'"))) {
    out = out.slice(1, -1).trim();
  }
  // Strip smart quotes
  if ((out.startsWith('“') && out.endsWith('”')) || (out.startsWith('‘') && out.endsWith('’'))) {
    out = out.slice(1, -1).trim();
  }

  // Remove leading markdown headings like **Refined & Improved Version:**
  out = out.replace(/^\*\*[^\n]*\*\*\s*:?\s*/i, '');

  // Normalize whitespace
  out = out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n');
  return out.trim();
}

export function detectQuestions(text: string): string[] {
  const questionRegex = /[^.!?]*\?/g;
  return text.match(questionRegex) || [];
}

export function extractQuestionsWithContext(text: string): { question: string, context: string, startIndex: number, endIndex: number }[] {
  const questions: { question: string, context: string, startIndex: number, endIndex: number }[] = [];
  const lines = text.split('\n');
  let currentIndex = 0;
  
  lines.forEach((line, lineIndex) => {
    const questionMatches = line.match(/[^.!?]*\?/g);
    if (questionMatches) {
      questionMatches.forEach(question => {
        const questionStart = currentIndex + line.indexOf(question);
        const questionEnd = questionStart + question.length;
        const context = [
          lines[lineIndex - 1],
          line,
          lines[lineIndex + 1]
        ].filter(Boolean).join('\n');
        
        questions.push({
          question: question.trim(),
          context,
          startIndex: questionStart,
          endIndex: questionEnd
        });
      });
    }
    currentIndex += line.length + 1; // +1 for newline
  });
  
  return questions;
}

export function detectPlanningKeywords(text: string): boolean {
  const planningWords = [
    'plan', 'strategy', 'steps', 'approach', 'method', 'process',
    'how to', 'roadmap', 'timeline', 'schedule', 'organize'
  ];
  const lowerText = text.toLowerCase();
  return planningWords.some(word => lowerText.includes(word));
}

export function extractVagueAreas(text: string): string[] {
  const vaguePatterns = [
    /\b(somehow|maybe|perhaps|possibly|probably|might|could|should)\b/gi,
    /\b(thing|stuff|something|anything|everything)\b/gi,
    /\b(etc\.?|and so on|and more)\b/gi,
  ];
  
  const matches: string[] = [];
  vaguePatterns.forEach(pattern => {
    const found = text.match(pattern);
    if (found) matches.push(...found);
  });
  
  return [...new Set(matches)];
}

// --- Context detection helpers for higher-quality responses ---
export function detectContentTopic(content: string): {
  topic: string;
  isQuestion: boolean;
  isCreative: boolean;
  isBusiness: boolean;
  isTechnical: boolean;
  context: string;
} {
  const lower = (content || '').toLowerCase();
  const isQuestion = /\?|\bcould we\b|\bshould we\b|\bhow do\b|\bwhat if\b/i.test(lower);
  const isCreative = /(game|story|creative|design|art|music|audio)/i.test(lower);
  const isBusiness = /(startup|business|market|revenue|monetize|pricing|customers?)/i.test(lower);
  const isTechnical = /(code|api|technical|development|stack|database|architecture)/i.test(lower);

  let topic = 'general discussion';
  if (/game/i.test(lower)) topic = 'game development';
  else if (/startup|business/i.test(lower)) topic = 'startup/business';
  else if (/travel|trip|hotel|flight/i.test(lower)) topic = 'travel planning';
  else if (/food|recipe|restaurant/i.test(lower)) topic = 'food/cooking';
  else if (/music|audio|sound/i.test(lower)) topic = 'music/audio';

  return {
    topic,
    isQuestion,
    isCreative,
    isBusiness,
    isTechnical,
    context: `User is ${isQuestion ? 'asking about' : 'discussing'} ${topic}`,
  };
}

export function isAnalyticalContent(content: string): boolean {
  const analyticalIndicators = [
    'analyze','analysis','breakdown','pros and cons','compare','evaluate','assessment','data','statistics','research shows','study indicates'
  ];
  const lower = (content || '').toLowerCase();
  return analyticalIndicators.some(ind => lower.includes(ind));
}

export function simpleContextualAnalysis(content: string): { needsImprovement: boolean; improvements: string[] } {
  const topicInfo = detectContentTopic(content);
  const improvements: string[] = [];
  if (topicInfo.isQuestion && topicInfo.topic === 'game development') {
    improvements.push('explore game concept ideas');
    improvements.push('consider technical implementation approaches');
    improvements.push('discuss monetization strategies');
  } else if (topicInfo.isQuestion && topicInfo.isBusiness) {
    improvements.push('analyze market opportunity');
    improvements.push('identify potential challenges');
    improvements.push('suggest implementation steps');
  } else if (topicInfo.isCreative) {
    improvements.push('brainstorm creative possibilities');
    improvements.push('add inspiring examples');
  } else if (topicInfo.topic === 'travel planning') {
    improvements.push('add practical travel tips');
    improvements.push('suggest costs and logistics');
  } else {
    improvements.push('expand on key ideas');
  }
  return { needsImprovement: improvements.length > 0 && content.length > 30, improvements };
}

// --- Clickable Links System ---

export function insertClickableLink(text: string, url: string, linkText?: string): string {
  const displayText = linkText || url;
  return `[${displayText}](${url})`;
}

export function detectAndLinkify(content: string, suggestions: Array<{url: string, text: string, relevance: string}>): string {
  let updatedContent = content;
  
  for (const suggestion of suggestions) {
    // Insert link suggestion as markdown
    const linkMarkdown = `\n\n**Related:** [${suggestion.text}](${suggestion.url}) - ${suggestion.relevance}`;
    updatedContent += linkMarkdown;
  }
  
  return updatedContent;
}

export function generateLinkSuggestions(content: string): Array<{url: string, text: string, relevance: string}> {
  // Simple pattern-based link suggestions (can be enhanced with AI later)
  const suggestions = [];
  const lowerContent = content.toLowerCase();
  
  if (lowerContent.includes('game') || lowerContent.includes('development')) {
    suggestions.push({
      url: 'https://gamedev.net',
      text: 'GameDev.net Community',
      relevance: 'Game development resources and community'
    });
    suggestions.push({
      url: 'https://unity.com/learn',
      text: 'Unity Learning Resources',
      relevance: 'Comprehensive game development tutorials'
    });
  }
  
  if (lowerContent.includes('business') || lowerContent.includes('startup')) {
    suggestions.push({
      url: 'https://ycombinator.com/library',
      text: 'Y Combinator Startup Library', 
      relevance: 'Essential startup resources and advice'
    });
    suggestions.push({
      url: 'https://www.sequoiacap.com/articles',
      text: 'Sequoia Capital Articles',
      relevance: 'Insights from successful venture capitalists'
    });
  }

  if (lowerContent.includes('ai') || lowerContent.includes('artificial intelligence') || lowerContent.includes('machine learning')) {
    suggestions.push({
      url: 'https://openai.com/research',
      text: 'OpenAI Research',
      relevance: 'Latest AI research and developments'
    });
    suggestions.push({
      url: 'https://huggingface.co',
      text: 'Hugging Face',
      relevance: 'AI models, datasets, and community'
    });
  }

  if (lowerContent.includes('design') || lowerContent.includes('ux') || lowerContent.includes('ui')) {
    suggestions.push({
      url: 'https://dribbble.com',
      text: 'Dribbble',
      relevance: 'Design inspiration and portfolio showcase'
    });
  }

  if (lowerContent.includes('programming') || lowerContent.includes('coding') || lowerContent.includes('developer')) {
    suggestions.push({
      url: 'https://github.com',
      text: 'GitHub',
      relevance: 'Code repositories and developer collaboration'
    });
  }
  
  return suggestions;
}
