import { Note, StorageSettings, DEFAULT_STORAGE_SETTINGS } from '@/types';
import { storage } from './storage'; // Existing storage system

interface BackupData {
  notes: Note[];
  timestamp: Date;
  version: string;
  checksum: string;
}

interface CloudProvider {
  save(notes: Note[]): Promise<boolean>;
  load(): Promise<Note[]>;
  backup(data: BackupData): Promise<boolean>;
  getBackups(): Promise<BackupData[]>;
  deleteBackup(timestamp: string): Promise<boolean>;
}

// Simple hash function for checksums
function simpleHash(data: string): string {
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36);
}

// GitHub Gist Provider (simple cloud storage)
class GitHubProvider implements CloudProvider {
  private token: string;
  private gistId: string;

  constructor(token: string, gistId?: string) {
    this.token = token;
    this.gistId = gistId || '';
  }

  async save(notes: Note[]): Promise<boolean> {
    try {
      const data = JSON.stringify(notes, null, 2);
      const gistData = {
        files: {
          'agentic-notebook.json': {
            content: data
          }
        },
        description: 'Agentic Notebook Data',
        public: false
      };

      const url = this.gistId 
        ? `https://api.github.com/gists/${this.gistId}`
        : 'https://api.github.com/gists';
      
      const method = this.gistId ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `token ${this.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(gistData)
      });

      if (response.ok) {
        const result = await response.json();
        if (!this.gistId) {
          this.gistId = result.id;
          localStorage.setItem('github_gist_id', result.id);
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error('GitHub save failed:', error);
      return false;
    }
  }

  async load(): Promise<Note[]> {
    try {
      if (!this.gistId) return [];

      const response = await fetch(`https://api.github.com/gists/${this.gistId}`, {
        headers: {
          'Authorization': `token ${this.token}`,
        }
      });

      if (response.ok) {
        const gist = await response.json();
        const content = gist.files['agentic-notebook.json']?.content;
        if (content) {
          const notes = JSON.parse(content);
          return notes.map((note: any) => ({
            ...note,
            createdAt: new Date(note.createdAt),
            updatedAt: new Date(note.updatedAt),
            lifeline: note.lifeline?.map((entry: any) => ({
              ...entry,
              timestamp: new Date(entry.timestamp),
            })) || [],
          }));
        }
      }
      return [];
    } catch (error) {
      console.error('GitHub load failed:', error);
      return [];
    }
  }

  async backup(data: BackupData): Promise<boolean> {
    // For GitHub, we'll create a separate gist for backups
    try {
      const backupContent = JSON.stringify(data, null, 2);
      const gistData = {
        files: {
          [`backup-${data.timestamp.toISOString()}.json`]: {
            content: backupContent
          }
        },
        description: `Agentic Notebook Backup - ${data.timestamp.toLocaleString()}`,
        public: false
      };

      const response = await fetch('https://api.github.com/gists', {
        method: 'POST',
        headers: {
          'Authorization': `token ${this.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(gistData)
      });

      return response.ok;
    } catch (error) {
      console.error('GitHub backup failed:', error);
      return false;
    }
  }

  async getBackups(): Promise<BackupData[]> {
    // Simplified - in a real implementation, you'd track backup gist IDs
    return [];
  }

  async deleteBackup(timestamp: string): Promise<boolean> {
    // Simplified - would need to track backup gist IDs to delete them
    return false;
  }
}

// Firebase Provider (placeholder - would need Firebase SDK)
class FirebaseProvider implements CloudProvider {
  async save(notes: Note[]): Promise<boolean> {
    console.log('Firebase provider not implemented yet');
    return false;
  }

  async load(): Promise<Note[]> {
    return [];
  }

  async backup(data: BackupData): Promise<boolean> {
    return false;
  }

  async getBackups(): Promise<BackupData[]> {
    return [];
  }

  async deleteBackup(timestamp: string): Promise<boolean> {
    return false;
  }
}

export class EnhancedStorage {
  private settings: StorageSettings;
  private cloudProvider: CloudProvider | null = null;
  private saveTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.settings = this.loadSettings();
    this.initializeCloudProvider();
    this.setupAutoSave();
  }

  private loadSettings(): StorageSettings {
    try {
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('storageSettings');
        if (saved) {
          return { ...DEFAULT_STORAGE_SETTINGS, ...JSON.parse(saved) };
        }
      }
    } catch (error) {
      console.error('Failed to load storage settings:', error);
    }
    return DEFAULT_STORAGE_SETTINGS;
  }

  private saveSettings(): void {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('storageSettings', JSON.stringify(this.settings));
      }
    } catch (error) {
      console.error('Failed to save storage settings:', error);
    }
  }

  private initializeCloudProvider(): void {
    if (!this.settings.cloudSync) return;

    try {
      switch (this.settings.cloudProvider) {
        case 'github':
          const token = localStorage.getItem('github_token');
          const gistId = localStorage.getItem('github_gist_id') || '';
          if (token) {
            this.cloudProvider = new GitHubProvider(token, gistId);
          }
          break;
        case 'firebase':
          this.cloudProvider = new FirebaseProvider();
          break;
        default:
          this.cloudProvider = null;
      }
    } catch (error) {
      console.error('Failed to initialize cloud provider:', error);
    }
  }

  private setupAutoSave(): void {
    if (this.saveTimer) {
      clearInterval(this.saveTimer);
    }

    if (this.settings.autoSave) {
      this.saveTimer = setInterval(() => {
        this.syncToCloud();
      }, this.settings.saveInterval * 1000);
    }
  }

  updateSettings(newSettings: Partial<StorageSettings>): void {
    this.settings = { ...this.settings, ...newSettings };
    this.saveSettings();
    this.initializeCloudProvider();
    this.setupAutoSave();
  }

  getSettings(): StorageSettings {
    return { ...this.settings };
  }

  // Enhanced note operations
  async saveNote(note: Note): Promise<boolean> {
    try {
      // Always save to local storage first
      storage.saveNote(note);

      // Sync to cloud if enabled
      if (this.settings.cloudSync && this.cloudProvider) {
        const notes = storage.getNotes();
        await this.cloudProvider.save(notes);
      }

      return true;
    } catch (error) {
      console.error('Failed to save note:', error);
      return false;
    }
  }

  async saveNotes(notes: Note[]): Promise<boolean> {
    try {
      storage.saveNotes(notes);

      if (this.settings.cloudSync && this.cloudProvider) {
        await this.cloudProvider.save(notes);
      }

      return true;
    } catch (error) {
      console.error('Failed to save notes:', error);
      return false;
    }
  }

  async loadNotes(): Promise<Note[]> {
    try {
      // Try cloud first if available
      if (this.settings.cloudSync && this.cloudProvider) {
        const cloudNotes = await this.cloudProvider.load();
        if (cloudNotes.length > 0) {
          // Merge with local notes, preferring newer versions
          const localNotes = storage.getNotes();
          const mergedNotes = this.mergeNotes(localNotes, cloudNotes);
          storage.saveNotes(mergedNotes);
          return mergedNotes;
        }
      }

      // Fall back to local storage
      return storage.getNotes();
    } catch (error) {
      console.error('Failed to load notes:', error);
      return storage.getNotes(); // Always fall back to local
    }
  }

  private mergeNotes(localNotes: Note[], cloudNotes: Note[]): Note[] {
    const merged = new Map<string, Note>();

    // Add all local notes
    localNotes.forEach(note => merged.set(note.id, note));

    // Merge cloud notes, preferring newer versions
    cloudNotes.forEach(cloudNote => {
      const localNote = merged.get(cloudNote.id);
      if (!localNote || cloudNote.updatedAt > localNote.updatedAt) {
        merged.set(cloudNote.id, cloudNote);
      }
    });

    return Array.from(merged.values()).sort((a, b) => 
      b.updatedAt.getTime() - a.updatedAt.getTime()
    );
  }

  async syncToCloud(): Promise<boolean> {
    if (!this.settings.cloudSync || !this.cloudProvider) return false;

    try {
      const notes = storage.getNotes();
      return await this.cloudProvider.save(notes);
    } catch (error) {
      console.error('Cloud sync failed:', error);
      return false;
    }
  }

  async createBackup(): Promise<boolean> {
    if (!this.settings.autoBackup) return false;

    try {
      const notes = storage.getNotes();
      const backupData: BackupData = {
        notes,
        timestamp: new Date(),
        version: '1.0.0',
        checksum: simpleHash(JSON.stringify(notes))
      };

      // Save backup to localStorage
      const existingBackups = this.getLocalBackups();
      existingBackups.push(backupData);

      // Keep only the specified number of backups
      const sortedBackups = existingBackups
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, this.settings.keepBackups);

      localStorage.setItem('note_backups', JSON.stringify(sortedBackups));

      // Also backup to cloud if available
      if (this.cloudProvider) {
        await this.cloudProvider.backup(backupData);
      }

      return true;
    } catch (error) {
      console.error('Backup creation failed:', error);
      return false;
    }
  }

  getLocalBackups(): BackupData[] {
    try {
      if (typeof window !== 'undefined') {
        const backups = localStorage.getItem('note_backups');
        if (backups) {
          return JSON.parse(backups).map((backup: any) => ({
            ...backup,
            timestamp: new Date(backup.timestamp)
          }));
        }
      }
    } catch (error) {
      console.error('Failed to load backups:', error);
    }
    return [];
  }

  async restoreBackup(timestamp: Date): Promise<boolean> {
    try {
      const backups = this.getLocalBackups();
      const backup = backups.find(b => b.timestamp.getTime() === timestamp.getTime());
      
      if (backup) {
        // Verify checksum
        const currentChecksum = simpleHash(JSON.stringify(backup.notes));
        if (currentChecksum !== backup.checksum) {
          console.warn('Backup checksum mismatch - data may be corrupted');
        }

        storage.saveNotes(backup.notes);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Backup restore failed:', error);
      return false;
    }
  }

  // Export functionality
  exportNotes(format: 'markdown' | 'json' | 'pdf' = 'markdown'): string {
    const notes = storage.getNotes();
    
    switch (format) {
      case 'markdown':
        return notes.map(note => {
          let content = `# ${note.title}\n\n`;
          content += `*Created: ${note.createdAt.toLocaleDateString()}*\n`;
          content += `*Updated: ${note.updatedAt.toLocaleDateString()}*\n\n`;
          content += note.content;
          content += '\n\n---\n\n';
          return content;
        }).join('');

      case 'json':
        return JSON.stringify(notes, null, 2);

      case 'pdf':
        // PDF export would require a PDF library
        // For now, return markdown format
        return this.exportNotes('markdown');

      default:
        return JSON.stringify(notes, null, 2);
    }
  }

  // GitHub integration helpers
  async setupGitHubSync(token: string): Promise<boolean> {
    try {
      localStorage.setItem('github_token', token);
      this.settings.cloudProvider = 'github';
      this.settings.cloudSync = true;
      this.saveSettings();
      this.initializeCloudProvider();

      // Test the connection
      if (this.cloudProvider) {
        const notes = storage.getNotes();
        const success = await this.cloudProvider.save(notes);
        if (success) {
          console.log('GitHub sync setup successful');
          return true;
        }
      }
      return false;
    } catch (error) {
      console.error('GitHub setup failed:', error);
      return false;
    }
  }

  disconnect(): void {
    if (this.saveTimer) {
      clearInterval(this.saveTimer);
      this.saveTimer = null;
    }
  }
}

// Global enhanced storage instance
let enhancedStorageInstance: EnhancedStorage | null = null;

export function getEnhancedStorage(): EnhancedStorage {
  if (typeof window === 'undefined') {
    // Server-side: return a mock instance
    return {
      saveNote: async () => false,
      loadNotes: async () => [],
      getSettings: () => DEFAULT_STORAGE_SETTINGS,
    } as EnhancedStorage;
  }

  if (!enhancedStorageInstance) {
    enhancedStorageInstance = new EnhancedStorage();
  }
  return enhancedStorageInstance;
}