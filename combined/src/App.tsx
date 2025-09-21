import { useEffect } from 'react'
import { useStore } from './lib/store'
import Sidebar from './components/Sidebar'
import MainContent from './components/MainContent'
import ChatInterface from './components/ChatInterface'
import AIPanel from './components/AIPanel'
import AdvancedSettingsDialog from './components/AdvancedSettingsDialog'
import AIFixesDemo from './components/AIFixesDemo'

function App() {
  const { 
    showSidebar, 
    showAIPanel, 
    showChat, 
    settings, 
    notes,
    createNote
  } = useStore()

  // Create initial note if none exists
  useEffect(() => {
    if (notes.length === 0) {
      createNote('Welcome to Agentic Notebook')
    }
  }, [notes.length, createNote])

  // Apply theme
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark')
  }, [settings.theme])

  return (
    <div className="flex h-screen bg-background text-foreground">
      {/* Sidebar */}
      {showSidebar && (
        <div className="notion-sidebar flex-shrink-0">
          <Sidebar />
        </div>
      )}

      {/* Main Content */}
      <div className="notion-main flex flex-1 min-w-0">
        {showChat ? (
          <ChatInterface />
        ) : (
          <MainContent />
        )}
        
        {/* AI Panel */}
        {showAIPanel && !showChat && (
          <div className="w-80 flex-shrink-0 border-l border-border">
            <AIPanel />
          </div>
        )}
      </div>

      {/* Settings Dialog */}
      <AdvancedSettingsDialog />
      
      {/* AI Fixes Demo */}
      <AIFixesDemo />
    </div>
  )
}

export default App