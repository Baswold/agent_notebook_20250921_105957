import { useState, useEffect, useCallback } from 'react'
import { Clock, Paperclip } from 'lucide-react'
import { useStore } from '../lib/store'
import TopBar from './TopBar'
import MediaDropzone from './MediaDropzone'
import { MediaEmbed, EmbeddedMedia } from './MediaEmbed'
import { debounce } from '../lib/utils'
import { processWithAI } from '../lib/ai'

export default function MainContent() {
  const { 
    notes, 
    activeNoteId, 
    updateNote, 
    settings,
    setProcessing,
    addSuggestion
  } = useStore()
  
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [showMediaDropzone, setShowMediaDropzone] = useState(false)

  const activeNote = notes.find(n => n.id === activeNoteId)

  // Load active note content
  useEffect(() => {
    if (activeNote) {
      setTitle(activeNote.title)
      setContent(activeNote.content)
    } else {
      setTitle('')
      setContent('')
    }
  }, [activeNote])

  const handleMediaAdded = (media: EmbeddedMedia) => {
    if (!activeNoteId) return
    
    const currentAttachments = activeNote?.attachments || []
    updateNote(activeNoteId, {
      attachments: [...currentAttachments, media]
    })
    setShowMediaDropzone(false)
  }

  const handleMediaRemoved = (mediaId: string) => {
    if (!activeNoteId || !activeNote) return
    
    const updatedAttachments = activeNote.attachments?.filter(m => m.id !== mediaId) || []
    updateNote(activeNoteId, {
      attachments: updatedAttachments
    })
  }

  // Debounced save function
  const debouncedSave = useCallback(
    debounce((noteId: string, updates: { title?: string; content?: string }) => {
      updateNote(noteId, updates)
      setIsTyping(false)
      
      // Trigger AI processing if autonomous mode is enabled
      if (settings.autonomousMode && updates.content) {
        handleAIProcessing(updates.content)
      }
    }, 1000),
    [updateNote, settings.autonomousMode]
  )

  // Handle AI processing
  const handleAIProcessing = async (text: string) => {
    if (!text.trim() || !activeNoteId) return

    try {
      setProcessing(true)
      const suggestions = await processWithAI(text, settings)
      
      suggestions.forEach(suggestion => {
        addSuggestion({
          ...suggestion,
          noteId: activeNoteId,
          accepted: false
        })
      })
    } catch (error) {
      console.error('AI processing error:', error)
    } finally {
      setProcessing(false)
    }
  }

  const handleTitleChange = (newTitle: string) => {
    setTitle(newTitle)
    setIsTyping(true)
    if (activeNoteId) {
      debouncedSave(activeNoteId, { title: newTitle })
    }
  }

  const handleContentChange = (newContent: string) => {
    setContent(newContent)
    setIsTyping(true)
    if (activeNoteId) {
      debouncedSave(activeNoteId, { content: newContent })
    }
  }

  // Handle slash commands
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && content.endsWith('/')) {
      e.preventDefault()
      // Show command palette or handle commands
      // This would trigger a command palette modal
    }
  }

  if (!activeNote) {
    return (
      <div className="flex-1 flex flex-col">
        <TopBar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="text-4xl mb-4">📝</div>
            <h2 className="text-xl font-semibold mb-2">Select a note to get started</h2>
            <p className="text-muted-foreground">
              Choose a note from the sidebar or create a new one
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col">
      <TopBar />
      
      <div className="flex-1 overflow-auto">
        <div className="notion-editor">
          {/* Page Title */}
          <textarea
            className="notion-page-title"
            placeholder="Untitled"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            rows={1}
            style={{ 
              height: 'auto',
              minHeight: '1.2em',
              maxHeight: '200px'
            }}
            onInput={(e) => {
              const target = e.target as HTMLTextAreaElement
              target.style.height = 'auto'
              target.style.height = target.scrollHeight + 'px'
            }}
          />

          {/* Media Attachments */}
          {activeNote?.attachments && activeNote.attachments.length > 0 && (
            <div className="mt-6 space-y-4">
              {activeNote.attachments.map((media) => (
                <MediaEmbed
                  key={media.id}
                  media={media}
                  onRemove={handleMediaRemoved}
                  isEditable={true}
                />
              ))}
            </div>
          )}

          {/* Content Editor */}
          <div className="relative">
            <textarea
              className="notion-content"
              placeholder="Start writing, or type '/' for commands..."
              value={content}
              onChange={(e) => handleContentChange(e.target.value)}
              onKeyDown={handleKeyDown}
              style={{ 
                minHeight: '400px',
                resize: 'none'
              }}
            />
            
            {/* Media attachment button */}
            <button
              onClick={() => setShowMediaDropzone(!showMediaDropzone)}
              className="absolute bottom-4 right-4 p-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors"
              title="Add media"
            >
              <Paperclip className="w-4 h-4" />
            </button>
          </div>

          {/* Media Dropzone */}
          {showMediaDropzone && (
            <div className="mt-4">
              <MediaDropzone 
                onMediaAdded={handleMediaAdded}
                className="max-w-md"
              />
            </div>
          )}

          {/* Status indicators */}
          {isTyping && (
            <div className="flex items-center text-xs text-muted-foreground mt-4">
              <Clock className="w-3 h-3 mr-1" />
              Saving...
            </div>
          )}
        </div>
      </div>
    </div>
  )
}