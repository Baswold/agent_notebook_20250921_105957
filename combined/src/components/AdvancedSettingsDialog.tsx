import { useState } from 'react'
import { 
  X, Settings, Brain, Image, Search, Moon, Sun, Mic, Code, BookOpen,
  PenTool, Globe, Bell, History, CheckSquare, Calendar, Archive,
  Focus, Users, Puzzle, Shield, Download, Zap, Eye, EyeOff,
  Presentation, FileText, Tag, Volume2
} from 'lucide-react'
import { useStore } from '../lib/store'

interface SettingToggleProps {
  icon: React.ReactNode
  title: string
  description: string
  enabled: boolean
  onChange: (enabled: boolean) => void
  premium?: boolean
}

function SettingToggle({ icon, title, description, enabled, onChange, premium }: SettingToggleProps) {
  return (
    <div className="flex items-center justify-between py-3">
      <div className="flex items-start space-x-3 flex-1">
        <div className="p-1.5 rounded-md bg-gray-100 dark:bg-gray-800">
          {icon}
        </div>
        <div className="flex-1">
          <div className="flex items-center space-x-2">
            <div className="text-sm font-medium">{title}</div>
            {premium && (
              <span className="text-xs bg-gradient-to-r from-purple-500 to-blue-500 text-white px-2 py-0.5 rounded-full">
                Pro
              </span>
            )}
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">{description}</div>
        </div>
      </div>
      <button
        onClick={() => onChange(!enabled)}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
          enabled ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-700'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            enabled ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  )
}

export default function AdvancedSettingsDialog() {
  const [isOpen, setIsOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('ai')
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

  const updateSetting = (key: keyof typeof tempSettings, value: any) => {
    setTempSettings({ ...tempSettings, [key]: value })
  }

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="p-2 hover:bg-accent rounded-md"
        title="Advanced Settings"
      >
        <Settings className="w-4 h-4" />
      </button>
    )
  }

  const tabs = [
    { id: 'ai', label: 'AI Features', icon: <Brain className="w-4 h-4" /> },
    { id: 'productivity', label: 'Productivity', icon: <CheckSquare className="w-4 h-4" /> },
    { id: 'interface', label: 'Interface', icon: <Eye className="w-4 h-4" /> },
    { id: 'privacy', label: 'Privacy & Export', icon: <Shield className="w-4 h-4" /> },
    { id: 'advanced', label: 'Advanced', icon: <Zap className="w-4 h-4" /> }
  ]

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
        onClick={handleCancel}
      />
      
      {/* Dialog */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl max-h-[90vh] bg-background border border-border rounded-lg shadow-lg z-50 flex">
        {/* Sidebar */}
        <div className="w-64 border-r border-border p-6">
          <div className="flex items-center space-x-2 mb-6">
            <Settings className="w-5 h-5" />
            <h2 className="text-lg font-semibold">Settings</h2>
          </div>
          
          <nav className="space-y-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center space-x-2 px-3 py-2 rounded-md text-sm transition-colors ${
                  activeTab === tab.id 
                    ? 'bg-accent text-accent-foreground' 
                    : 'hover:bg-accent/50'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col">
          <div className="flex items-center justify-between p-6 border-b border-border">
            <h3 className="text-xl font-semibold">
              {tabs.find(t => t.id === activeTab)?.label}
            </h3>
            <button 
              onClick={handleCancel}
              className="p-1 hover:bg-accent rounded-md"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 p-6 overflow-y-auto">
            {activeTab === 'ai' && (
              <div className="space-y-6">
                {/* Core Theme */}
                <div>
                  <h4 className="font-medium mb-4 flex items-center">
                    {settings.theme === 'dark' ? <Moon className="w-4 h-4 mr-2" /> : <Sun className="w-4 h-4 mr-2" />}
                    Appearance
                  </h4>
                  <select
                    value={tempSettings.theme}
                    onChange={(e) => updateSetting('theme', e.target.value)}
                    className="w-full p-2 border border-border rounded-md bg-background text-foreground"
                  >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                  </select>
                </div>

                {/* API Configuration */}
                <div>
                  <h4 className="font-medium mb-4">API Configuration</h4>
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">OpenAI API Key</label>
                      <input
                        type="password"
                        value={tempSettings.openaiApiKey || ''}
                        onChange={(e) => updateSetting('openaiApiKey', e.target.value)}
                        placeholder="sk-..."
                        className="w-full p-2 border border-border rounded-md bg-background text-foreground text-sm"
                      />
                    </div>
                    
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Anthropic API Key</label>
                      <input
                        type="password"
                        value={tempSettings.anthropicApiKey || ''}
                        onChange={(e) => updateSetting('anthropicApiKey', e.target.value)}
                        placeholder="sk-ant-..."
                        className="w-full p-2 border border-border rounded-md bg-background text-foreground text-sm"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">ElevenLabs API Key</label>
                      <input
                        type="password"
                        value={tempSettings.elevenLabsApiKey || ''}
                        onChange={(e) => updateSetting('elevenLabsApiKey', e.target.value)}
                        placeholder="For voice synthesis..."
                        className="w-full p-2 border border-border rounded-md bg-background text-foreground text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* AI Features */}
                <div>
                  <h4 className="font-medium mb-4">Core AI Features</h4>
                  <div className="space-y-1">
                    <SettingToggle
                      icon={<Brain className="w-4 h-4" />}
                      title="Autonomous Mode"
                      description="AI suggests improvements automatically while you write"
                      enabled={tempSettings.autonomousMode}
                      onChange={(enabled) => updateSetting('autonomousMode', enabled)}
                    />

                    <SettingToggle
                      icon={<Image className="w-4 h-4" />}
                      title="AI Image Generation"
                      description="Generate images from text descriptions using DALL-E"
                      enabled={tempSettings.imageGenEnabled}
                      onChange={(enabled) => updateSetting('imageGenEnabled', enabled)}
                    />

                    <SettingToggle
                      icon={<Search className="w-4 h-4" />}
                      title="Web Search Integration"
                      description="AI can search the web for information and citations"
                      enabled={tempSettings.webSearchEnabled}
                      onChange={(enabled) => updateSetting('webSearchEnabled', enabled)}
                    />

                    <SettingToggle
                      icon={<Mic className="w-4 h-4" />}
                      title="Voice-to-Text"
                      description="Speak your notes, AI transcribes and enhances them"
                      enabled={tempSettings.voiceToTextEnabled}
                      onChange={(enabled) => updateSetting('voiceToTextEnabled', enabled)}
                      premium
                    />

                    <SettingToggle
                      icon={<Code className="w-4 h-4" />}
                      title="AI Code Generation"
                      description="Generate code snippets in any programming language"
                      enabled={tempSettings.codeGenerationEnabled}
                      onChange={(enabled) => updateSetting('codeGenerationEnabled', enabled)}
                      premium
                    />

                    <SettingToggle
                      icon={<BookOpen className="w-4 h-4" />}
                      title="AI Research Agent"
                      description="Autonomous research with citations and source verification"
                      enabled={tempSettings.aiResearchAgentEnabled}
                      onChange={(enabled) => updateSetting('aiResearchAgentEnabled', enabled)}
                      premium
                    />

                    <SettingToggle
                      icon={<PenTool className="w-4 h-4" />}
                      title="AI Writing Coach"
                      description="Grammar, style, tone, and readability improvements"
                      enabled={tempSettings.aiWritingCoachEnabled}
                      onChange={(enabled) => updateSetting('aiWritingCoachEnabled', enabled)}
                    />

                    <SettingToggle
                      icon={<Globe className="w-4 h-4" />}
                      title="Multi-language Support"
                      description="AI translation and language detection"
                      enabled={tempSettings.multiLanguageEnabled}
                      onChange={(enabled) => updateSetting('multiLanguageEnabled', enabled)}
                      premium
                    />

                    <SettingToggle
                      icon={<Users className="w-4 h-4" />}
                      title="AI Meeting Assistant"
                      description="Summarize meetings and extract action items"
                      enabled={tempSettings.aiMeetingAssistantEnabled}
                      onChange={(enabled) => updateSetting('aiMeetingAssistantEnabled', enabled)}
                      premium
                    />

                    <SettingToggle
                      icon={<Presentation className="w-4 h-4" />}
                      title="AI Presentation Generator"
                      description="Convert notes to presentations automatically"
                      enabled={tempSettings.aiPresentationGenEnabled}
                      onChange={(enabled) => updateSetting('aiPresentationGenEnabled', enabled)}
                      premium
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'productivity' && (
              <div className="space-y-1">
                <SettingToggle
                  icon={<FileText className="w-4 h-4" />}
                  title="Smart Templates"
                  description="AI generates context-aware document templates"
                  enabled={tempSettings.templateGenerationEnabled}
                  onChange={(enabled) => updateSetting('templateGenerationEnabled', enabled)}
                />

                <SettingToggle
                  icon={<Tag className="w-4 h-4" />}
                  title="Auto-Tagging"
                  description="Automatically categorize and tag notes using AI"
                  enabled={tempSettings.autoTaggingEnabled}
                  onChange={(enabled) => updateSetting('autoTaggingEnabled', enabled)}
                />

                <SettingToggle
                  icon={<Bell className="w-4 h-4" />}
                  title="Smart Notifications"
                  description="AI suggests when to review or follow up on notes"
                  enabled={tempSettings.smartNotificationsEnabled}
                  onChange={(enabled) => updateSetting('smartNotificationsEnabled', enabled)}
                />

                <SettingToggle
                  icon={<History className="w-4 h-4" />}
                  title="Version History"
                  description="Track changes and revert to previous versions"
                  enabled={tempSettings.versionHistoryEnabled}
                  onChange={(enabled) => updateSetting('versionHistoryEnabled', enabled)}
                />

                <SettingToggle
                  icon={<CheckSquare className="w-4 h-4" />}
                  title="Task Management"
                  description="Convert notes to actionable tasks with deadlines"
                  enabled={tempSettings.taskManagementEnabled}
                  onChange={(enabled) => updateSetting('taskManagementEnabled', enabled)}
                />

                <SettingToggle
                  icon={<Calendar className="w-4 h-4" />}
                  title="Calendar Integration"
                  description="Link notes to calendar events and meetings"
                  enabled={tempSettings.calendarIntegrationEnabled}
                  onChange={(enabled) => updateSetting('calendarIntegrationEnabled', enabled)}
                  premium
                />

                <SettingToggle
                  icon={<Archive className="w-4 h-4" />}
                  title="Bulk Operations"
                  description="AI processes multiple notes simultaneously"
                  enabled={tempSettings.bulkOperationsEnabled}
                  onChange={(enabled) => updateSetting('bulkOperationsEnabled', enabled)}
                  premium
                />
              </div>
            )}

            {activeTab === 'interface' && (
              <div className="space-y-1">
                <SettingToggle
                  icon={<Focus className="w-4 h-4" />}
                  title="Focus Mode"
                  description="Distraction-free writing with minimal UI"
                  enabled={tempSettings.focusModeEnabled}
                  onChange={(enabled) => updateSetting('focusModeEnabled', enabled)}
                />

                <SettingToggle
                  icon={<Users className="w-4 h-4" />}
                  title="Real-time Collaboration"
                  description="Edit notes together with others in real-time"
                  enabled={tempSettings.collaborationEnabled}
                  onChange={(enabled) => updateSetting('collaborationEnabled', enabled)}
                  premium
                />

                <SettingToggle
                  icon={<Puzzle className="w-4 h-4" />}
                  title="Plugin Ecosystem"
                  description="Custom AI behaviors and third-party integrations"
                  enabled={tempSettings.pluginEcosystemEnabled}
                  onChange={(enabled) => updateSetting('pluginEcosystemEnabled', enabled)}
                  premium
                />
              </div>
            )}

            {activeTab === 'privacy' && (
              <div className="space-y-1">
                <SettingToggle
                  icon={<Shield className="w-4 h-4" />}
                  title="Privacy Mode"
                  description="Local-only AI with no external API calls"
                  enabled={tempSettings.privacyModeEnabled}
                  onChange={(enabled) => updateSetting('privacyModeEnabled', enabled)}
                />

                <SettingToggle
                  icon={<Download className="w-4 h-4" />}
                  title="Export Integrations"
                  description="Export to Notion, Google Docs, PDF, and more"
                  enabled={tempSettings.exportIntegrationsEnabled}
                  onChange={(enabled) => updateSetting('exportIntegrationsEnabled', enabled)}
                />
              </div>
            )}

            {activeTab === 'advanced' && (
              <div className="space-y-1">
                <SettingToggle
                  icon={<Zap className="w-4 h-4" />}
                  title="Semantic Search"
                  description="Advanced AI-powered search across all notes"
                  enabled={tempSettings.semanticSearchEnabled}
                  onChange={(enabled) => updateSetting('semanticSearchEnabled', enabled)}
                  premium
                />

                <div className="mt-8 p-4 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-950 dark:to-blue-950 rounded-lg">
                  <h4 className="font-medium mb-2">🚀 Pro Features</h4>
                  <p className="text-sm text-muted-foreground mb-3">
                    Unlock advanced AI capabilities, collaboration, and premium integrations with Pro.
                  </p>
                  <button className="px-4 py-2 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-md text-sm hover:opacity-90 transition-opacity">
                    Upgrade to Pro
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-end space-x-2 p-6 border-t border-border">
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
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </>
  )
}