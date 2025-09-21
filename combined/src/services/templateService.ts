import OpenAI from 'openai'

export interface DocumentTemplate {
  id: string
  name: string
  description: string
  category: string
  content: string
  variables: TemplateVariable[]
  tags: string[]
}

export interface TemplateVariable {
  name: string
  type: 'text' | 'number' | 'date' | 'select' | 'multiline'
  description: string
  required: boolean
  options?: string[] // for select type
  defaultValue?: string
}

export class TemplateGenerationService {
  private openai: OpenAI

  constructor(apiKey: string) {
    this.openai = new OpenAI({
      apiKey,
      dangerouslyAllowBrowser: true
    })
  }

  async generateTemplate(
    description: string, 
    type: 'business' | 'academic' | 'creative' | 'personal' | 'technical'
  ): Promise<DocumentTemplate> {
    const prompt = `Create a document template based on this description: "${description}"

Template type: ${type}

Generate a comprehensive template with:
1. Structured content with placeholder variables
2. Clear sections and formatting
3. Variables for customization
4. Professional tone appropriate for the type

Format the response as JSON:
{
  "name": "Template name",
  "description": "What this template is for",
  "category": "business|academic|creative|personal|technical",
  "content": "Template content with {{variableName}} placeholders",
  "variables": [
    {
      "name": "variableName",
      "type": "text|number|date|select|multiline",
      "description": "What this variable represents",
      "required": true,
      "options": ["option1", "option2"] // only for select type
    }
  ],
  "tags": ["tag1", "tag2"]
}`

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: 'You are a template designer. Create professional, useful document templates.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.4,
        max_tokens: 2000
      })

      const content = response.choices[0]?.message?.content
      if (content) {
        try {
          const parsed = JSON.parse(content)
          return {
            id: crypto.randomUUID(),
            ...parsed
          }
        } catch (parseError) {
          console.error('Failed to parse template JSON:', parseError)
          // Fallback template
          return this.createFallbackTemplate(description, type)
        }
      }

      throw new Error('No template generated')
    } catch (error) {
      console.error('Template generation failed:', error)
      throw error
    }
  }

  private createFallbackTemplate(description: string, type: string): DocumentTemplate {
    return {
      id: crypto.randomUUID(),
      name: `${type} Template`,
      description,
      category: type,
      content: `# {{title}}

## Overview
{{overview}}

## Details
{{details}}

## Next Steps
{{nextSteps}}`,
      variables: [
        { name: 'title', type: 'text', description: 'Document title', required: true },
        { name: 'overview', type: 'multiline', description: 'Brief overview', required: true },
        { name: 'details', type: 'multiline', description: 'Detailed content', required: false },
        { name: 'nextSteps', type: 'multiline', description: 'Next steps or actions', required: false }
      ],
      tags: [type]
    }
  }

  async getBuiltInTemplates(): Promise<DocumentTemplate[]> {
    return [
      {
        id: 'meeting-notes',
        name: 'Meeting Notes',
        description: 'Professional meeting notes template',
        category: 'business',
        content: `# {{meetingTitle}} - {{date}}

**Attendees:** {{attendees}}
**Duration:** {{duration}}
**Location:** {{location}}

## Agenda
{{agenda}}

## Discussion Points
{{discussionPoints}}

## Decisions Made
{{decisions}}

## Action Items
{{actionItems}}

## Next Meeting
**Date:** {{nextMeetingDate}}
**Topics:** {{nextMeetingTopics}}`,
        variables: [
          { name: 'meetingTitle', type: 'text', description: 'Meeting title', required: true },
          { name: 'date', type: 'date', description: 'Meeting date', required: true },
          { name: 'attendees', type: 'text', description: 'List of attendees', required: true },
          { name: 'duration', type: 'text', description: 'Meeting duration', required: false },
          { name: 'location', type: 'text', description: 'Meeting location', required: false },
          { name: 'agenda', type: 'multiline', description: 'Meeting agenda', required: true },
          { name: 'discussionPoints', type: 'multiline', description: 'Key discussion points', required: true },
          { name: 'decisions', type: 'multiline', description: 'Decisions made', required: false },
          { name: 'actionItems', type: 'multiline', description: 'Action items with owners', required: false },
          { name: 'nextMeetingDate', type: 'date', description: 'Next meeting date', required: false },
          { name: 'nextMeetingTopics', type: 'multiline', description: 'Next meeting topics', required: false }
        ],
        tags: ['business', 'meetings', 'productivity']
      },
      {
        id: 'project-proposal',
        name: 'Project Proposal',
        description: 'Comprehensive project proposal template',
        category: 'business',
        content: `# {{projectName}} - Project Proposal

## Executive Summary
{{executiveSummary}}

## Problem Statement
{{problemStatement}}

## Proposed Solution
{{proposedSolution}}

## Objectives
{{objectives}}

## Scope of Work
### In Scope
{{inScope}}

### Out of Scope
{{outScope}}

## Timeline
{{timeline}}

## Budget
{{budget}}

## Resources Required
{{resources}}

## Risk Assessment
{{risks}}

## Success Metrics
{{successMetrics}}

## Conclusion
{{conclusion}}`,
        variables: [
          { name: 'projectName', type: 'text', description: 'Project name', required: true },
          { name: 'executiveSummary', type: 'multiline', description: 'Executive summary', required: true },
          { name: 'problemStatement', type: 'multiline', description: 'Problem being solved', required: true },
          { name: 'proposedSolution', type: 'multiline', description: 'Proposed solution', required: true },
          { name: 'objectives', type: 'multiline', description: 'Project objectives', required: true },
          { name: 'inScope', type: 'multiline', description: 'What\'s included', required: true },
          { name: 'outScope', type: 'multiline', description: 'What\'s not included', required: false },
          { name: 'timeline', type: 'multiline', description: 'Project timeline', required: true },
          { name: 'budget', type: 'multiline', description: 'Budget breakdown', required: true },
          { name: 'resources', type: 'multiline', description: 'Required resources', required: true },
          { name: 'risks', type: 'multiline', description: 'Identified risks', required: true },
          { name: 'successMetrics', type: 'multiline', description: 'How success will be measured', required: true },
          { name: 'conclusion', type: 'multiline', description: 'Conclusion and next steps', required: false }
        ],
        tags: ['business', 'project', 'proposal']
      },
      {
        id: 'research-paper',
        name: 'Research Paper',
        description: 'Academic research paper template',
        category: 'academic',
        content: `# {{paperTitle}}

**Author:** {{author}}
**Institution:** {{institution}}
**Date:** {{date}}

## Abstract
{{abstract}}

## 1. Introduction
{{introduction}}

## 2. Literature Review
{{literatureReview}}

## 3. Methodology
{{methodology}}

## 4. Results
{{results}}

## 5. Discussion
{{discussion}}

## 6. Conclusion
{{conclusion}}

## 7. References
{{references}}

## Appendices
{{appendices}}`,
        variables: [
          { name: 'paperTitle', type: 'text', description: 'Paper title', required: true },
          { name: 'author', type: 'text', description: 'Author name', required: true },
          { name: 'institution', type: 'text', description: 'Academic institution', required: false },
          { name: 'date', type: 'date', description: 'Publication date', required: true },
          { name: 'abstract', type: 'multiline', description: 'Paper abstract', required: true },
          { name: 'introduction', type: 'multiline', description: 'Introduction section', required: true },
          { name: 'literatureReview', type: 'multiline', description: 'Literature review', required: true },
          { name: 'methodology', type: 'multiline', description: 'Research methodology', required: true },
          { name: 'results', type: 'multiline', description: 'Research results', required: true },
          { name: 'discussion', type: 'multiline', description: 'Discussion of results', required: true },
          { name: 'conclusion', type: 'multiline', description: 'Conclusion', required: true },
          { name: 'references', type: 'multiline', description: 'References list', required: true },
          { name: 'appendices', type: 'multiline', description: 'Additional appendices', required: false }
        ],
        tags: ['academic', 'research', 'paper']
      }
    ]
  }

  async fillTemplate(template: DocumentTemplate, values: Record<string, any>): Promise<string> {
    let content = template.content
    
    // Replace template variables
    template.variables.forEach(variable => {
      const value = values[variable.name] || variable.defaultValue || ''
      const regex = new RegExp(`{{${variable.name}}}`, 'g')
      content = content.replace(regex, value)
    })

    return content
  }

  async suggestTemplates(content: string): Promise<DocumentTemplate[]> {
    const prompt = `Based on this content: "${content}"

Suggest 3-5 relevant document templates that would be helpful for organizing or expanding this content. Consider the content type, purpose, and structure.

Return template suggestions as JSON array with:
{
  "name": "Template name",
  "description": "Why this template would be useful",
  "category": "business|academic|creative|personal|technical",
  "relevanceScore": 0.8
}`

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          { role: 'system', content: 'You are a document organization assistant. Suggest relevant templates.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.4,
        max_tokens: 800
      })

      const content_result = response.choices[0]?.message?.content
      if (content_result) {
        try {
          return JSON.parse(content_result).map((t: any) => ({
            id: crypto.randomUUID(),
            variables: [],
            tags: [],
            ...t,
            content: ''
          }))
        } catch {
          return []
        }
      }
      return []
    } catch (error) {
      console.error('Template suggestion failed:', error)
      return []
    }
  }
}