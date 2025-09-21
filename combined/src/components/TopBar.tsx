import { Clock, Menu, Brain, Settings, Search, MoreHorizontal, Image } from 'lucide-react'
import { useState } from 'react'
import ImageGenerator from './ImageGenerator'
import { useStore } from '../lib/store'

export default function TopBar() {
  const { 
    activeNoteId,
    notes,
    showSidebar,
    showAIPanel,
    toggleSidebar,
    toggleAIPanel,
    settings
  } = useStore()
  
  const [showImageGen, setShowImageGen] = useState(false)

  const activeNote = notes.find(n => n.id === activeNoteId)

  return (
    <div className="h-14 border-b border-border flex items-center px-6 justify-between bg-background">
      <div className="flex items-center space-x-3">
        {!showSidebar && (
          <button 
            onClick={toggleSidebar}
            className="p-2 hover:bg-accent rounded-md"
          >
            <Menu className="w-4 h-4" />
          </button>
        )}
        
        <h1 className="text-lg font-medium">
          {activeNote?.title || 'Untitled'}
        </h1>
        
        {settings.autonomousMode && (
          <div className="flex items-center text-xs text-blue-600 bg-blue-50 dark:bg-blue-950 px-2 py-1 rounded-full">
            <Brain className="w-3 h-3 mr-1 autonomous-active" />
            AI Active
          </div>
        )}
      </div>

      <div className="flex items-center space-x-2">
        <button className="p-2 hover:bg-accent rounded-md">
          <Search className="w-4 h-4" />
        </button>
        
        {settings.imageGenEnabled && (
          <button 
            onClick={() => setShowImageGen(true)}
            className="p-2 hover:bg-accent rounded-md"
            title="Generate Image"
          >
            <Image className="w-4 h-4" />
          </button>
        )}
        
        <button 
          onClick={toggleAIPanel}
          className={`p-2 rounded-md ${showAIPanel ? 'bg-accent' : 'hover:bg-accent'}`}
        >
          <Brain className="w-4 h-4" />
        </button>
        
        <button className="p-2 hover:bg-accent rounded-md">
          <Settings className="w-4 h-4" />
        </button>
        
        <button className="p-2 hover:bg-accent rounded-md">
          <MoreHorizontal className="w-4 h-4" />
        </button>
        
        <div className="text-gray-500">
          <Clock className="w-4 h-4" />
        </div>
      </div>
      
      <ImageGenerator 
        isOpen={showImageGen} 
        onClose={() => setShowImageGen(false)} 
      />
    </div>
  )
}