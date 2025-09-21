export interface Note {
  id: string;
  title: string;
  content: string;
  segments: ContentSegment[];
  createdAt: Date;
  updatedAt: Date;
  lifeline: LifelineEntry[];
}

export interface ContentSegment {
  id: string;
  type: 'user' | 'ai';
  text: string;
  startIndex: number;
  endIndex: number;
}

export interface LifelineEntry {
  id: string;
  type: 'research' | 'expansion' | 'clarification' | 'plan' | 'connection' | 'suggestion';
  content: string;
  timestamp: Date;
  isAuto: boolean;
  citations?: string[];
}

export interface AIProcessor {
  processNote: (note: Note) => Promise<LifelineEntry[]>;
  executeCommand: (command: string, note: Note) => Promise<LifelineEntry>;
}

export interface AppState {
  notes: Note[];
  activeNoteId: string | null;
  autonomousMode: boolean;
  isProcessing: boolean;
}

export type SlashCommand = 'research' | 'plan' | 'clarify' | 'expand' | 'diagram' | 'mockup' | 'analyze' | 'cleanup' | 'business' | 'creative';

export interface AISettings {
  // Core Features
  autonomous: boolean;           // Master toggle for autonomous AI
  editing: boolean;             // AI can modify existing text
  writing: boolean;             // AI can add new content
  commenting: boolean;          // # comment system active
  webSearching: boolean;        // AI can perform web searches
  webLinking: boolean;          // AI can suggest/insert clickable links
  
  // Visual Features  
  aiCursor: boolean;            // Show AI cursor movement
  lifelineUpdates: boolean;     // Show AI insights in timeline
  
  // Analysis Features
  contextAnalysis: boolean;     // AI analyzes content for improvements
  questionDetection: boolean;   // AI automatically answers questions
  slashCommands: boolean;       // Enable /command system
  
  // AI Behavior
  aiPersonas: boolean;          // Use different AI personas by content type
  contentTypeDetection: boolean; // Smart content type recognition
  
  // Timing & Triggers
  analysisDelay: number;        // Seconds to wait before analyzing (default: 5)
  cooldownDelay: number;        // Seconds between AI contributions (default: 15)
  
  // Provider Settings
  aiProvider: 'openai' | 'anthropic';
  maxTokens: number;
}

export interface DisplaySettings {
  // Font Settings
  fontSize: number;           // 12-24px
  fontFamily: 'system' | 'serif' | 'mono' | 'custom';
  customFontFamily?: string;
  lineHeight: number;         // 1.2-2.0
  
  // Layout Settings
  maxWidth: number;           // 600-1200px
  padding: number;            // 16-48px
  
  // Theme Settings
  theme: 'light' | 'dark' | 'auto';
  accentColor: string;        // Hex color
  
  // Markdown Settings
  renderMarkdown: boolean;    // Real-time markdown rendering
  showMarkdownSource: boolean; // Show raw markdown alongside
  mathRendering: boolean;     // Render LaTeX math
}

export const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  fontSize: 16,
  fontFamily: 'system',
  lineHeight: 1.6,
  maxWidth: 800,
  padding: 24,
  theme: 'auto',
  accentColor: '#3b82f6',
  renderMarkdown: true,
  showMarkdownSource: false,
  mathRendering: false,
};

export interface StorageSettings {
  // Local Storage
  autoSave: boolean;
  saveInterval: number;       // seconds
  
  // Cloud Storage
  cloudSync: boolean;
  cloudProvider: 'firebase' | 'supabase' | 'github' | 'none';
  
  // Backup
  autoBackup: boolean;
  backupFrequency: 'daily' | 'weekly' | 'monthly';
  keepBackups: number;        // number of backups to keep
  
  // Export
  defaultExportFormat: 'markdown' | 'pdf' | 'json';
}

export const DEFAULT_STORAGE_SETTINGS: StorageSettings = {
  autoSave: true,
  saveInterval: 30,
  cloudSync: false,
  cloudProvider: 'none',
  autoBackup: true,
  backupFrequency: 'daily',
  keepBackups: 5,
  defaultExportFormat: 'markdown',
};

export const DEFAULT_AI_SETTINGS: AISettings = {
  // Start with minimal features enabled
  autonomous: false,            // OFF - user controls when AI helps
  editing: false,              // OFF - AI doesn't modify text
  writing: false,              // OFF - AI doesn't add content  
  commenting: true,            // ON - # comments work
  webSearching: false,         // OFF - no web searches initially
  webLinking: true,            // ON - suggest links (non-intrusive)
  
  aiCursor: true,              // ON - visual feedback is helpful
  lifelineUpdates: true,       // ON - timeline updates are informative
  
  contextAnalysis: false,      // OFF - no autonomous analysis
  questionDetection: false,    // OFF - user asks when they want help
  slashCommands: true,         // ON - user-controlled commands
  
  aiPersonas: true,           // ON - smart responses are good
  contentTypeDetection: true,  // ON - helps with relevance
  
  analysisDelay: 5,           // 5 seconds (reasonable default)
  cooldownDelay: 15,          // 15 seconds (prevents spam)
  
  aiProvider: 'anthropic',
  maxTokens: 500
};