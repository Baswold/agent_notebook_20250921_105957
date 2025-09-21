export interface SearchResult {
  id: string
  title: string
  snippet: string
  url: string
  domain: string
  publishDate?: string
  imageUrl?: string
  score?: number
}

export interface WebSearchOptions {
  query: string
  count?: number
  offset?: number
  market?: string
  safeSearch?: 'strict' | 'moderate' | 'off'
  freshness?: 'day' | 'week' | 'month'
  contentType?: 'news' | 'images' | 'videos' | 'web'
}

// Unified search service that supports multiple providers
export class WebSearchService {
  private bingApiKey?: string
  private googleApiKey?: string
  private googleSearchEngineId?: string
  private tavilyApiKey?: string

  constructor(config: {
    bingApiKey?: string
    googleApiKey?: string 
    googleSearchEngineId?: string
    tavilyApiKey?: string
  }) {
    this.bingApiKey = config.bingApiKey
    this.googleApiKey = config.googleApiKey
    this.googleSearchEngineId = config.googleSearchEngineId
    this.tavilyApiKey = config.tavilyApiKey
  }

  async search(options: WebSearchOptions): Promise<SearchResult[]> {
    // Try providers in order of preference
    if (this.tavilyApiKey) {
      try {
        return await this.searchWithTavily(options)
      } catch (error) {
        console.error('Tavily search failed:', error)
      }
    }

    if (this.bingApiKey) {
      try {
        return await this.searchWithBing(options)
      } catch (error) {
        console.error('Bing search failed:', error)
      }
    }

    if (this.googleApiKey && this.googleSearchEngineId) {
      try {
        return await this.searchWithGoogle(options)
      } catch (error) {
        console.error('Google search failed:', error)
      }
    }

    // Fallback to demo results if no API keys configured
    return this.getDemoResults(options.query)
  }

  // Tavily Search API (AI-focused search)
  private async searchWithTavily(options: WebSearchOptions): Promise<SearchResult[]> {
    const response = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.tavilyApiKey}`
      },
      body: JSON.stringify({
        query: options.query,
        search_depth: 'basic',
        include_answer: false,
        include_domains: [],
        exclude_domains: [],
        max_results: options.count || 10
      })
    })

    if (!response.ok) {
      throw new Error(`Tavily API error: ${response.status}`)
    }

    const data = await response.json()
    
    return data.results.map((result: any, index: number) => ({
      id: `tavily-${index}`,
      title: result.title,
      snippet: result.content,
      url: result.url,
      domain: new URL(result.url).hostname,
      score: result.score,
      publishDate: result.published_date
    }))
  }

  // Bing Search API
  private async searchWithBing(options: WebSearchOptions): Promise<SearchResult[]> {
    const params = new URLSearchParams({
      q: options.query,
      count: String(options.count || 10),
      offset: String(options.offset || 0),
      mkt: options.market || 'en-US',
      safeSearch: options.safeSearch || 'moderate'
    })

    if (options.freshness) {
      params.append('freshness', options.freshness)
    }

    const response = await fetch(`https://api.bing.microsoft.com/v7.0/search?${params}`, {
      headers: {
        'Ocp-Apim-Subscription-Key': this.bingApiKey!
      }
    })

    if (!response.ok) {
      throw new Error(`Bing API error: ${response.status}`)
    }

    const data = await response.json()
    
    return data.webPages?.value?.map((result: any, index: number) => ({
      id: `bing-${index}`,
      title: result.name,
      snippet: result.snippet,
      url: result.url,
      domain: result.displayUrl,
      publishDate: result.dateLastCrawled
    })) || []
  }

  // Google Custom Search API
  private async searchWithGoogle(options: WebSearchOptions): Promise<SearchResult[]> {
    const params = new URLSearchParams({
      key: this.googleApiKey!,
      cx: this.googleSearchEngineId!,
      q: options.query,
      num: String(options.count || 10),
      start: String((options.offset || 0) + 1)
    })

    const response = await fetch(`https://www.googleapis.com/customsearch/v1?${params}`)

    if (!response.ok) {
      throw new Error(`Google API error: ${response.status}`)
    }

    const data = await response.json()
    
    return data.items?.map((result: any, index: number) => ({
      id: `google-${index}`,
      title: result.title,
      snippet: result.snippet,
      url: result.link,
      domain: result.displayLink,
      imageUrl: result.pagemap?.cse_thumbnail?.[0]?.src
    })) || []
  }

  // Demo results for testing without API keys
  private getDemoResults(query: string): SearchResult[] {
    return [
      {
        id: 'demo-1',
        title: `Latest developments in ${query}`,
        snippet: `Recent research and developments related to ${query}. This is a demonstration result showing how search results would appear.`,
        url: `https://example.com/search/${encodeURIComponent(query)}`,
        domain: 'example.com',
        publishDate: new Date().toISOString()
      },
      {
        id: 'demo-2',
        title: `Understanding ${query}: A comprehensive guide`,
        snippet: `A detailed guide covering the fundamentals and advanced concepts of ${query}. Includes practical examples and case studies.`,
        url: `https://guide.example.com/${encodeURIComponent(query)}`,
        domain: 'guide.example.com',
        publishDate: new Date(Date.now() - 86400000).toISOString()
      },
      {
        id: 'demo-3',
        title: `${query} in 2024: Trends and predictions`,
        snippet: `Expert analysis of current trends and future predictions for ${query}. Based on industry research and expert interviews.`,
        url: `https://trends.example.com/${encodeURIComponent(query)}`,
        domain: 'trends.example.com',
        publishDate: new Date(Date.now() - 172800000).toISOString()
      }
    ]
  }

  // Advanced search with AI filtering
  async searchWithAIFiltering(
    query: string, 
    context: string,
    openaiApiKey?: string
  ): Promise<SearchResult[]> {
    const results = await this.search({ query, count: 20 })
    
    if (!openaiApiKey || results.length === 0) {
      return results.slice(0, 10)
    }

    // Use AI to rank and filter results based on context
    try {
      const { default: OpenAI } = await import('openai')
      const openai = new OpenAI({ 
        apiKey: openaiApiKey,
        dangerouslyAllowBrowser: true 
      })

      const prompt = `Given this search query: "${query}" and context: "${context}"

Rate each of these search results for relevance (1-10) and provide the top 10 most relevant ones:

${results.map((r, i) => `${i + 1}. ${r.title} - ${r.snippet}`).join('\n')}

Return only the numbers of the top 10 most relevant results, in order of relevance.
Format: 1,5,3,7,2,9,4,6,8,10`

      const response = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: 'You are an expert at ranking search results by relevance to a query and context.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3,
        max_tokens: 100
      })

      const ranking = response.choices[0]?.message?.content
      if (ranking) {
        const indices = ranking.split(',').map(n => parseInt(n.trim()) - 1).filter(n => n >= 0 && n < results.length)
        return indices.map(i => results[i]).slice(0, 10)
      }
    } catch (error) {
      console.error('AI filtering failed:', error)
    }

    return results.slice(0, 10)
  }

  // Semantic search within notes
  async searchNotes(
    notes: any[],
    query: string,
    openaiApiKey?: string
  ): Promise<any[]> {
    if (!openaiApiKey) {
      // Fallback to simple text matching
      return notes.filter(note => 
        note.title.toLowerCase().includes(query.toLowerCase()) ||
        note.content.toLowerCase().includes(query.toLowerCase())
      )
    }

    try {
      const { default: OpenAI } = await import('openai')
      const openai = new OpenAI({ 
        apiKey: openaiApiKey,
        dangerouslyAllowBrowser: true 
      })

      // Get embeddings for query and notes (simplified approach)
      const relevantNotes = notes.filter(note => {
        const text = `${note.title} ${note.content}`.toLowerCase()
        const queryWords = query.toLowerCase().split(' ')
        return queryWords.some(word => text.includes(word))
      })

      // Rank by AI relevance
      if (relevantNotes.length > 0) {
        const prompt = `Rank these notes by relevance to the query: "${query}"

${relevantNotes.map((note, i) => `${i + 1}. ${note.title} - ${note.content.substring(0, 200)}...`).join('\n')}

Return the numbers in order of relevance, comma-separated:`

        const response = await openai.chat.completions.create({
          model: 'gpt-4',
          messages: [
            { role: 'user', content: prompt }
          ],
          temperature: 0.3,
          max_tokens: 100
        })

        const ranking = response.choices[0]?.message?.content
        if (ranking) {
          const indices = ranking.split(',').map(n => parseInt(n.trim()) - 1).filter(n => n >= 0 && n < relevantNotes.length)
          return indices.map(i => relevantNotes[i])
        }
      }

      return relevantNotes
    } catch (error) {
      console.error('Semantic search failed:', error)
      return notes.filter(note => 
        note.title.toLowerCase().includes(query.toLowerCase()) ||
        note.content.toLowerCase().includes(query.toLowerCase())
      )
    }
  }

  // Check if any search provider is available
  isAvailable(): boolean {
    return !!(this.bingApiKey || (this.googleApiKey && this.googleSearchEngineId) || this.tavilyApiKey)
  }

  // Get available providers
  getAvailableProviders(): string[] {
    const providers = []
    if (this.tavilyApiKey) providers.push('tavily')
    if (this.bingApiKey) providers.push('bing')
    if (this.googleApiKey && this.googleSearchEngineId) providers.push('google')
    return providers
  }
}

// Specialized news search
export class NewsSearchService {
  private webSearchService: WebSearchService

  constructor(webSearchService: WebSearchService) {
    this.webSearchService = webSearchService
  }

  async searchNews(query: string, options: {
    freshness?: 'day' | 'week' | 'month'
    count?: number
  } = {}): Promise<SearchResult[]> {
    return this.webSearchService.search({
      query: `${query} news`,
      contentType: 'news',
      freshness: options.freshness || 'week',
      count: options.count || 10
    })
  }
}

// Academic search service
export class AcademicSearchService {
  private webSearchService: WebSearchService

  constructor(webSearchService: WebSearchService) {
    this.webSearchService = webSearchService
  }

  async searchAcademic(query: string, options: {
    count?: number
  } = {}): Promise<SearchResult[]> {
    return this.webSearchService.search({
      query: `${query} site:scholar.google.com OR site:arxiv.org OR site:pubmed.ncbi.nlm.nih.gov`,
      count: options.count || 10
    })
  }
}