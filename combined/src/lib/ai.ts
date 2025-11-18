import OpenAI from 'openai'
import Anthropic from '@anthropic-ai/sdk'
import { AppSettings, AISuggestion } from './store'
import { detectContentType, extractQuestions } from './utils'

export interface AIProvider {
  generateSuggestions(text: string, contentType: string): Promise<AISuggestion[]>
}

class AnthropicProvider implements AIProvider {
  private client: Anthropic

  constructor(apiKey: string) {
    this.client = new Anthropic({
      apiKey,
      dangerouslyAllowBrowser: true
    })
  }

  async generateSuggestions(text: string, contentType: string): Promise<Omit<AISuggestion, 'id' | 'noteId' | 'accepted' | 'createdAt'>[]> {
    const suggestions: Omit<AISuggestion, 'id' | 'noteId' | 'accepted' | 'createdAt'>[] = []

    try {
      // Generate contextual suggestions based on content type
      const contextualSuggestions = await this.getContextualSuggestions(text, contentType)
      suggestions.push(...contextualSuggestions)

      // Detect and research questions
      const questions = extractQuestions(text)
      if (questions.length > 0) {
        const researchSuggestions = await this.researchQuestions(questions)
        suggestions.push(...researchSuggestions)
      }

      // Suggest clarifications for vague areas
      const clarifications = await this.suggestClarifications(text)
      suggestions.push(...clarifications)

      return suggestions.slice(0, 3) // Limit to 3 suggestions to avoid overwhelming
    } catch (error) {
      console.error('AI suggestion generation failed:', error)
      return []
    }
  }

  private async getContextualSuggestions(text: string, contentType: string): Promise<Omit<AISuggestion, 'id' | 'noteId' | 'accepted' | 'createdAt'>[]> {
    let prompt = ''
    let suggestionType: AISuggestion['type'] = 'expand'

    switch (contentType) {
      case 'creative':
        prompt = `This appears to be creative content about: "${text}". 
        Provide 1-2 creative suggestions to enhance the narrative, develop characters, or explore interesting directions. 
        Focus on possibilities and creative expansion, not analysis or counterarguments.
        Be specific and actionable.`
        suggestionType = 'creative'
        break

      case 'planning':
        prompt = `This appears to be planning content: "${text}".
        Provide 1-2 practical suggestions for implementation steps, potential challenges to consider, or resources needed.
        Focus on actionable planning advice, not generic analysis.`
        suggestionType = 'planning'
        break

      case 'research':
        prompt = `This appears to be research-oriented content: "${text}".
        Provide 1-2 suggestions for additional research directions, sources to explore, or related topics to investigate.
        Include specific recommendations with potential sources.`
        suggestionType = 'research'
        break

      case 'analytical':
        prompt = `This appears to be analytical content: "${text}".
        Provide 1-2 suggestions for deeper analysis, additional frameworks to apply, or data that would strengthen the analysis.
        This is where analytical suggestions ARE appropriate.`
        suggestionType = 'expand'
        break

      default:
        prompt = `Based on this content: "${text}".
        Provide 1-2 helpful suggestions to expand or improve the content in a way that matches its tone and purpose.
        Avoid generic templates - be specific to this content.`
        suggestionType = 'expand'
    }

    const systemPrompt = `You are a contextually intelligent writing assistant. Your job is to provide relevant, specific suggestions that match the user's intent and content type. 

CRITICAL: Do not provide generic analytical templates like "add counterarguments" or "include data" unless the content is explicitly analytical in nature. 

Match your suggestions to the content type:
- Creative content → creative possibilities, character development, narrative ideas
- Planning content → implementation steps, resources, timeline considerations  
- Research content → investigation directions, sources, related topics
- Analytical content → analytical frameworks, data needs, deeper analysis

Always provide specific, actionable suggestions that are relevant to the actual content.`

    try {
      const response = await this.client.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 300,
        temperature: 0.7,
        system: systemPrompt,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      })

      const content = response.content[0]?.type === 'text' ? response.content[0].text : null
      if (content) {
        return [{
          type: suggestionType,
          content: content.trim()
        }]
      }
    } catch (error) {
      console.error('Anthropic API error:', error)
    }

    return []
  }

  private async researchQuestions(questions: string[]): Promise<Omit<AISuggestion, 'id' | 'noteId' | 'accepted' | 'createdAt'>[]> {
    if (questions.length === 0) return []

    const prompt = `Please provide brief, helpful answers to these questions found in the user's notes:
    ${questions.map((q, i) => `${i + 1}. ${q.trim()}`).join('\n')}
    
    For each question, provide a concise but informative answer. If you're uncertain about facts, say so.
    Format as a numbered list matching the questions.`

    try {
      const response = await this.client.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 400,
        temperature: 0.3,
        system: 'You are a research assistant. Provide accurate, concise answers to questions. If uncertain about facts, acknowledge the uncertainty.',
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      })

      const content = response.content[0]?.type === 'text' ? response.content[0].text : null
      if (content) {
        return [{
          type: 'research',
          content: content.trim()
        }]
      }
    } catch (error) {
      console.error('Research generation failed:', error)
    }

    return []
  }

  private async suggestClarifications(text: string): Promise<Omit<AISuggestion, 'id' | 'noteId' | 'accepted' | 'createdAt'>[]> {
    if (text.length < 50) return [] // Too short to need clarification

    const prompt = `Review this text and identify 1-2 areas that could be more specific or clear: "${text}"
    
    Suggest specific improvements like:
    - Replace vague terms with more specific ones
    - Add missing details that would help readers understand
    - Clarify ambiguous statements
    
    Only suggest improvements if genuinely needed. Be specific about what to clarify and how.`

    try {
      const response = await this.client.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 200,
        temperature: 0.5,
        system: 'You help improve clarity in writing by identifying vague or ambiguous areas and suggesting specific improvements.',
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      })

      const content = response.content[0]?.type === 'text' ? response.content[0].text : null
      if (content && content.toLowerCase() !== 'no improvements needed' && content.length > 20) {
        return [{
          type: 'clarify',
          content: content.trim()
        }]
      }
    } catch (error) {
      console.error('Clarification generation failed:', error)
    }

    return []
  }
}

class OpenAIProvider implements AIProvider {
  private client: OpenAI

  constructor(apiKey: string) {
    this.client = new OpenAI({
      apiKey,
      dangerouslyAllowBrowser: true
    })
  }

  async generateSuggestions(text: string, contentType: string): Promise<Omit<AISuggestion, 'id' | 'noteId' | 'accepted' | 'createdAt'>[]> {
    const suggestions: Omit<AISuggestion, 'id' | 'noteId' | 'accepted' | 'createdAt'>[] = []

    try {
      // Generate contextual suggestions based on content type
      const contextualSuggestions = await this.getContextualSuggestions(text, contentType)
      suggestions.push(...contextualSuggestions)

      // Detect and research questions
      const questions = extractQuestions(text)
      if (questions.length > 0) {
        const researchSuggestions = await this.researchQuestions(questions)
        suggestions.push(...researchSuggestions)
      }

      // Suggest clarifications for vague areas
      const clarifications = await this.suggestClarifications(text)
      suggestions.push(...clarifications)

      return suggestions.slice(0, 3) // Limit to 3 suggestions to avoid overwhelming
    } catch (error) {
      console.error('AI suggestion generation failed:', error)
      return []
    }
  }

  private async getContextualSuggestions(text: string, contentType: string): Promise<Omit<AISuggestion, 'id' | 'noteId' | 'accepted' | 'createdAt'>[]> {
    let prompt = ''
    let suggestionType: AISuggestion['type'] = 'expand'

    switch (contentType) {
      case 'creative':
        prompt = `This appears to be creative content about: "${text}". 
        Provide 1-2 creative suggestions to enhance the narrative, develop characters, or explore interesting directions. 
        Focus on possibilities and creative expansion, not analysis or counterarguments.
        Be specific and actionable.`
        suggestionType = 'creative'
        break

      case 'planning':
        prompt = `This appears to be planning content: "${text}".
        Provide 1-2 practical suggestions for implementation steps, potential challenges to consider, or resources needed.
        Focus on actionable planning advice, not generic analysis.`
        suggestionType = 'planning'
        break

      case 'research':
        prompt = `This appears to be research-oriented content: "${text}".
        Provide 1-2 suggestions for additional research directions, sources to explore, or related topics to investigate.
        Include specific recommendations with potential sources.`
        suggestionType = 'research'
        break

      case 'analytical':
        prompt = `This appears to be analytical content: "${text}".
        Provide 1-2 suggestions for deeper analysis, additional frameworks to apply, or data that would strengthen the analysis.
        This is where analytical suggestions ARE appropriate.`
        suggestionType = 'expand'
        break

      default:
        prompt = `Based on this content: "${text}".
        Provide 1-2 helpful suggestions to expand or improve the content in a way that matches its tone and purpose.
        Avoid generic templates - be specific to this content.`
        suggestionType = 'expand'
    }

    const response = await this.client.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: `You are a contextually intelligent writing assistant. Your job is to provide relevant, specific suggestions that match the user's intent and content type. 

CRITICAL: Do not provide generic analytical templates like "add counterarguments" or "include data" unless the content is explicitly analytical in nature. 

Match your suggestions to the content type:
- Creative content → creative possibilities, character development, narrative ideas
- Planning content → implementation steps, resources, timeline considerations  
- Research content → investigation directions, sources, related topics
- Analytical content → analytical frameworks, data needs, deeper analysis

Always provide specific, actionable suggestions that are relevant to the actual content.`
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 300
    })

    const content = response.choices[0]?.message?.content
    if (content) {
      return [{
        type: suggestionType,
        content: content.trim()
      }]
    }

    return []
  }

  private async researchQuestions(questions: string[]): Promise<Omit<AISuggestion, 'id' | 'noteId' | 'accepted' | 'createdAt'>[]> {
    if (questions.length === 0) return []

    const prompt = `Please provide brief, helpful answers to these questions found in the user's notes:
    ${questions.map((q, i) => `${i + 1}. ${q.trim()}`).join('\n')}
    
    For each question, provide a concise but informative answer. If you're uncertain about facts, say so.
    Format as a numbered list matching the questions.`

    try {
      const response = await this.client.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a research assistant. Provide accurate, concise answers to questions. If uncertain about facts, acknowledge the uncertainty.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 400
      })

      const content = response.choices[0]?.message?.content
      if (content) {
        return [{
          type: 'research',
          content: content.trim()
        }]
      }
    } catch (error) {
      console.error('Research generation failed:', error)
    }

    return []
  }

  private async suggestClarifications(text: string): Promise<Omit<AISuggestion, 'id' | 'noteId' | 'accepted' | 'createdAt'>[]> {
    if (text.length < 50) return [] // Too short to need clarification

    const prompt = `Review this text and identify 1-2 areas that could be more specific or clear: "${text}"
    
    Suggest specific improvements like:
    - Replace vague terms with more specific ones
    - Add missing details that would help readers understand
    - Clarify ambiguous statements
    
    Only suggest improvements if genuinely needed. Be specific about what to clarify and how.`

    try {
      const response = await this.client.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You help improve clarity in writing by identifying vague or ambiguous areas and suggesting specific improvements.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.5,
        max_tokens: 200
      })

      const content = response.choices[0]?.message?.content
      if (content && content.toLowerCase() !== 'no improvements needed' && content.length > 20) {
        return [{
          type: 'clarify',
          content: content.trim()
        }]
      }
    } catch (error) {
      console.error('Clarification generation failed:', error)
    }

    return []
  }
}

let aiProvider: AIProvider | null = null

export function initializeAI(settings: AppSettings): boolean {
  // Prefer Anthropic if available, fallback to OpenAI
  if (settings.anthropicApiKey) {
    try {
      aiProvider = new AnthropicProvider(settings.anthropicApiKey)
      return true
    } catch (error) {
      console.error('Failed to initialize Anthropic:', error)
    }
  }
  
  if (settings.openaiApiKey) {
    try {
      aiProvider = new OpenAIProvider(settings.openaiApiKey)
      return true
    } catch (error) {
      console.error('Failed to initialize OpenAI:', error)
    }
  }
  
  aiProvider = null
  return false
}

export async function processWithAI(text: string, settings: AppSettings): Promise<Omit<AISuggestion, 'id' | 'noteId' | 'accepted' | 'createdAt'>[]> {
  // Validate input
  if (!text.trim() || text.length < 10) {
    return [] // Too short to process meaningfully
  }

  // Initialize AI provider if needed
  if (!aiProvider) {
    const initialized = initializeAI(settings)
    if (!initialized) {
      console.warn('AI provider not available')
      return []
    }
  }

  // Detect content type for contextual understanding
  const contentType = detectContentType(text)
  
  // Check if this is just a hash comment (timing fix)
  if (text.trim().startsWith('#') && text.trim().length < 50) {
    // Wait for more content before processing
    return []
  }

  try {
    const suggestions = await aiProvider!.generateSuggestions(text, contentType)
    
    // Filter out generic responses (anti-template filter)
    return suggestions.filter(suggestion => {
      const content = suggestion.content.toLowerCase()
      const genericPhrases = [
        'add counterarguments',
        'include data or statistics',
        'explore broader implications',
        'suggest next steps',
        'highlight gaps',
        'provide examples',
        'consider alternatives'
      ]
      
      // If it's analytical content, these templates are OK
      if (contentType === 'analytical') {
        return true
      }
      
      // Otherwise, reject generic templates
      return !genericPhrases.some(phrase => content.includes(phrase))
    })
    
  } catch (error) {
    console.error('AI processing failed:', error)
    return []
  }
}

/**
 * Web search integration
 * Supports multiple search providers and returns structured results
 */

export interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
  publishedDate?: Date;
  relevanceScore?: number;
}

export interface WebSearchOptions {
  maxResults?: number;
  timeRange?: 'day' | 'week' | 'month' | 'year' | 'all';
  language?: string;
  safeSearch?: boolean;
  provider?: 'duckduckgo' | 'brave' | 'serper' | 'custom';
}

/**
 * Search the web using DuckDuckGo Instant Answer API
 * This is a free API that doesn't require authentication
 */
async function searchDuckDuckGo(query: string, options: WebSearchOptions = {}): Promise<WebSearchResult[]> {
  const {
    maxResults = 10,
    safeSearch = true,
  } = options;

  try {
    // DuckDuckGo Instant Answer API
    const params = new URLSearchParams({
      q: query,
      format: 'json',
      no_html: '1',
      skip_disambig: '1',
    });

    const response = await fetch(`https://api.duckduckgo.com/?${params.toString()}`);

    if (!response.ok) {
      throw new Error(`DuckDuckGo API error: ${response.status}`);
    }

    const data = await response.json();
    const results: WebSearchResult[] = [];

    // Process related topics
    if (data.RelatedTopics && Array.isArray(data.RelatedTopics)) {
      for (const topic of data.RelatedTopics.slice(0, maxResults)) {
        if (topic.FirstURL && topic.Text) {
          results.push({
            title: topic.Text.substring(0, 100),
            url: topic.FirstURL,
            snippet: topic.Text,
            source: 'DuckDuckGo',
            relevanceScore: 1.0,
          });
        }
      }
    }

    // Add abstract if available
    if (data.Abstract && data.AbstractURL) {
      results.unshift({
        title: data.Heading || query,
        url: data.AbstractURL,
        snippet: data.Abstract,
        source: data.AbstractSource || 'DuckDuckGo',
        relevanceScore: 1.0,
      });
    }

    return results.slice(0, maxResults);
  } catch (error) {
    console.error('DuckDuckGo search error:', error);
    throw error;
  }
}

/**
 * Search using Brave Search API
 * Requires BRAVE_SEARCH_API_KEY environment variable
 */
async function searchBrave(query: string, options: WebSearchOptions = {}): Promise<WebSearchResult[]> {
  const {
    maxResults = 10,
    timeRange = 'all',
    language = 'en',
    safeSearch = true,
  } = options;

  const apiKey = import.meta.env.VITE_BRAVE_SEARCH_API_KEY;
  if (!apiKey) {
    throw new Error('Brave Search API key not configured');
  }

  try {
    const params = new URLSearchParams({
      q: query,
      count: String(maxResults),
      safesearch: safeSearch ? 'strict' : 'off',
      search_lang: language,
    });

    if (timeRange !== 'all') {
      params.set('freshness', timeRange);
    }

    const response = await fetch(`https://api.search.brave.com/res/v1/web/search?${params.toString()}`, {
      headers: {
        'Accept': 'application/json',
        'Accept-Encoding': 'gzip',
        'X-Subscription-Token': apiKey,
      },
    });

    if (!response.ok) {
      throw new Error(`Brave Search API error: ${response.status}`);
    }

    const data = await response.json();
    const results: WebSearchResult[] = [];

    if (data.web && data.web.results) {
      for (const result of data.web.results) {
        results.push({
          title: result.title,
          url: result.url,
          snippet: result.description || '',
          source: 'Brave Search',
          publishedDate: result.age ? new Date(result.age) : undefined,
          relevanceScore: result.page_rank || undefined,
        });
      }
    }

    return results;
  } catch (error) {
    console.error('Brave search error:', error);
    throw error;
  }
}

/**
 * Search using Serper.dev API
 * Requires SERPER_API_KEY environment variable
 */
async function searchSerper(query: string, options: WebSearchOptions = {}): Promise<WebSearchResult[]> {
  const {
    maxResults = 10,
    language = 'en',
  } = options;

  const apiKey = import.meta.env.VITE_SERPER_API_KEY;
  if (!apiKey) {
    throw new Error('Serper API key not configured');
  }

  try {
    const response = await fetch('https://google.serper.dev/search', {
      method: 'POST',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        q: query,
        num: maxResults,
        gl: language,
      }),
    });

    if (!response.ok) {
      throw new Error(`Serper API error: ${response.status}`);
    }

    const data = await response.json();
    const results: WebSearchResult[] = [];

    if (data.organic) {
      for (const result of data.organic) {
        results.push({
          title: result.title,
          url: result.link,
          snippet: result.snippet || '',
          source: 'Google (via Serper)',
          publishedDate: result.date ? new Date(result.date) : undefined,
          relevanceScore: result.position ? 1 / result.position : undefined,
        });
      }
    }

    return results;
  } catch (error) {
    console.error('Serper search error:', error);
    throw error;
  }
}

/**
 * Fallback search using a public search engine scraper
 * This is a best-effort approach when no API keys are available
 */
async function searchFallback(query: string, options: WebSearchOptions = {}): Promise<WebSearchResult[]> {
  const { maxResults = 10 } = options;

  // Use a public CORS proxy with DuckDuckGo HTML scraping
  // Note: This is fragile and may break. Use proper APIs in production.
  try {
    const encodedQuery = encodeURIComponent(query);
    // This returns mock results for demonstration
    // In production, you'd need a proper backend or API
    return [
      {
        title: `Search results for: ${query}`,
        url: `https://duckduckgo.com/?q=${encodedQuery}`,
        snippet: 'To enable web search, please configure an API key for Brave Search or Serper.dev',
        source: 'Fallback',
        relevanceScore: 0.5,
      },
    ];
  } catch (error) {
    console.error('Fallback search error:', error);
    return [];
  }
}

/**
 * Main web search function
 * Automatically selects the best available search provider
 */
export async function searchWeb(query: string, options: WebSearchOptions = {}): Promise<WebSearchResult[]> {
  const { provider } = options;

  // Validate query
  if (!query || query.trim().length === 0) {
    throw new Error('Search query cannot be empty');
  }

  if (query.length > 500) {
    throw new Error('Search query too long (max 500 characters)');
  }

  try {
    // Try specified provider first, then fallback to others
    if (provider === 'brave' || (!provider && import.meta.env.VITE_BRAVE_SEARCH_API_KEY)) {
      return await searchBrave(query, options);
    }

    if (provider === 'serper' || (!provider && import.meta.env.VITE_SERPER_API_KEY)) {
      return await searchSerper(query, options);
    }

    if (provider === 'duckduckgo' || !provider) {
      return await searchDuckDuckGo(query, options);
    }

    // Fallback
    return await searchFallback(query, options);
  } catch (error) {
    console.error('Web search failed:', error);

    // Try fallback providers
    if (provider !== 'duckduckgo') {
      try {
        return await searchDuckDuckGo(query, options);
      } catch (fallbackError) {
        console.error('DuckDuckGo fallback failed:', fallbackError);
      }
    }

    // Final fallback
    return await searchFallback(query, options);
  }
}

/**
 * Search and summarize results using AI
 * Combines web search with AI processing for better results
 */
export async function searchAndSummarize(
  query: string,
  options: WebSearchOptions = {},
  aiProvider?: AIProvider
): Promise<{ results: WebSearchResult[]; summary: string }> {
  const results = await searchWeb(query, options);

  if (!aiProvider || results.length === 0) {
    return {
      results,
      summary: `Found ${results.length} results for "${query}"`,
    };
  }

  // Create a summary using AI
  const snippets = results
    .slice(0, 5)
    .map((r, i) => `${i + 1}. ${r.title}\n${r.snippet}`)
    .join('\n\n');

  const summaryPrompt = `Based on these search results for "${query}", provide a brief summary of the key information:\n\n${snippets}`;

  try {
    const suggestions = await aiProvider.generateSuggestions(summaryPrompt, 'research');
    const summary = suggestions[0]?.content || `Found ${results.length} results`;

    return { results, summary };
  } catch (error) {
    console.error('AI summarization failed:', error);
    return {
      results,
      summary: `Found ${results.length} results for "${query}"`,
    };
  }
}

/**
 * Get search suggestions for autocomplete
 */
export async function getSearchSuggestions(query: string): Promise<string[]> {
  if (!query || query.length < 2) {
    return [];
  }

  try {
    // Use DuckDuckGo autocomplete API
    const response = await fetch(
      `https://duckduckgo.com/ac/?q=${encodeURIComponent(query)}&type=list`
    );

    if (!response.ok) {
      return [];
    }

    const data = await response.json();
    return Array.isArray(data) && data.length > 1 ? data[1] : [];
  } catch (error) {
    console.error('Failed to get search suggestions:', error);
    return [];
  }
}

/**
 * Image generation integration
 * Supports multiple image generation providers
 */

export interface ImageGenerationOptions {
  size?: '256x256' | '512x512' | '1024x1024' | '1792x1024' | '1024x1792';
  quality?: 'standard' | 'hd';
  style?: 'vivid' | 'natural';
  n?: number; // Number of images to generate
  provider?: 'openai' | 'stability' | 'pollinations';
}

export interface GeneratedImage {
  url: string;
  revisedPrompt?: string;
  provider: string;
  size: string;
  createdAt: Date;
}

/**
 * Generate image using OpenAI DALL-E
 * Requires OPENAI_API_KEY environment variable
 */
async function generateImageOpenAI(prompt: string, options: ImageGenerationOptions = {}): Promise<GeneratedImage[]> {
  const {
    size = '1024x1024',
    quality = 'standard',
    style = 'vivid',
    n = 1,
  } = options;

  const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OpenAI API key not configured');
  }

  try {
    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt,
        n,
        size,
        quality,
        style,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`OpenAI API error: ${error.error?.message || response.status}`);
    }

    const data = await response.json();
    const images: GeneratedImage[] = [];

    if (data.data && Array.isArray(data.data)) {
      for (const image of data.data) {
        images.push({
          url: image.url,
          revisedPrompt: image.revised_prompt,
          provider: 'OpenAI DALL-E 3',
          size,
          createdAt: new Date(),
        });
      }
    }

    return images;
  } catch (error) {
    console.error('OpenAI image generation error:', error);
    throw error;
  }
}

/**
 * Generate image using Stability AI
 * Requires STABILITY_API_KEY environment variable
 */
async function generateImageStability(prompt: string, options: ImageGenerationOptions = {}): Promise<GeneratedImage[]> {
  const {
    size = '1024x1024',
  } = options;

  const apiKey = import.meta.env.VITE_STABILITY_API_KEY;
  if (!apiKey) {
    throw new Error('Stability AI API key not configured');
  }

  try {
    // Parse size to width and height
    const [width, height] = size.split('x').map(Number);

    const formData = new FormData();
    formData.append('prompt', prompt);
    formData.append('output_format', 'png');
    formData.append('aspect_ratio', width === height ? '1:1' : width > height ? '16:9' : '9:16');

    const response = await fetch('https://api.stability.ai/v2beta/stable-image/generate/core', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Accept': 'image/*',
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Stability AI API error: ${response.status}`);
    }

    // Convert blob to data URL
    const blob = await response.blob();
    const dataUrl = await blobToDataURL(blob);

    return [{
      url: dataUrl,
      provider: 'Stability AI',
      size,
      createdAt: new Date(),
    }];
  } catch (error) {
    console.error('Stability AI image generation error:', error);
    throw error;
  }
}

/**
 * Generate image using Pollinations AI (free, no API key required)
 * Public service for image generation
 */
async function generateImagePollinations(prompt: string, options: ImageGenerationOptions = {}): Promise<GeneratedImage[]> {
  const {
    size = '1024x1024',
  } = options;

  try {
    // Parse size
    const [width, height] = size.split('x').map(Number);

    // Pollinations API endpoint
    const encodedPrompt = encodeURIComponent(prompt);
    const url = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&nologo=true`;

    // Verify the image loads
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Pollinations API error: ${response.status}`);
    }

    return [{
      url,
      provider: 'Pollinations AI',
      size,
      createdAt: new Date(),
    }];
  } catch (error) {
    console.error('Pollinations image generation error:', error);
    throw error;
  }
}

/**
 * Convert blob to data URL
 */
async function blobToDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Main image generation function
 * Automatically selects the best available provider
 */
export async function generateImage(prompt: string, options: ImageGenerationOptions = {}): Promise<GeneratedImage[]> {
  const { provider } = options;

  // Validate prompt
  if (!prompt || prompt.trim().length === 0) {
    throw new Error('Image prompt cannot be empty');
  }

  if (prompt.length > 4000) {
    throw new Error('Image prompt too long (max 4000 characters)');
  }

  try {
    // Try specified provider first
    if (provider === 'openai' || (!provider && import.meta.env.VITE_OPENAI_API_KEY)) {
      return await generateImageOpenAI(prompt, options);
    }

    if (provider === 'stability' || (!provider && import.meta.env.VITE_STABILITY_API_KEY)) {
      return await generateImageStability(prompt, options);
    }

    // Default to Pollinations (free, no API key)
    return await generateImagePollinations(prompt, options);
  } catch (error) {
    console.error('Image generation failed:', error);

    // Try Pollinations as fallback
    if (provider !== 'pollinations') {
      try {
        console.log('Falling back to Pollinations AI...');
        return await generateImagePollinations(prompt, options);
      } catch (fallbackError) {
        console.error('Pollinations fallback failed:', fallbackError);
      }
    }

    throw error;
  }
}

/**
 * Generate multiple variations of an image
 */
export async function generateImageVariations(
  prompt: string,
  count: number = 3,
  options: ImageGenerationOptions = {}
): Promise<GeneratedImage[]> {
  const variations: GeneratedImage[] = [];

  // Add variation keywords to the prompt
  const variationPrompts = [
    prompt,
    `${prompt}, different style`,
    `${prompt}, alternative composition`,
    `${prompt}, different color palette`,
    `${prompt}, unique perspective`,
  ].slice(0, count);

  // Generate images in parallel
  const promises = variationPrompts.map(varPrompt =>
    generateImage(varPrompt, { ...options, n: 1 })
      .catch(error => {
        console.error(`Failed to generate variation: ${error.message}`);
        return [];
      })
  );

  const results = await Promise.all(promises);

  // Flatten results
  for (const result of results) {
    variations.push(...result);
  }

  return variations;
}

/**
 * Enhance image prompt using AI
 * Makes prompts more detailed and effective for image generation
 */
export async function enhanceImagePrompt(prompt: string, aiProvider?: AIProvider): Promise<string> {
  if (!aiProvider) {
    // Return basic enhancement without AI
    return `${prompt}, highly detailed, professional quality, trending on artstation`;
  }

  try {
    const enhancementPrompt = `Enhance this image generation prompt to be more detailed and effective. Add relevant artistic styles, lighting, composition details, and quality markers. Keep it under 400 words.

Original prompt: "${prompt}"

Enhanced prompt:`;

    const suggestions = await aiProvider.generateSuggestions(enhancementPrompt, 'creative');
    if (suggestions.length > 0) {
      return suggestions[0].content.trim();
    }
  } catch (error) {
    console.error('Prompt enhancement failed:', error);
  }

  // Fallback enhancement
  return `${prompt}, highly detailed, professional quality, trending on artstation`;
}

/**
 * Download generated image
 */
export async function downloadGeneratedImage(image: GeneratedImage, filename?: string): Promise<void> {
  try {
    let blob: Blob;

    if (image.url.startsWith('data:')) {
      // Convert data URL to blob
      const response = await fetch(image.url);
      blob = await response.blob();
    } else {
      // Fetch external URL
      const response = await fetch(image.url);
      if (!response.ok) {
        throw new Error('Failed to fetch image');
      }
      blob = await response.blob();
    }

    // Create download link
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || `generated-image-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Image download failed:', error);
    throw error;
  }
}

/**
 * Get image generation provider status
 * Check which providers are available
 */
export function getImageGenerationProviders(): {
  provider: string;
  available: boolean;
  requiresApiKey: boolean;
}[] {
  return [
    {
      provider: 'OpenAI DALL-E 3',
      available: !!import.meta.env.VITE_OPENAI_API_KEY,
      requiresApiKey: true,
    },
    {
      provider: 'Stability AI',
      available: !!import.meta.env.VITE_STABILITY_API_KEY,
      requiresApiKey: true,
    },
    {
      provider: 'Pollinations AI',
      available: true,
      requiresApiKey: false,
    },
  ];
}