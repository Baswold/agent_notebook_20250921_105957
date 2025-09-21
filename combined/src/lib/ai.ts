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

// Web search integration (placeholder for now)
export async function searchWeb(query: string): Promise<any[]> {
  // TODO: Implement web search API integration
  console.log('Web search for:', query)
  return []
}

// Image generation (placeholder for now)
export async function generateImage(prompt: string): Promise<string | null> {
  // TODO: Implement image generation API
  console.log('Generate image for:', prompt)
  return null
}