import { Note } from '@/types';

const STORAGE_KEY = 'agentic-notebook-notes';

export const storage = {
  getNotes: (): Note[] => {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (!data) return [];
      const notes = JSON.parse(data);
      return notes.map((note: any) => {
        // Migrate old block-based notes to new content format
        let content = note.content || '';
        let segments = note.segments || [];
        
        if (note.blocks && !note.content) {
          // Convert old blocks to new content format
          content = note.blocks.map((block: any) => block.content || '').join('\n\n');
          segments = note.blocks.map((block: any, index: number) => {
            const startIndex = index === 0 ? 0 : content.substring(0, content.indexOf(block.content)).length;
            return {
              id: block.id || Math.random().toString(36).substr(2, 9),
              type: block.type || 'user',
              text: block.content || '',
              startIndex,
              endIndex: startIndex + (block.content || '').length,
            };
          });
        }
        
        return {
          ...note,
          // Normalize legacy placeholder title to empty so UI shows placeholder instead of stored text
          title: note.title === 'Untitled Note' ? '' : (note.title || ''),
          content,
          segments,
          createdAt: new Date(note.createdAt),
          updatedAt: new Date(note.updatedAt),
          lifeline: note.lifeline?.map((entry: any) => ({
            ...entry,
            timestamp: new Date(entry.timestamp),
          })) || [],
        };
      });
    } catch (error) {
      console.error('Failed to load notes:', error);
      return [];
    }
  },

  saveNotes: (notes: Note[]): void => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch (error) {
      console.error('Failed to save notes:', error);
    }
  },

  saveNote: (note: Note): void => {
    const notes = storage.getNotes();
    const existingIndex = notes.findIndex(n => n.id === note.id);
    
    if (existingIndex >= 0) {
      notes[existingIndex] = note;
    } else {
      notes.push(note);
    }
    
    storage.saveNotes(notes);
  },

  deleteNote: (noteId: string): void => {
    const notes = storage.getNotes();
    const filteredNotes = notes.filter(n => n.id !== noteId);
    storage.saveNotes(filteredNotes);
  },
};
