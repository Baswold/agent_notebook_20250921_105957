import { useState } from 'react'
import { X, Settings, Brain, Image, Search, Moon, Sun } from 'lucide-react'
import { useStore } from '../lib/store'

export default function SettingsDialog() {
  const [isOpen, setIsOpen] = useState(false)
  const { settings, updateSettings } = useStore()
  
  const [tempSettings, setTempSettings] = useState(settings)

  const handleSave = () => {
    updateSettings(tempSettings)
    setIsOpen(false)
  }

  const handleCancel = () => {
    setTempSettings(settings)
    setIsOpen(false)
  }

  // Show settings button in top bar or sidebar
  const SettingsButton = () => (
    <button 
      onClick={() => setIsOpen(true)}
      className="p-2 hover:bg-accent rounded-md"
      title="Settings"
    >
      <Settings className="w-4 h-4" />
    </button>
  )

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
        onClick={handleCancel}
      />
      
      {/* Dialog */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-background border border-border rounded-lg shadow-lg z-50 p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-2">
            <Settings className="w-5 h-5" />
            <h2 className="text-lg font-semibold">Settings</h2>
          </div>
          <button 
            onClick={handleCancel}
            className="p-1 hover:bg-accent rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-6">
          {/* Theme */}
          <div>
            <label className="text-sm font-medium mb-3 block flex items-center">
              {settings.theme === 'dark' ? <Moon className="w-4 h-4 mr-2" /> : <Sun className="w-4 h-4 mr-2" />}
              Theme
            </label>
            <select
              value={tempSettings.theme}
              onChange={(e) => setTempSettings({ ...tempSettings, theme: e.target.value as 'light' | 'dark' })}
              className="w-full p-2 border border-border rounded-md bg-background text-foreground"
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>

          {/* AI Settings */}
          <div>
            <label className="text-sm font-medium mb-3 block flex items-center">
              <Brain className="w-4 h-4 mr-2" />
              AI Configuration
            </label>
            
            <div className="space-y-3">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">OpenAI API Key</label>
                <input
                  type="password"
                  value={tempSettings.openaiApiKey || ''}
                  onChange={(e) => setTempSettings({ ...tempSettings, openaiApiKey: e.target.value })}
                  placeholder="sk-..."
                  className="w-full p-2 border border-border rounded-md bg-background text-foreground text-sm"
                />
              </div>
              
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Anthropic API Key</label>
                <input
                  type="password"
                  value={tempSettings.anthropicApiKey || ''}
                  onChange={(e) => setTempSettings({ ...tempSettings, anthropicApiKey: e.target.value })}
                  placeholder="sk-ant-..."
                  className="w-full p-2 border border-border rounded-md bg-background text-foreground text-sm"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">Autonomous Mode</div>
                  <div className="text-xs text-muted-foreground">AI suggests improvements automatically</div>
                </div>
                <button
                  onClick={() => setTempSettings({ ...tempSettings, autonomousMode: !tempSettings.autonomousMode })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    tempSettings.autonomousMode ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      tempSettings.autonomousMode ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Feature Toggles */}
          <div>
            <label className="text-sm font-medium mb-3 block">Features</label>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Image className="w-4 h-4 mr-2" />
                  <div>
                    <div className="text-sm font-medium">Image Generation</div>
                    <div className="text-xs text-muted-foreground">Enable AI image generation</div>
                  </div>
                </div>
                <button
                  onClick={() => setTempSettings({ ...tempSettings, imageGenEnabled: !tempSettings.imageGenEnabled })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    tempSettings.imageGenEnabled ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      tempSettings.imageGenEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Search className="w-4 h-4 mr-2" />
                  <div>
                    <div className="text-sm font-medium">Web Search</div>
                    <div className="text-xs text-muted-foreground">Enable web search integration</div>
                  </div>
                </div>
                <button
                  onClick={() => setTempSettings({ ...tempSettings, webSearchEnabled: !tempSettings.webSearchEnabled })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    tempSettings.webSearchEnabled ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      tempSettings.webSearchEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end space-x-2 mt-8 pt-4 border-t border-border">
          <button 
            onClick={handleCancel}
            className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
          >
            Save
          </button>
        </div>
      </div>
    </>
  )
}