import OpenAI from "openai";

// Using gpt-5-nano for cost-effective testing as requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY || "your-api-key-here"
});

export interface AIAnalysisResult {
  suggestions: Array<{
    type: "research" | "plan" | "clarify" | "expand" | "auto";
    content: string;
    confidence: number;
    metadata?: any;
  }>;
  questions: string[];
  improvements: string[];
}

export async function analyzeNoteContent(content: string, title: string): Promise<AIAnalysisResult> {
  try {
    const prompt = `Analyze this note content and provide suggestions for improvement. Focus on identifying:

1. Areas that need research or fact-checking
2. Vague concepts that need clarification  
3. Ideas that could be expanded with more detail
4. Potential action items or plans that could be structured

Note Title: "${title}"
Note Content: "${content}"

Respond with JSON in this exact format:
{
  "suggestions": [
    {
      "type": "research|plan|clarify|expand|auto",
      "content": "specific suggestion text",
      "confidence": 0.8,
      "metadata": { "reasoning": "why this suggestion is helpful" }
    }
  ],
  "questions": ["question 1", "question 2"],
  "improvements": ["improvement 1", "improvement 2"]
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-5-nano",
      messages: [
        {
          role: "system",
          content: "You are an expert research assistant and writing coach. Analyze notes and provide thoughtful, actionable suggestions to help develop ideas further."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" }
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    return result as AIAnalysisResult;
  } catch (error) {
    console.error("Error analyzing note content:", error);
    throw new Error("Failed to analyze note content");
  }
}

export async function executeSlashCommand(command: string, content: string, selectedText?: string): Promise<string> {
  try {
    let prompt = "";
    const targetText = selectedText || content;

    switch (command) {
      case "research":
        prompt = `Research the following topic and provide key findings, statistics, and credible sources:

"${targetText}"

Provide a comprehensive research summary with:
- Key findings and insights
- Relevant statistics or data points  
- Credible sources and citations
- Related concepts to explore

Format the response as structured content that can be inserted into a note.`;
        break;

      case "plan":
        prompt = `Create a structured action plan based on this content:

"${targetText}"

Provide:
- Clear objectives
- Step-by-step action items
- Timeline considerations
- Success metrics
- Potential challenges and mitigation strategies

Format as a well-structured plan with clear sections.`;
        break;

      case "clarify":
        prompt = `Clarify and explain the following concept in simple, clear terms:

"${targetText}"

Provide:
- Clear definition or explanation
- Key components or aspects
- Real-world examples
- Common misconceptions to avoid
- How it relates to the broader context

Make it easy to understand while being comprehensive.`;
        break;

      case "expand":
        prompt = `Expand on this topic with additional details, examples, and insights:

"${targetText}"

Provide:
- Additional context and background
- Practical examples and use cases
- Related concepts and connections
- Implementation considerations
- Future implications or trends

Enhance the depth and breadth of the original content.`;
        break;

      default:
        throw new Error(`Unknown command: ${command}`);
    }

    const response = await openai.chat.completions.create({
      model: "gpt-5-nano",
      messages: [
        {
          role: "system",
          content: "You are a helpful research and writing assistant. Provide well-structured, informative responses that can be directly inserted into notes."
        },
        {
          role: "user",
          content: prompt
        }
      ]
    });

    return response.choices[0].message.content || "";
  } catch (error) {
    console.error(`Error executing command ${command}:`, error);
    throw new Error(`Failed to execute command: ${command}`);
  }
}

export async function generateNoteSummary(content: string): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5-nano",
      messages: [
        {
          role: "system",
          content: "Create a brief, engaging summary of the note content in 1-2 sentences. Focus on the main ideas and key points."
        },
        {
          role: "user",
          content: `Summarize this note content: "${content}"`
        }
      ]
    });

    return response.choices[0].message.content || "No summary available";
  } catch (error) {
    console.error("Error generating summary:", error);
    return "Error generating summary";
  }
}
