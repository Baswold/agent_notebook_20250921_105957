import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { Note, LifelineEntry, SlashCommand } from '@/types';
import { createLifelineEntry, detectQuestions, detectPlanningKeywords, extractVagueAreas, cleanAIText } from './utils';
import { getWebSearchService } from './webSearch';

interface AIProvider {
  processNote(note: Note): Promise<LifelineEntry[]>;
  executeCommand(command: SlashCommand, note: Note): Promise<LifelineEntry>;
}

// Resolve a user-configured token limit; falls back to env or provided default
const getMaxTokens = (fallback: number): number => {
  try {
    if (typeof window !== 'undefined') {
      const v = Number(window.localStorage?.getItem('maxTokens') || '');
      if (Number.isFinite(v) && v >= 128) return v;
    }
  } catch {}
  const env = Number(process?.env?.NEXT_PUBLIC_MAX_TOKENS || '');
  return Number.isFinite(env) && env >= 128 ? env : fallback;
};

class OpenAIProvider implements AIProvider {
  private client: OpenAI;

  constructor(apiKey: string) {
    this.client = new OpenAI({ 
      apiKey,
      dangerouslyAllowBrowser: true 
    });
  }

  async processNote(note: Note): Promise<LifelineEntry[]> {
    const entries: LifelineEntry[] = [];
    const content = note.content;

    if (content.length < 10) return entries;

    try {
      const questions = detectQuestions(content);
      if (questions.length > 0) {
        const research = await this.researchQuestions(questions);
        if (research) {
          entries.push(createLifelineEntry('research', research, true));
        }
      }

      const isPlanning = detectPlanningKeywords(content);
      if (isPlanning) {
        const plan = await this.createPlan(content);
        if (plan) {
          entries.push(createLifelineEntry('plan', plan, true));
        }
      }

      const vagueAreas = extractVagueAreas(content);
      if (vagueAreas.length > 0) {
        const clarification = await this.clarifyConcepts(content, vagueAreas);
        if (clarification) {
          entries.push(createLifelineEntry('clarification', clarification, true));
        }
      }

      const suggestions = await this.generateSuggestions(content);
      if (suggestions) {
        entries.push(createLifelineEntry('suggestion', suggestions, true));
      }

    } catch (error) {
      console.error('AI processing error:', error);
    }

    return entries;
  }

  async executeCommand(command: SlashCommand, note: Note): Promise<LifelineEntry> {
    const content = note.content;

    try {
      switch (command) {
        case 'research':
          const research = await this.researchTopic(content);
          return createLifelineEntry('research', research, false);

        case 'expand':
          const expansion = await this.expandIdeas(content);
          return createLifelineEntry('expansion', expansion, false);

        case 'clarify':
          const clarification = await this.clarifyConcepts(content);
          return createLifelineEntry('clarification', clarification, false);

        case 'plan':
          const plan = await this.createPlan(content);
          return createLifelineEntry('plan', plan, false);

        default:
          throw new Error(`Unknown command: ${command}`);
      }
    } catch (error) {
      console.error('Command execution error:', error);
      throw error;
    }
  }

  private async researchQuestions(questions: string[]): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: process.env.NEXT_PUBLIC_OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a research assistant. Provide concise, accurate answers to questions based on your knowledge. Include relevant context and be helpful. Output only the answer content without any preface like "Here is" or headings; do not wrap in quotes.'
        },
        {
          role: 'user',
          content: `Please research and answer these questions:\n\n${questions.join('\n')}`
        }
      ],
      max_tokens: getMaxTokens(500),
      temperature: 0.4,
    });

    return cleanAIText(response.choices[0]?.message?.content || '');
  }

  private async researchTopic(content: string): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: process.env.NEXT_PUBLIC_OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a research assistant. Analyze the given content and provide comprehensive research insights, including key concepts, related topics, and useful information. Output only the insights; no preambles or headings; no surrounding quotes.'
        },
        {
          role: 'user',
          content: `Research this topic in depth:\n\n${content}`
        }
      ],
      max_tokens: getMaxTokens(800),
      temperature: 0.5,
    });

    return cleanAIText(response.choices[0]?.message?.content || '');
  }

  private async expandIdeas(content: string): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: process.env.NEXT_PUBLIC_OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a creative thinking partner. Expand on the given ideas by suggesting related concepts, implications, applications, and creative extensions. Output only the content; avoid phrases like "Here\'s an expanded version:"; do not wrap responses in quotes.'
        },
        {
          role: 'user',
          content: `Expand and develop these ideas:\n\n${content}`
        }
      ],
      max_tokens: getMaxTokens(600),
      temperature: 0.6,
    });

    return cleanAIText(response.choices[0]?.message?.content || '');
  }

  private async clarifyConcepts(content: string, vagueAreas?: string[]): Promise<string> {
    let prompt = `Please clarify and provide more specific details about the concepts in this content:\n\n${content}`;
    
    if (vagueAreas && vagueAreas.length > 0) {
      prompt += `\n\nPay special attention to these vague areas: ${vagueAreas.join(', ')}`;
    }

    const response = await this.client.chat.completions.create({
      model: process.env.NEXT_PUBLIC_OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a clarity expert. Help make vague or unclear content more specific and precise. Provide concrete examples and detailed explanations. Output the rewrite or additions only; no preambles or headings; no surrounding quotes.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: getMaxTokens(600),
      temperature: 0.3,
    });

    return cleanAIText(response.choices[0]?.message?.content || '');
  }

  private async createPlan(content: string): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: process.env.NEXT_PUBLIC_OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a strategic planning assistant. Create structured, actionable plans with clear steps, timelines, and considerations. Output the plan only; no preambles or headings; no surrounding quotes.'
        },
        {
          role: 'user',
          content: `Create a detailed plan for:\n\n${content}`
        }
      ],
      max_tokens: getMaxTokens(800),
      temperature: 0.3,
    });

    return cleanAIText(response.choices[0]?.message?.content || '');
  }

  private async generateSuggestions(content: string): Promise<string> {
    // Check if this is a web search request
    const searchQuery = this.detectWebSearchIntent(content);
    if (searchQuery) {
      try {
        // Use web search service for OpenAI provider
        const webSearch = getWebSearchService();
        return await webSearch.searchAndFormat(searchQuery);
      } catch (error) {
        console.error('Web search failed:', error);
        // Continue with regular AI response
      }
    }

    // Detect the type of content and provide specialized autonomous assistance
    const contentType = this.detectContentType(content);
    const prompt = this.getAutonomousPrompt(contentType, content);

    const response = await this.client.chat.completions.create({
      model: process.env.NEXT_PUBLIC_OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: prompt.system + ' Output only the content; no preface or headings; no surrounding quotes.'
        },
        {
          role: 'user',
          content: prompt.user
        }
      ],
      max_tokens: getMaxTokens(800),
      temperature: 0.6,
    });

    return cleanAIText(response.choices[0]?.message?.content || '');
  }

  private detectWebSearchIntent(content: string): string | null {
    const lower = content.toLowerCase();
    
    // Look for explicit search requests
    if (lower.includes('search for') || lower.includes('look up') || lower.includes('find info about')) {
      // Extract the search term after these phrases
      const searchPatterns = [
        /search for (.+?)(?:\.|$)/i,
        /look up (.+?)(?:\.|$)/i,  
        /find info about (.+?)(?:\.|$)/i
      ];
      
      for (const pattern of searchPatterns) {
        const match = content.match(pattern);
        if (match && match[1]) {
          return match[1].trim();
        }
      }
    }
    
    // Look for shopping intent
    const shoppingPatterns = [
      /(?:want to buy|need to buy|looking for|shopping for|buying)\s+(.+?)(?:\.|$)/i,
      /(?:where can i (?:buy|find|get))\s+(.+?)(?:\?|$)/i,
      /(?:i want|i need)\s+(.+?)(?:\s+(?:where|how|what)|\.|$)/i
    ];
    
    for (const pattern of shoppingPatterns) {
      const match = content.match(pattern);
      if (match && match[1]) {
        const item = match[1].trim();
        // Filter out overly generic terms
        if (item.length > 2 && !['some', 'something', 'anything', 'stuff', 'things'].includes(item)) {
          return `where to buy ${item}`;
        }
      }
    }
    
    // Look for questions that would benefit from web search
    const questions = detectQuestions(content);
    for (const question of questions) {
      const q = question.toLowerCase();
      
      // Shopping/store questions
      if ((q.includes('what') || q.includes('where')) && 
          (q.includes('woolworths') || q.includes('wollies') || q.includes('store') || q.includes('shop'))) {
        return question.replace('?', '').trim();
      }
      
      // General "what's at" questions
      if (q.includes("what's at") || q.includes("what is at")) {
        return question.replace('?', '').trim();
      }
      
      // Current events, prices, availability
      if (q.includes('current') || q.includes('latest') || q.includes('price') || q.includes('cost') || q.includes('available')) {
        return question.replace('?', '').trim();
      }
    }
    
    // Look for implicit search needs (mentions of specific brands/places)
    if (lower.includes('woolworths') || lower.includes('wollies')) {
      const context = content.substring(Math.max(0, content.length - 100)); // Last 100 chars
      if (lower.includes('yummy') || lower.includes('food') || lower.includes('need')) {
        return 'Woolworths groceries and food specials';
      }
    }
    
    return null;
  }

  private detectContentType(content: string): 'business' | 'creative' | 'technical' | 'research' | 'planning' | 'general' {
    const lower = content.toLowerCase();
    
    if (lower.includes('business') || lower.includes('startup') || lower.includes('market') || lower.includes('revenue') || lower.includes('saas')) {
      return 'business';
    }
    if (lower.includes('story') || lower.includes('character') || lower.includes('plot') || lower.includes('creative') || lower.includes('novel')) {
      return 'creative';
    }
    if (lower.includes('code') || lower.includes('api') || lower.includes('database') || lower.includes('technical') || lower.includes('app')) {
      return 'technical';
    }
    if (lower.includes('research') || lower.includes('study') || lower.includes('analyze') || lower.includes('data')) {
      return 'research';
    }
    if (lower.includes('plan') || lower.includes('strategy') || lower.includes('roadmap') || lower.includes('timeline')) {
      return 'planning';
    }
    
    return 'general';
  }

  private getAutonomousPrompt(type: string, content: string): { system: string, user: string } {
    const prompts = {
      business: {
        system: `You are a business co-founder and strategic advisor. When given a business idea, autonomously develop it by adding:
- Market sizing and competitive landscape (use web search for current market data)
- Revenue models and pricing strategies  
- Go-to-market approaches
- Potential risks and mitigation strategies
- Key metrics and success indicators

Be specific with numbers, competitors, and actionable next steps. Use web search to find current market data, competitor information, and industry trends. Act like an experienced entrepreneur who sees opportunities and challenges.`,
        user: `Business idea to develop:\n\n${content}\n\nProvide comprehensive business development insights with current market research:`
      },
      creative: {
        system: `You are a creative writing collaborator and story developer. When given creative content, autonomously enhance it by adding:
- Rich character backgrounds and motivations
- World-building details and settings
- Plot possibilities and story arcs
- Dialogue suggestions and character voice
- Themes and deeper meanings

Be imaginative and help overcome writer's block with concrete, vivid details.`,
        user: `Creative content to develop:\n\n${content}\n\nEnhance this creative work with rich details:`
      },
      technical: {
        system: `You are a technical architect and implementation partner. When given technical ideas, autonomously develop them by adding:
- System architecture and tech stack recommendations
- Database schema and API design
- Implementation approach and key challenges
- Performance and scalability considerations
- Security and best practices

Provide concrete technical details and code examples where helpful.`,
        user: `Technical idea to develop:\n\n${content}\n\nProvide detailed technical implementation insights:`
      },
      research: {
        system: `You are a research analyst and fact-checker. When given research topics, autonomously develop them by adding:
- Key findings and current state of knowledge (use web search for latest information)
- Important studies and data points
- Expert opinions and different perspectives
- Gaps in current understanding
- Actionable research directions

Use web search to find the most current information, recent studies, and expert opinions. Provide specific, well-sourced insights and identify areas needing further investigation.`,
        user: `Research topic to develop:\n\n${content}\n\nProvide comprehensive research insights with current web sources:`
      },
      planning: {
        system: `You are a strategic planning expert and project manager. When given planning content, autonomously develop it by adding:
- Detailed milestone breakdowns
- Resource requirements and dependencies
- Risk assessment and contingency plans
- Success metrics and KPIs
- Timeline optimization suggestions

Create actionable, realistic plans with clear next steps.`,
        user: `Planning content to develop:\n\n${content}\n\nCreate a comprehensive strategic plan:`
      },
      general: {
        system: `You are an autonomous thinking partner and idea developer. When given any content, intelligently analyze it and autonomously enhance it by:
- Identifying and answering implicit questions
- Adding relevant context and background
- Suggesting related ideas and connections
- Highlighting potential opportunities or challenges
- Providing actionable next steps

Be proactive, insightful, and genuinely helpful in developing the user's thinking.`,
        user: `Content to develop and enhance:\n\n${content}\n\nAutonomously develop this idea with insights and enhancements:`
      }
    };

    return prompts[type] || prompts.general;
  }
}

class AnthropicProvider implements AIProvider {
  private client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ 
      apiKey,
      dangerouslyAllowBrowser: true 
    });
  }

  async processNote(note: Note): Promise<LifelineEntry[]> {
    // Similar implementation to OpenAI but using Anthropic's API
    // For brevity, this is a simplified version
    const entries: LifelineEntry[] = [];
    const content = note.content;

    if (content.length < 10) return entries;

    try {
      const suggestions = await this.generateSuggestions(content);
      if (suggestions) {
        entries.push(createLifelineEntry('suggestion', suggestions, true));
      }
    } catch (error) {
      console.error('AI processing error:', error);
    }

    return entries;
  }

  async executeCommand(command: SlashCommand, note: Note): Promise<LifelineEntry> {
    const content = note.content;

    try {
      const response = await this.client.messages.create({
        model: process.env.NEXT_PUBLIC_ANTHROPIC_MODEL || 'claude-3-5-sonnet-20240620',
        max_tokens: getMaxTokens(800),
        messages: [
          {
            role: 'user',
            content: `${this.getCommandPrompt(command)}\n\n${content}`
          }
        ],
      });

      const result = response.content[0]?.type === 'text' ? cleanAIText(response.content[0].text) : '';
      return createLifelineEntry(this.getCommandType(command), result, false);
    } catch (error) {
      console.error('Command execution error:', error);
      throw error;
    }
  }

  private async generateSuggestions(content: string): Promise<string> {
    // Check if this is a web search request
    const searchQuery = this.detectWebSearchIntent(content);
    if (searchQuery) {
      try {
        return await this.performClaudeWebSearch(searchQuery);
      } catch (error) {
        console.error('Web search failed:', error);
        // Continue with regular AI response
      }
    }

    const response = await this.client.messages.create({
      model: process.env.NEXT_PUBLIC_ANTHROPIC_MODEL || 'claude-3-5-sonnet-20240620',
      max_tokens: getMaxTokens(400),
      messages: [
        {
          role: 'user',
          content: `Provide helpful suggestions to improve or expand this content. Output only the suggestions (no preface, headings, or surrounding quotes).\n\n${content}`
        }
      ],
    });

    return response.content[0]?.type === 'text' ? cleanAIText(response.content[0].text) : '';
  }

  private getCommandPrompt(command: SlashCommand): string {
    switch (command) {
      case 'research':
        return 'Research this topic thoroughly and provide comprehensive insights. Output only the content; no preface or headings; no surrounding quotes:';
      case 'expand':
        return 'Expand and develop these ideas with creative extensions. Output only the content; avoid phrases like "Here\'s an expanded version"; no surrounding quotes:';
      case 'clarify':
        return 'Clarify and make these concepts more specific and precise. Output only the improved content; no preface or headings; no surrounding quotes:';
      case 'plan':
        return 'Create a detailed, actionable plan. Output the plan only; no preface or headings; no surrounding quotes for:';
      default:
        return 'Analyze and provide insights. Output only the insight content; no preface or headings; no surrounding quotes about:';
    }
  }

  private getCommandType(command: SlashCommand): LifelineEntry['type'] {
    switch (command) {
      case 'research':
        return 'research';
      case 'expand':
        return 'expansion';
      case 'clarify':
        return 'clarification';
      case 'plan':
        return 'plan';
      default:
        return 'suggestion';
    }
  }

  private async performClaudeWebSearch(query: string): Promise<string> {
    try {
      const response = await this.client.messages.create({
        model: process.env.NEXT_PUBLIC_ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022',
        max_tokens: 1000,
        messages: [{
          role: 'user',
          content: `Search the web for: "${query}"

IMPORTANT INSTRUCTIONS:
- Perform an actual web search to find current, relevant information
- Focus on finding direct shopping links, store websites, or product pages
- Format your response as a simple bulleted list with clickable links
- Include only the most relevant and useful links
- Keep each link description brief and helpful
- Do not include generic advice or templates
- Example format:
  • [Store Name - Product](https://example.com/product) - Brief description
  • [Another Store](https://example2.com) - Brief description

Please provide real, working links for: ${query}`
        }]
      });

      const content = response.content[0];
      if (content.type === 'text') {
        return cleanAIText(content.text);
      }
      
      return `I couldn't find specific web search results for "${query}" at this time.`;
    } catch (error) {
      console.error('Claude web search failed:', error);
      throw error;
    }
  }
}

export class AIProcessor {
  private provider: AIProvider;

  constructor(preferredProvider?: 'openai' | 'anthropic') {
    const pickPreferred = (): 'openai' | 'anthropic' => {
      if (preferredProvider) return preferredProvider;
      try {
        if (typeof window !== 'undefined') {
          const p = window.localStorage?.getItem('aiProvider');
          if (p === 'anthropic' || p === 'openai') return p;
        }
      } catch {}
      const envPref = process.env.NEXT_PUBLIC_DEFAULT_AI_PROVIDER;
      if (envPref === 'anthropic' || envPref === 'openai') return envPref;
      // Prefer Anthropic if key available, else OpenAI
      if (process.env.NEXT_PUBLIC_ANTHROPIC_API_KEY) return 'anthropic';
      return 'openai';
    };

    const chosen = pickPreferred();
    // Resolve keys from env or localStorage (dev convenience)
    let anthKey = process.env.NEXT_PUBLIC_ANTHROPIC_API_KEY || '';
    let openKey = process.env.NEXT_PUBLIC_OPENAI_API_KEY || '';
    try {
      if (typeof window !== 'undefined') {
        if (!anthKey) anthKey = window.localStorage?.getItem('anthropicKey') || '';
        if (!openKey) openKey = window.localStorage?.getItem('openaiKey') || '';
      }
    } catch {}

    if (chosen === 'anthropic' && anthKey) {
      this.provider = new AnthropicProvider(anthKey);
    } else if (chosen === 'openai' && openKey) {
      this.provider = new OpenAIProvider(openKey);
    } else if (anthKey) {
      this.provider = new AnthropicProvider(anthKey);
    } else if (openKey) {
      this.provider = new OpenAIProvider(openKey);
    } else {
      throw new Error('No AI provider configured. Please set API keys in environment variables.');
    }
  }

  async processNote(note: Note): Promise<LifelineEntry[]> {
    return this.provider.processNote(note);
  }

  async executeCommand(command: SlashCommand, note: Note): Promise<LifelineEntry> {
    return this.provider.executeCommand(command, note);
  }
}
