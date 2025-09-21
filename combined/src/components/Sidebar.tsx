import { Plus, Home, Brain, Inbox, List, PieChart, Settings, Store, Trash } from 'lucide-react'
import { useStore } from '../lib/store'

export default function Sidebar() {
  const { 
    notes, 
    activeNoteId, 
    createNote, 
    setActiveNote, 
    deleteNote,
    showChat,
    toggleChat
  } = useStore()

  const handleNewNote = () => {
    createNote()
  }

  const formatDate = (date: Date) => {
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    
    if (days === 0) return 'Today'
    if (days === 1) return 'Yesterday'
    if (days < 7) return `${days} days ago`
    return date.toLocaleDateString()
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Workspace Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center text-white text-sm font-semibold">
              A
            </div>
            <span className="font-medium text-sm">My workspace</span>
          </div>
          <button className="p-1 hover:bg-accent rounded">
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-4">
        {/* Main Navigation */}
        <div className="px-4 mb-4">
          <div className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
            Workspaces
          </div>
          
          <button 
            onClick={() => !showChat && toggleChat()}
            className={`nav-item w-full ${!showChat && !activeNoteId ? 'active' : ''}`}
          >
            <Home className="w-4 h-4 mr-3" />
            <span>Home</span>
          </button>
          
          <button 
            onClick={toggleChat}
            className={`nav-item w-full ${showChat ? 'active' : ''}`}
          >
            <Brain className="w-4 h-4 mr-3" />
            <span>Notion AI</span>
          </button>
          
          <button className="nav-item w-full">
            <Inbox className="w-4 h-4 mr-3" />
            <span>Inbox</span>
          </button>
        </div>

        {/* Private Section */}
        <div className="px-4 mb-4">
          <div className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
            Private
          </div>
          
          <button className="nav-item w-full">
            <List className="w-4 h-4 mr-3" />
            <span>Weekly To-do List</span>
          </button>
          
          <button className="nav-item w-full">
            <PieChart className="w-4 h-4 mr-3" />
            <span>Monthly Budget</span>
          </button>
          
          <button 
            onClick={handleNewNote}
            className="flex items-center w-full px-3 py-1 mt-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add new
          </button>
        </div>

        {/* Notes List */}
        <div className="px-4 mb-4">
          <div className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
            Notes
          </div>
          
          <div className="space-y-1">
            {notes.map((note) => (
              <div
                key={note.id}
                className={`group flex items-center justify-between p-2 rounded cursor-pointer hover:bg-accent ${
                  activeNoteId === note.id ? 'bg-accent' : ''
                }`}
                onClick={() => setActiveNote(note.id)}
              >
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">
                    {note.title || 'Untitled'}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatDate(note.updatedAt)}
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    deleteNote(note.id)
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive hover:text-destructive-foreground rounded"
                >
                  <Trash className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Shared Section */}
        <div className="px-4">
          <div className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
            Shared
          </div>
          
          <button className="flex items-center w-full px-3 py-1 text-sm text-muted-foreground hover:text-foreground">
            <Plus className="w-4 h-4 mr-2" />
            Start collaborating
          </button>
        </div>

        {/* Bottom Navigation */}
        <div className="px-4 mt-8">
          <button className="nav-item w-full">
            <Settings className="w-4 h-4 mr-3" />
            <span>Settings</span>
          </button>
          
          <button className="nav-item w-full">
            <Store className="w-4 h-4 mr-3" />
            <span>Marketplace</span>
          </button>
          
          <button className="nav-item w-full">
            <Trash className="w-4 h-4 mr-3" />
            <span>Trash</span>
          </button>
        </div>
      </div>
    </div>
  )
}