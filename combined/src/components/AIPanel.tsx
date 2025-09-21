import { CheckCircle, XCircle, Brain, Lightbulb, Search, Target, Sparkles } from 'lucide-react'
import { useStore } from '../lib/store'

export default function AIPanel() {
  const { 
    suggestions, 
    activeNoteId, 
    acceptSuggestion, 
    dismissSuggestion,
    isProcessing
  } = useStore()

  const activeSuggestions = suggestions
    .filter(s => s.noteId === activeNoteId && !s.accepted)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

  const getIcon = (type: string) => {
    switch (type) {
      case 'research':
        return <Search className="w-4 h-4" />
      case 'planning':
        return <Target className="w-4 h-4" />
      case 'creative':
        return <Sparkles className="w-4 h-4" />
      case 'clarify':
        return <Lightbulb className="w-4 h-4" />
      default:
        return <Brain className="w-4 h-4" />
    }
  }

  const getSuggestionClass = (type: string) => {
    switch (type) {
      case 'research':
        return 'ai-suggestion research'
      case 'planning':
        return 'ai-suggestion planning'
      case 'creative':
        return 'ai-suggestion creative'
      case 'clarify':
        return 'ai-suggestion'
      default:
        return 'ai-suggestion'
    }
  }

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center space-x-2">
          <Brain className="w-5 h-5" />
          <h3 className="font-medium">AI Assistant</h3>
          {isProcessing && (
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeSuggestions.length === 0 && !isProcessing && (
          <div className="p-4 text-center">
            <div className="text-4xl mb-2">🤖</div>
            <p className="text-sm text-muted-foreground">
              Start writing to get AI suggestions
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              The AI will analyze your content and provide contextual help
            </p>
          </div>
        )}

        {isProcessing && (
          <div className="p-4">
            <div className="ai-suggestion">
              <div className="flex items-center space-x-2 mb-2">
                <Brain className="w-4 h-4 animate-pulse" />
                <span className="text-sm font-medium">Analyzing...</span>
              </div>
              <p className="text-sm text-muted-foreground">
                AI is thinking about your content...
              </p>
            </div>
          </div>
        )}

        <div className="p-4 space-y-3">
          {activeSuggestions.map((suggestion) => (
            <div key={suggestion.id} className={getSuggestionClass(suggestion.type)}>
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center space-x-2">
                  {getIcon(suggestion.type)}
                  <span className="text-sm font-medium capitalize">
                    {suggestion.type}
                  </span>
                </div>
                <div className="flex space-x-1">
                  <button
                    onClick={() => acceptSuggestion(suggestion.id)}
                    className="p-1 hover:bg-green-100 dark:hover:bg-green-900 rounded"
                    title="Accept suggestion"
                  >
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  </button>
                  <button
                    onClick={() => dismissSuggestion(suggestion.id)}
                    className="p-1 hover:bg-red-100 dark:hover:bg-red-900 rounded"
                    title="Dismiss suggestion"
                  >
                    <XCircle className="w-4 h-4 text-red-600" />
                  </button>
                </div>
              </div>
              
              <div className="text-sm">
                {suggestion.content}
              </div>
              
              <div className="text-xs text-muted-foreground mt-2">
                {new Date(suggestion.createdAt).toLocaleTimeString()}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-border">
        <div className="text-xs text-muted-foreground">
          AI suggestions are contextually generated based on your writing style and content type.
        </div>
      </div>
    </div>
  )
}