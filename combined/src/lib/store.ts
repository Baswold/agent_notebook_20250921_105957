import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface Note {
  id: string
  title: string
  content: string
  createdAt: Date
  updatedAt: Date
  attachments?: EmbeddedMedia[]
}

export interface EmbeddedMedia {
  id: string
  type: 'image' | 'video' | 'link' | 'audio' | 'pdf' | 'embed'
  url: string
  title?: string
  description?: string
  thumbnail?: string
  metadata?: any
  createdAt: Date
}

export interface AISuggestion {
  id: string
  type: 'research' | 'planning' | 'creative' | 'clarify' | 'expand'
  content: string
  noteId: string
  accepted: boolean
  createdAt: Date
}

export interface ChatMessage {
  id: string
  role: 'user' | 'ai'
  content: string
  timestamp: Date
}

export interface AppSettings {
  // API Keys
  openaiApiKey?: string
  anthropicApiKey?: string
  elevenLabsApiKey?: string
  
  // Core Features
  autonomousMode: boolean
  theme: 'light' | 'dark'
  
  // AI Features
  imageGenEnabled: boolean
  webSearchEnabled: boolean
  voiceToTextEnabled: boolean
  codeGenerationEnabled: boolean
  aiResearchAgentEnabled: boolean
  aiWritingCoachEnabled: boolean
  multiLanguageEnabled: boolean
  aiMeetingAssistantEnabled: boolean
  aiPresentationGenEnabled: boolean
  
  // Productivity Features
  templateGenerationEnabled: boolean
  autoTaggingEnabled: boolean
  smartNotificationsEnabled: boolean
  versionHistoryEnabled: boolean
  taskManagementEnabled: boolean
  calendarIntegrationEnabled: boolean
  bulkOperationsEnabled: boolean
  
  // UI/UX Features
  focusModeEnabled: boolean
  collaborationEnabled: boolean
  pluginEcosystemEnabled: boolean
  
  // Privacy & Export
  privacyModeEnabled: boolean
  exportIntegrationsEnabled: boolean
  
  // Advanced Settings
  semanticSearchEnabled: boolean
}

interface AppState {
  // Notes
  notes: Note[]
  activeNoteId: string | null
  
  // AI
  suggestions: AISuggestion[]
  isProcessing: boolean
  
  // Chat
  chatMessages: ChatMessage[]
  showChat: boolean
  
  // UI
  showSidebar: boolean
  showAIPanel: boolean
  settings: AppSettings
  
  // Actions
  createNote: (title?: string) => string
  updateNote: (id: string, updates: Partial<Note>) => void
  deleteNote: (id: string) => void
  setActiveNote: (id: string | null) => void
  
  addSuggestion: (suggestion: Omit<AISuggestion, 'id' | 'createdAt'>) => void
  acceptSuggestion: (id: string) => void
  dismissSuggestion: (id: string) => void
  
  addChatMessage: (message: Omit<ChatMessage, 'id' | 'timestamp'>) => void
  clearChat: () => void
  
  toggleSidebar: () => void
  toggleAIPanel: () => void
  toggleChat: () => void
  updateSettings: (updates: Partial<AppSettings>) => void
  setProcessing: (processing: boolean) => void
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Initial state
      notes: [],
      activeNoteId: null,
      suggestions: [],
      isProcessing: false,
      chatMessages: [],
      showChat: false,
      showSidebar: true,
      showAIPanel: true,
      settings: {
        autonomousMode: true, // Enable by default to showcase AI
        theme: 'light',
        
        // Pre-configure Anthropic API key
        anthropicApiKey: import.meta.env.VITE_ANTHROPIC_API_KEY,
        
        // AI Features
        imageGenEnabled: true,
        webSearchEnabled: true,
        voiceToTextEnabled: false,
        codeGenerationEnabled: false,
        aiResearchAgentEnabled: false,
        aiWritingCoachEnabled: false,
        multiLanguageEnabled: false,
        aiMeetingAssistantEnabled: false,
        aiPresentationGenEnabled: false,
        
        // Productivity Features
        templateGenerationEnabled: false,
        autoTaggingEnabled: false,
        smartNotificationsEnabled: false,
        versionHistoryEnabled: false,
        taskManagementEnabled: false,
        calendarIntegrationEnabled: false,
        bulkOperationsEnabled: false,
        
        // UI/UX Features
        focusModeEnabled: false,
        collaborationEnabled: false,
        pluginEcosystemEnabled: false,
        
        // Privacy & Export
        privacyModeEnabled: false,
        exportIntegrationsEnabled: false,
        
        // Advanced Settings
        semanticSearchEnabled: false,
      },

      // Actions
      createNote: (title = '') => {
        const id = crypto.randomUUID()
        const now = new Date()
        const note: Note = {
          id,
          title,
          content: '',
          createdAt: now,
          updatedAt: now,
        }
        set((state) => ({
          notes: [note, ...state.notes],
          activeNoteId: id,
        }))
        return id
      },

      updateNote: (id, updates) => {
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === id
              ? { ...note, ...updates, updatedAt: new Date() }
              : note
          ),
        }))
      },

      deleteNote: (id) => {
        set((state) => ({
          notes: state.notes.filter((note) => note.id !== id),
          activeNoteId: state.activeNoteId === id ? null : state.activeNoteId,
        }))
      },

      setActiveNote: (id) => {
        set({ activeNoteId: id })
      },

      addSuggestion: (suggestion) => {
        const id = crypto.randomUUID()
        const newSuggestion: AISuggestion = {
          ...suggestion,
          id,
          createdAt: new Date(),
        }
        set((state) => ({
          suggestions: [newSuggestion, ...state.suggestions],
        }))
      },

      acceptSuggestion: (id) => {
        set((state) => ({
          suggestions: state.suggestions.map((s) =>
            s.id === id ? { ...s, accepted: true } : s
          ),
        }))
      },

      dismissSuggestion: (id) => {
        set((state) => ({
          suggestions: state.suggestions.filter((s) => s.id !== id),
        }))
      },

      addChatMessage: (message) => {
        const id = crypto.randomUUID()
        const newMessage: ChatMessage = {
          ...message,
          id,
          timestamp: new Date(),
        }
        set((state) => ({
          chatMessages: [...state.chatMessages, newMessage],
        }))
      },

      clearChat: () => {
        set({ chatMessages: [] })
      },

      toggleSidebar: () => {
        set((state) => ({ showSidebar: !state.showSidebar }))
      },

      toggleAIPanel: () => {
        set((state) => ({ showAIPanel: !state.showAIPanel }))
      },

      toggleChat: () => {
        set((state) => ({ showChat: !state.showChat }))
      },

      updateSettings: (updates) => {
        set((state) => ({
          settings: { ...state.settings, ...updates },
        }))
      },

      setProcessing: (processing) => {
        set({ isProcessing: processing })
      },
    }),
    {
      name: 'agentic-notebook-storage',
      version: 1,
    }
  )
)