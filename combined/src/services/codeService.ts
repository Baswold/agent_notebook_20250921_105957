import OpenAI from 'openai'

export class CodeGenerationService {
  private openai: OpenAI

  constructor(apiKey: string) {
    this.openai = new OpenAI({
      apiKey,
      dangerouslyAllowBrowser: true
    })
  }

  async generateCode(
    description: string, 
    language: string = 'javascript',
    framework?: string
  ): Promise<{ code: string; explanation: string }> {
    const systemPrompt = `You are an expert programmer. Generate clean, well-commented code based on the user's description.

Language: ${language}
${framework ? `Framework: ${framework}` : ''}

Provide:
1. Clean, production-ready code
2. Inline comments explaining complex logic
3. Brief explanation of how the code works

Format your response as JSON:
{
  "code": "the generated code here",
  "explanation": "brief explanation of how it works"
}`

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: description }
        ],
        temperature: 0.3,
        max_tokens: 1500
      })

      const content = response.choices[0]?.message?.content
      if (content) {
        try {
          return JSON.parse(content)
        } catch {
          // If JSON parsing fails, return raw content
          return {
            code: content,
            explanation: 'Generated code based on your description.'
          }
        }
      }

      throw new Error('No code generated')
    } catch (error) {
      console.error('Code generation failed:', error)
      throw error
    }
  }

  async explainCode(code: string, language: string = 'javascript'): Promise<string> {
    const prompt = `Explain this ${language} code in simple terms:\n\n\`\`\`${language}\n${code}\n\`\`\``

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { 
            role: 'system', 
            content: 'You are a code explainer. Explain code clearly and concisely, focusing on what it does and how it works.' 
          },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3,
        max_tokens: 800
      })

      return response.choices[0]?.message?.content || 'Could not explain code.'
    } catch (error) {
      console.error('Code explanation failed:', error)
      throw error
    }
  }

  async reviewCode(code: string, language: string = 'javascript'): Promise<{
    issues: string[]
    suggestions: string[]
    score: number
  }> {
    const prompt = `Review this ${language} code and provide:
1. Potential issues or bugs
2. Improvement suggestions  
3. Code quality score (1-10)

Code:
\`\`\`${language}
${code}
\`\`\`

Format as JSON:
{
  "issues": ["list of issues"],
  "suggestions": ["list of improvements"],
  "score": 8
}`

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: 'You are a senior code reviewer. Be thorough but constructive.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.2,
        max_tokens: 1000
      })

      const content = response.choices[0]?.message?.content
      if (content) {
        try {
          return JSON.parse(content)
        } catch {
          return {
            issues: ['Could not parse review'],
            suggestions: ['Manual review recommended'],
            score: 5
          }
        }
      }

      throw new Error('No review generated')
    } catch (error) {
      console.error('Code review failed:', error)
      throw error
    }
  }

  async generateTests(code: string, language: string = 'javascript', framework = 'jest'): Promise<string> {
    const prompt = `Generate comprehensive unit tests for this ${language} code using ${framework}:

\`\`\`${language}
${code}
\`\`\`

Include:
- Test for normal cases
- Edge cases
- Error conditions
- Mock external dependencies if needed`

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: 'Generate thorough, well-structured unit tests.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3,
        max_tokens: 1500
      })

      return response.choices[0]?.message?.content || 'Could not generate tests.'
    } catch (error) {
      console.error('Test generation failed:', error)
      throw error
    }
  }
}

export const supportedLanguages = [
  'javascript',
  'typescript',
  'python',
  'java',
  'c++',
  'c#',
  'go',
  'rust',
  'php',
  'ruby',
  'swift',
  'kotlin',
  'scala',
  'r',
  'sql',
  'html',
  'css',
  'shell'
]

export const supportedFrameworks = {
  javascript: ['react', 'vue', 'angular', 'node.js', 'express'],
  typescript: ['react', 'vue', 'angular', 'node.js', 'nest.js'],
  python: ['django', 'flask', 'fastapi', 'pandas', 'numpy'],
  java: ['spring', 'hibernate', 'junit'],
  'c#': ['.net', 'asp.net', 'entity framework'],
  go: ['gin', 'echo', 'fiber'],
  rust: ['actix', 'rocket', 'axum'],
  swift: ['swiftui', 'uikit'],
  kotlin: ['spring boot', 'android']
}