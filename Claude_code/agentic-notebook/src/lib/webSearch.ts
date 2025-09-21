interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

interface WebSearchProvider {
  search(query: string): Promise<SearchResult[]>;
}

// DuckDuckGo Instant Answer API (free, no API key required)
class DuckDuckGoProvider implements WebSearchProvider {
  async search(query: string): Promise<SearchResult[]> {
    try {
      // Use DuckDuckGo's instant answer API
      const response = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`);
      const data = await response.json();
      
      const results: SearchResult[] = [];
      
      // Add instant answer if available
      if (data.Abstract) {
        results.push({
          title: data.Heading || 'Instant Answer',
          url: data.AbstractURL || '#',
          snippet: data.Abstract,
          source: data.AbstractSource || 'DuckDuckGo'
        });
      }
      
      // Add related topics
      if (data.RelatedTopics) {
        data.RelatedTopics.slice(0, 3).forEach((topic: any) => {
          if (topic.Text) {
            results.push({
              title: topic.Text.split(' - ')[0] || 'Related',
              url: topic.FirstURL || '#',
              snippet: topic.Text,
              source: 'DuckDuckGo'
            });
          }
        });
      }
      
      return results;
    } catch (error) {
      console.error('DuckDuckGo search failed:', error);
      return [];
    }
  }
}

// SerpAPI provider (requires API key but provides better results)
class SerpApiProvider implements WebSearchProvider {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async search(query: string): Promise<SearchResult[]> {
    try {
      const response = await fetch(`https://serpapi.com/search.json?q=${encodeURIComponent(query)}&api_key=${this.apiKey}`);
      const data = await response.json();
      
      const results: SearchResult[] = [];
      
      if (data.organic_results) {
        data.organic_results.slice(0, 5).forEach((result: any) => {
          results.push({
            title: result.title || 'No title',
            url: result.link || '#',
            snippet: result.snippet || 'No description available',
            source: result.source || 'Web'
          });
        });
      }
      
      return results;
    } catch (error) {
      console.error('SerpAPI search failed:', error);
      return [];
    }
  }
}

// Fallback provider that generates contextual suggestions
class FallbackProvider implements WebSearchProvider {
  async search(query: string): Promise<SearchResult[]> {
    const lowerQuery = query.toLowerCase();
    const results: SearchResult[] = [];
    
    // Generate contextual suggestions based on query
    if (lowerQuery.includes('woolworths') || lowerQuery.includes('wollies')) {
      results.push(
        {
          title: 'Woolworths Online - Fresh Food People',
          url: 'https://www.woolworths.com.au',
          snippet: 'Shop online at Woolworths for groceries, fresh food, and everyday essentials. Free delivery available.',
          source: 'Woolworths'
        },
        {
          title: 'Woolworths Weekly Specials',
          url: 'https://www.woolworths.com.au/shop/catalogue',
          snippet: 'Check out this week\'s specials and save on your favorite products.',
          source: 'Woolworths'
        },
        {
          title: 'Woolworths Store Locator',
          url: 'https://www.woolworths.com.au/shop/storelocator',
          snippet: 'Find your nearest Woolworths store and check opening hours.',
          source: 'Woolworths'
        }
      );
    } else if (lowerQuery.includes('food') || lowerQuery.includes('grocery') || lowerQuery.includes('yummy')) {
      results.push(
        {
          title: 'Recipe Ideas and Meal Planning',
          url: 'https://www.taste.com.au',
          snippet: 'Discover delicious recipes and meal planning ideas for every occasion.',
          source: 'Taste.com.au'
        },
        {
          title: 'Grocery Shopping Tips',
          url: '#',
          snippet: 'Smart tips for grocery shopping: make a list, check specials, shop seasonal produce for better prices and freshness.',
          source: 'Shopping Tips'
        }
      );
    } else if (lowerQuery.includes('buy') || lowerQuery.includes('shopping') || lowerQuery.includes('where to buy')) {
      // Extract the item being searched for
      const itemMatch = lowerQuery.match(/(?:buy|where to buy|shopping for)\s+(.+?)$/);
      const item = itemMatch ? itemMatch[1].trim() : 'items';
      
      results.push(
        {
          title: `Amazon - ${item.charAt(0).toUpperCase() + item.slice(1)}`,
          url: `https://www.amazon.com/s?k=${encodeURIComponent(item)}`,
          snippet: `Find ${item} on Amazon with fast delivery and competitive prices. Browse customer reviews and ratings.`,
          source: 'Amazon'
        },
        {
          title: `eBay - ${item.charAt(0).toUpperCase() + item.slice(1)}`,
          url: `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(item)}`,
          snippet: `Shop for ${item} on eBay. Find new and used options with auctions and Buy It Now prices.`,
          source: 'eBay'
        },
        {
          title: 'Local Stores & Shopping Centers',
          url: `https://www.google.com/maps/search/${encodeURIComponent(item + ' store near me')}`,
          snippet: `Find local stores that sell ${item} near your location. Compare prices and availability.`,
          source: 'Google Maps'
        }
      );
    }
    
    // Add general search suggestions if no specific matches
    if (results.length === 0) {
      results.push({
        title: `Search results for "${query}"`,
        url: `https://www.google.com/search?q=${encodeURIComponent(query)}`,
        snippet: 'Click to search the web for this topic.',
        source: 'Web Search'
      });
    }
    
    return results;
  }
}

export class WebSearchService {
  private provider: WebSearchProvider;

  constructor() {
    // Try to use the best available provider
    const serpApiKey = process.env.NEXT_PUBLIC_SERP_API_KEY || localStorage.getItem('serp_api_key');
    
    if (serpApiKey) {
      this.provider = new SerpApiProvider(serpApiKey);
    } else {
      // Use DuckDuckGo as primary, fallback as secondary
      this.provider = new DuckDuckGoProvider();
    }
  }

  async search(query: string): Promise<SearchResult[]> {
    try {
      const results = await this.provider.search(query);
      
      // If no results from primary provider, use fallback
      if (results.length === 0) {
        const fallback = new FallbackProvider();
        return await fallback.search(query);
      }
      
      return results;
    } catch (error) {
      console.error('Web search failed:', error);
      
      // Always fall back to contextual suggestions
      const fallback = new FallbackProvider();
      return await fallback.search(query);
    }
  }

  async searchAndFormat(query: string): Promise<string> {
    const results = await this.search(query);
    
    if (results.length === 0) {
      return `I couldn't find specific web results for "${query}", but here are some general suggestions that might help.`;
    }
    
    let formatted = `Here's what I found about "${query}":\n\n`;
    
    results.forEach((result, index) => {
      formatted += `**${index + 1}. [${result.title}](${result.url})**\n`;
      formatted += `${result.snippet}\n`;
      if (result.source) {
        formatted += `*Source: ${result.source}*\n\n`;
      } else {
        formatted += '\n';
      }
    });
    
    formatted += '*Click on the links above to visit the websites for more detailed information.*';
    
    return formatted;
  }
}

// Global web search instance
let webSearchInstance: WebSearchService | null = null;

export function getWebSearchService(): WebSearchService {
  if (typeof window === 'undefined') {
    // Server-side: return a mock instance
    return {
      search: async () => [],
      searchAndFormat: async (query: string) => `Search results for "${query}" (server-side mock)`
    } as WebSearchService;
  }

  if (!webSearchInstance) {
    webSearchInstance = new WebSearchService();
  }
  return webSearchInstance;
}