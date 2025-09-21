import OpenAI from 'openai'

export interface ImageGenerationRequest {
  prompt: string
  size: '256x256' | '512x512' | '1024x1024' | '1792x1024' | '1024x1792'
  quality: 'standard' | 'hd'
  style: 'vivid' | 'natural'
  n: number
}

export interface GeneratedImage {
  url: string
  revisedPrompt?: string
  id: string
  createdAt: Date
}

export class ImageGenerationService {
  private openai: OpenAI | null = null

  constructor(apiKey?: string) {
    if (apiKey) {
      this.openai = new OpenAI({
        apiKey,
        dangerouslyAllowBrowser: true
      })
    }
  }

  isAvailable(): boolean {
    return this.openai !== null
  }

  async generateImage(request: Partial<ImageGenerationRequest> & { prompt: string }): Promise<GeneratedImage[]> {
    if (!this.openai) {
      throw new Error('OpenAI API key required for image generation')
    }

    const {
      prompt,
      size = '1024x1024',
      quality = 'standard',
      style = 'vivid',
      n = 1
    } = request

    try {
      const response = await this.openai.images.generate({
        model: 'dall-e-3',
        prompt,
        size,
        quality,
        style,
        n
      })

      return response.data.map((image, index) => ({
        id: crypto.randomUUID(),
        url: image.url!,
        revisedPrompt: image.revised_prompt,
        createdAt: new Date()
      }))
    } catch (error) {
      console.error('Image generation failed:', error)
      throw new Error(`Image generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async generateImageFromText(text: string, context?: string): Promise<GeneratedImage | null> {
    if (!this.openai) {
      console.warn('Image generation not available - no API key')
      return null
    }

    // Create a better prompt for image generation
    const enhancedPrompt = context 
      ? `Create an image that represents: ${text}. Context: ${context}. Style: professional, clean, and visually appealing.`
      : `Create an image that represents: ${text}. Style: professional, clean, and visually appealing.`

    try {
      const images = await this.generateImage({
        prompt: enhancedPrompt,
        size: '1024x1024',
        quality: 'standard',
        style: 'vivid'
      })

      return images[0] || null
    } catch (error) {
      console.error('Auto image generation failed:', error)
      return null
    }
  }

  async enhancePrompt(userPrompt: string): Promise<string> {
    if (!this.openai) {
      return userPrompt
    }

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are an expert at creating detailed, vivid prompts for AI image generation. Enhance the user\'s prompt to be more specific, artistic, and likely to produce high-quality results.'
          },
          {
            role: 'user',
            content: `Enhance this image prompt: "${userPrompt}"`
          }
        ],
        temperature: 0.7,
        max_tokens: 200
      })

      return response.choices[0]?.message?.content || userPrompt
    } catch (error) {
      console.error('Prompt enhancement failed:', error)
      return userPrompt
    }
  }
}

// Stable Diffusion alternative (for when we add multiple providers)
export class StabilityAIService {
  private apiKey: string

  constructor(apiKey: string) {
    this.apiKey = apiKey
  }

  async generateImage(prompt: string, options: {
    width?: number
    height?: number
    samples?: number
    steps?: number
  } = {}): Promise<GeneratedImage[]> {
    const {
      width = 512,
      height = 512,
      samples = 1,
      steps = 30
    } = options

    try {
      const response = await fetch('https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          text_prompts: [{ text: prompt }],
          cfg_scale: 7,
          height,
          width,
          samples,
          steps
        })
      })

      if (!response.ok) {
        throw new Error(`Stability AI API error: ${response.status}`)
      }

      const data = await response.json()
      
      return data.artifacts.map((artifact: any, index: number) => ({
        id: crypto.randomUUID(),
        url: `data:image/png;base64,${artifact.base64}`,
        createdAt: new Date()
      }))
    } catch (error) {
      console.error('Stability AI generation failed:', error)
      throw error
    }
  }
}

// Image analysis and description service
export class ImageAnalysisService {
  private openai: OpenAI | null = null

  constructor(apiKey?: string) {
    if (apiKey) {
      this.openai = new OpenAI({
        apiKey,
        dangerouslyAllowBrowser: true
      })
    }
  }

  async describeImage(imageUrl: string, context?: string): Promise<string> {
    if (!this.openai) {
      return 'Image analysis not available - no API key configured'
    }

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4-vision-preview',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: context 
                  ? `Describe this image in the context of: ${context}`
                  : 'Describe this image in detail.'
              },
              {
                type: 'image_url',
                image_url: {
                  url: imageUrl
                }
              }
            ]
          }
        ],
        max_tokens: 500
      })

      return response.choices[0]?.message?.content || 'Could not analyze image'
    } catch (error) {
      console.error('Image analysis failed:', error)
      return 'Image analysis failed'
    }
  }

  async generateAltText(imageUrl: string): Promise<string> {
    if (!this.openai) {
      return 'Generated image'
    }

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4-vision-preview',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Generate a concise, descriptive alt text for this image suitable for accessibility.'
              },
              {
                type: 'image_url',
                image_url: {
                  url: imageUrl
                }
              }
            ]
          }
        ],
        max_tokens: 100
      })

      return response.choices[0]?.message?.content || 'Generated image'
    } catch (error) {
      console.error('Alt text generation failed:', error)
      return 'Generated image'
    }
  }
}

// Export unified image service
export class UnifiedImageService {
  private imageGen: ImageGenerationService
  private imageAnalysis: ImageAnalysisService
  private stabilityAI?: StabilityAIService

  constructor(openaiKey?: string, stabilityKey?: string) {
    this.imageGen = new ImageGenerationService(openaiKey)
    this.imageAnalysis = new ImageAnalysisService(openaiKey)
    
    if (stabilityKey) {
      this.stabilityAI = new StabilityAIService(stabilityKey)
    }
  }

  // Image generation methods
  async generateImage(prompt: string, options?: Partial<ImageGenerationRequest>): Promise<GeneratedImage[]> {
    return this.imageGen.generateImage({ prompt, ...options })
  }

  async generateFromText(text: string, context?: string): Promise<GeneratedImage | null> {
    return this.imageGen.generateImageFromText(text, context)
  }

  async enhancePrompt(prompt: string): Promise<string> {
    return this.imageGen.enhancePrompt(prompt)
  }

  // Image analysis methods
  async describeImage(imageUrl: string, context?: string): Promise<string> {
    return this.imageAnalysis.describeImage(imageUrl, context)
  }

  async generateAltText(imageUrl: string): Promise<string> {
    return this.imageAnalysis.generateAltText(imageUrl)
  }

  // Provider availability
  isDALLEAvailable(): boolean {
    return this.imageGen.isAvailable()
  }

  isStabilityAvailable(): boolean {
    return this.stabilityAI !== undefined
  }

  // Alternative generation with Stability AI
  async generateWithStability(prompt: string, options?: any): Promise<GeneratedImage[]> {
    if (!this.stabilityAI) {
      throw new Error('Stability AI not configured')
    }
    return this.stabilityAI.generateImage(prompt, options)
  }
}