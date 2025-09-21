import { type Note, type InsertNote, type AiSuggestion, type InsertAiSuggestion, type AiProcessingQueue, type InsertAiProcessingQueue } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Notes CRUD
  getNote(id: string): Promise<Note | undefined>;
  getAllNotes(): Promise<Note[]>;
  createNote(note: InsertNote): Promise<Note>;
  updateNote(id: string, note: Partial<InsertNote>): Promise<Note | undefined>;
  deleteNote(id: string): Promise<boolean>;
  
  // AI Suggestions CRUD
  getAiSuggestion(id: string): Promise<AiSuggestion | undefined>;
  getAiSuggestionsByNoteId(noteId: string): Promise<AiSuggestion[]>;
  createAiSuggestion(suggestion: InsertAiSuggestion): Promise<AiSuggestion>;
  updateAiSuggestion(id: string, suggestion: Partial<InsertAiSuggestion>): Promise<AiSuggestion | undefined>;
  deleteAiSuggestion(id: string): Promise<boolean>;
  
  // AI Processing Queue CRUD
  getProcessingQueueItem(id: string): Promise<AiProcessingQueue | undefined>;
  getProcessingQueueByNoteId(noteId: string): Promise<AiProcessingQueue[]>;
  createProcessingQueueItem(item: InsertAiProcessingQueue): Promise<AiProcessingQueue>;
  updateProcessingQueueItem(id: string, item: Partial<InsertAiProcessingQueue>): Promise<AiProcessingQueue | undefined>;
  deleteProcessingQueueItem(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private notes: Map<string, Note>;
  private aiSuggestions: Map<string, AiSuggestion>;
  private aiProcessingQueue: Map<string, AiProcessingQueue>;

  constructor() {
    this.notes = new Map();
    this.aiSuggestions = new Map();
    this.aiProcessingQueue = new Map();
  }

  // Notes methods
  async getNote(id: string): Promise<Note | undefined> {
    return this.notes.get(id);
  }

  async getAllNotes(): Promise<Note[]> {
    return Array.from(this.notes.values()).sort((a, b) => 
      new Date(b.updatedAt!).getTime() - new Date(a.updatedAt!).getTime()
    );
  }

  async createNote(insertNote: InsertNote): Promise<Note> {
    const id = randomUUID();
    const now = new Date();
    const note: Note = { 
      ...insertNote, 
      id,
      createdAt: now,
      updatedAt: now,
      wordCount: this.countWords(insertNote.content || "").toString()
    };
    this.notes.set(id, note);
    return note;
  }

  async updateNote(id: string, updateNote: Partial<InsertNote>): Promise<Note | undefined> {
    const existing = this.notes.get(id);
    if (!existing) return undefined;
    
    const updated: Note = { 
      ...existing, 
      ...updateNote, 
      updatedAt: new Date(),
      wordCount: updateNote.content ? this.countWords(updateNote.content).toString() : existing.wordCount
    };
    this.notes.set(id, updated);
    return updated;
  }

  async deleteNote(id: string): Promise<boolean> {
    const deleted = this.notes.delete(id);
    if (deleted) {
      // Clean up related suggestions and queue items
      for (const [suggestionId, suggestion] of this.aiSuggestions.entries()) {
        if (suggestion.noteId === id) {
          this.aiSuggestions.delete(suggestionId);
        }
      }
      for (const [queueId, queueItem] of this.aiProcessingQueue.entries()) {
        if (queueItem.noteId === id) {
          this.aiProcessingQueue.delete(queueId);
        }
      }
    }
    return deleted;
  }

  // AI Suggestions methods
  async getAiSuggestion(id: string): Promise<AiSuggestion | undefined> {
    return this.aiSuggestions.get(id);
  }

  async getAiSuggestionsByNoteId(noteId: string): Promise<AiSuggestion[]> {
    return Array.from(this.aiSuggestions.values())
      .filter(suggestion => suggestion.noteId === noteId)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async createAiSuggestion(insertSuggestion: InsertAiSuggestion): Promise<AiSuggestion> {
    const id = randomUUID();
    const suggestion: AiSuggestion = { 
      ...insertSuggestion, 
      id,
      createdAt: new Date()
    };
    this.aiSuggestions.set(id, suggestion);
    return suggestion;
  }

  async updateAiSuggestion(id: string, updateSuggestion: Partial<InsertAiSuggestion>): Promise<AiSuggestion | undefined> {
    const existing = this.aiSuggestions.get(id);
    if (!existing) return undefined;
    
    const updated: AiSuggestion = { ...existing, ...updateSuggestion };
    this.aiSuggestions.set(id, updated);
    return updated;
  }

  async deleteAiSuggestion(id: string): Promise<boolean> {
    return this.aiSuggestions.delete(id);
  }

  // AI Processing Queue methods
  async getProcessingQueueItem(id: string): Promise<AiProcessingQueue | undefined> {
    return this.aiProcessingQueue.get(id);
  }

  async getProcessingQueueByNoteId(noteId: string): Promise<AiProcessingQueue[]> {
    return Array.from(this.aiProcessingQueue.values())
      .filter(item => item.noteId === noteId);
  }

  async createProcessingQueueItem(insertItem: InsertAiProcessingQueue): Promise<AiProcessingQueue> {
    const id = randomUUID();
    const item: AiProcessingQueue = { 
      ...insertItem, 
      id,
      createdAt: new Date()
    };
    this.aiProcessingQueue.set(id, item);
    return item;
  }

  async updateProcessingQueueItem(id: string, updateItem: Partial<InsertAiProcessingQueue>): Promise<AiProcessingQueue | undefined> {
    const existing = this.aiProcessingQueue.get(id);
    if (!existing) return undefined;
    
    const updated: AiProcessingQueue = { ...existing, ...updateItem };
    this.aiProcessingQueue.set(id, updated);
    return updated;
  }

  async deleteProcessingQueueItem(id: string): Promise<boolean> {
    return this.aiProcessingQueue.delete(id);
  }

  private countWords(text: string): number {
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  }
}

export const storage = new MemStorage();
