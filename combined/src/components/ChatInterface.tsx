import { useState, useRef, useEffect } from 'react'
import { Send, Paperclip, Search, Globe, ArrowUp } from 'lucide-react'
import { useStore } from '../lib/store'

export default function ChatInterface() {
  const { 
    chatMessages, 
    addChatMessage, 
    settings,
    isProcessing,
    setProcessing
  } = useStore()
  
  const [input, setInput] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(scrollToBottom, [chatMessages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isProcessing) return

    const userMessage = input.trim()
    setInput('')
    
    // Add user message
    addChatMessage({
      role: 'user',
      content: userMessage
    })

    try {
      setProcessing(true)
      
      // Use real AI integration
      const { initializeAI } = await import('../lib/ai')
      const Anthropic = (await import('@anthropic-ai/sdk')).default
      
      if (settings.anthropicApiKey) {
        const anthropic = new Anthropic({
          apiKey: settings.anthropicApiKey,
          dangerouslyAllowBrowser: true
        })
        
        const response = await anthropic.messages.create({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 500,
          temperature: 0.7,
          system: `You are an intelligent writing assistant integrated into a note-taking app. You have access to the user's notes and can provide contextually appropriate responses.

Be helpful, specific, and conversational. Avoid generic responses. If the user asks about creative topics, provide creative suggestions. If they ask about planning, provide practical planning advice. Match your response style to their question type.`,
          messages: [
            {
              role: 'user',
              content: userMessage
            }
          ]
        })
        
        const aiResponse = response.content[0]?.type === 'text' ? response.content[0].text : 'I apologize, but I encountered an error processing your request.'
        
        addChatMessage({
          role: 'ai',
          content: aiResponse
        })
      } else {
        addChatMessage({
          role: 'ai',
          content: 'Please configure your Anthropic API key in Settings to enable AI chat functionality.'
        })
      }
    } catch (error) {
      console.error('Chat AI error:', error)
      addChatMessage({
        role: 'ai',
        content: 'I apologize, but I encountered an error processing your request. Please try again.'
      })
    } finally {
      setProcessing(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* Header */}
      <div className="h-14 border-b border-border flex items-center px-6">
        <h1 className="text-lg font-medium">Notion AI</h1>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-3xl">
          {chatMessages.length === 0 ? (
            <>
              {/* Welcome Screen */}
              <div className="flex justify-center mb-4">
                <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8">
                    <path d="M22 12h-4l-3 9L9 3l-3 9H2"></path>
                  </svg>
                </div>
              </div>
              
              <h2 className="text-xl font-medium text-center mb-6">How can I help you today?</h2>
            </>
          ) : (
            /* Chat Messages */
            <div className="flex-1 space-y-4 mb-6">
              {chatMessages.map((message) => (
                <div
                  key={message.id}
                  className={`chat-message ${message.role}`}
                >
                  <div className="text-sm font-medium mb-1">
                    {message.role === 'user' ? 'You' : 'AI'}
                  </div>
                  <div className="text-sm whitespace-pre-wrap">
                    {message.content}
                  </div>
                  <div className="text-xs text-muted-foreground mt-2">
                    {message.timestamp.toLocaleTimeString()}
                  </div>
                </div>
              ))}
              {isProcessing && (
                <div className="chat-message ai">
                  <div className="text-sm font-medium mb-1">AI</div>
                  <div className="text-sm">
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
          
          {/* Input Area */}
          <form onSubmit={handleSubmit} className="border border-border rounded-lg p-4">
            <div className="mb-2">
              <button 
                type="button"
                className="text-sm text-muted-foreground flex items-center hover:text-foreground"
              >
                <Paperclip className="w-4 h-4 mr-2" />
                Add context
              </button>
            </div>
            
            <div className="relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask, search, or make anything..."
                className="w-full border-none outline-none text-foreground placeholder-muted-foreground resize-none"
                rows={1}
                style={{ 
                  minHeight: '24px',
                  maxHeight: '120px'
                }}
                onInput={(e) => {
                  const target = e.target as HTMLTextAreaElement
                  target.style.height = 'auto'
                  target.style.height = target.scrollHeight + 'px'
                }}
              />
            </div>
            
            <div className="flex items-center justify-between mt-4">
              <div className="flex space-x-4">
                <button 
                  type="button"
                  className="flex items-center text-sm text-muted-foreground hover:text-foreground"
                >
                  <Paperclip className="w-4 h-4 mr-2" />
                  Auto
                </button>
                <button 
                  type="button"
                  className="flex items-center text-sm text-muted-foreground hover:text-foreground"
                >
                  <Search className="w-4 h-4 mr-2" />
                  Research
                </button>
                <button 
                  type="button"
                  className="flex items-center text-sm text-muted-foreground hover:text-foreground"
                >
                  <Globe className="w-4 h-4 mr-2" />
                  All sources
                </button>
              </div>
              <button
                type="submit"
                disabled={!input.trim() || isProcessing}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-muted-foreground hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            </div>
          </form>
          
          {chatMessages.length === 0 && (
            <>
              {/* Apps Integration */}
              <div className="flex items-center justify-between mb-6 mt-6">
                <span className="text-sm text-muted-foreground">Get better answers from your apps</span>
                <div className="flex space-x-2">
                  {/* App icons placeholder */}
                  <div className="w-7 h-7 rounded-full bg-gray-100 dark:bg-gray-800"></div>
                  <div className="w-7 h-7 rounded-full bg-gray-100 dark:bg-gray-800"></div>
                  <div className="w-7 h-7 rounded-full bg-gray-100 dark:bg-gray-800"></div>
                  <div className="w-7 h-7 rounded-full bg-gray-100 dark:bg-gray-800"></div>
                </div>
              </div>
              
              {/* Suggestion Buttons */}
              <div className="flex flex-wrap gap-2">
                <button 
                  onClick={() => setInput("Summarize my current projects")}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-foreground rounded-md text-sm hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                >
                  Summarize my current projects
                </button>
                <button 
                  onClick={() => setInput("Create a task tracker")}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-foreground rounded-md text-sm hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                >
                  Create a task tracker
                </button>
                <button 
                  onClick={() => setInput("Draft a project plan")}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-foreground rounded-md text-sm hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                >
                  Draft a project plan
                </button>
                <button 
                  onClick={() => setInput("Help me plan a trip")}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-foreground rounded-md text-sm hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                >
                  Help me plan a trip
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}