import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertNoteSchema, insertAiSuggestionSchema, insertAiProcessingQueueSchema } from "@shared/schema";
import { analyzeNoteContent, executeSlashCommand, generateNoteSummary } from "./openai";

export async function registerRoutes(app: Express): Promise<Server> {
  // Notes routes
  app.get("/api/notes", async (req, res) => {
    try {
      const notes = await storage.getAllNotes();
      res.json(notes);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch notes" });
    }
  });

  app.get("/api/notes/:id", async (req, res) => {
    try {
      const note = await storage.getNote(req.params.id);
      if (!note) {
        return res.status(404).json({ message: "Note not found" });
      }
      res.json(note);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch note" });
    }
  });

  app.post("/api/notes", async (req, res) => {
    try {
      const validatedData = insertNoteSchema.parse(req.body);
      const note = await storage.createNote(validatedData);
      res.status(201).json(note);
    } catch (error) {
      res.status(400).json({ message: "Invalid note data" });
    }
  });

  app.patch("/api/notes/:id", async (req, res) => {
    try {
      const partialData = insertNoteSchema.partial().parse(req.body);
      const note = await storage.updateNote(req.params.id, partialData);
      if (!note) {
        return res.status(404).json({ message: "Note not found" });
      }
      
      // Trigger autonomous AI analysis if content changed
      if (partialData.content) {
        await storage.createProcessingQueueItem({
          noteId: req.params.id,
          content: partialData.content,
          type: "autonomous",
          isProcessing: false
        });
        
        // Process immediately in background
        processAIQueue().catch(console.error);
      }
      
      res.json(note);
    } catch (error) {
      res.status(400).json({ message: "Invalid update data" });
    }
  });

  app.delete("/api/notes/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteNote(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Note not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete note" });
    }
  });

  // AI Suggestions routes
  app.get("/api/notes/:noteId/suggestions", async (req, res) => {
    try {
      const suggestions = await storage.getAiSuggestionsByNoteId(req.params.noteId);
      res.json(suggestions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch suggestions" });
    }
  });

  app.post("/api/suggestions", async (req, res) => {
    try {
      const validatedData = insertAiSuggestionSchema.parse(req.body);
      const suggestion = await storage.createAiSuggestion(validatedData);
      res.status(201).json(suggestion);
    } catch (error) {
      res.status(400).json({ message: "Invalid suggestion data" });
    }
  });

  app.patch("/api/suggestions/:id", async (req, res) => {
    try {
      const partialData = insertAiSuggestionSchema.partial().parse(req.body);
      const suggestion = await storage.updateAiSuggestion(req.params.id, partialData);
      if (!suggestion) {
        return res.status(404).json({ message: "Suggestion not found" });
      }
      res.json(suggestion);
    } catch (error) {
      res.status(400).json({ message: "Invalid update data" });
    }
  });

  app.delete("/api/suggestions/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteAiSuggestion(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Suggestion not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete suggestion" });
    }
  });

  // Slash commands
  app.post("/api/commands/:command", async (req, res) => {
    try {
      const { content, selectedText, noteId } = req.body;
      const command = req.params.command;
      
      if (!["research", "plan", "clarify", "expand"].includes(command)) {
        return res.status(400).json({ message: "Invalid command" });
      }

      const result = await executeSlashCommand(command, content, selectedText);
      
      // Create suggestion in storage
      if (noteId) {
        await storage.createAiSuggestion({
          noteId,
          type: command as any,
          content: result,
          status: "pending",
          metadata: { command: true }
        });
      }
      
      res.json({ result });
    } catch (error) {
      console.error("Error executing command:", error);
      res.status(500).json({ message: "Failed to execute command" });
    }
  });

  // AI processing endpoint
  app.post("/api/process-ai", async (req, res) => {
    try {
      await processAIQueue();
      res.json({ message: "AI processing completed" });
    } catch (error) {
      console.error("Error processing AI queue:", error);
      res.status(500).json({ message: "Failed to process AI queue" });
    }
  });

  const httpServer = createServer(app);
  
  // Start background AI processing
  setInterval(processAIQueue, 10000); // Process every 10 seconds

  return httpServer;
}

async function processAIQueue() {
  try {
    const allNotes = await storage.getAllNotes();
    
    for (const note of allNotes) {
      const queueItems = await storage.getProcessingQueueByNoteId(note.id);
      const pendingItems = queueItems.filter(item => !item.isProcessing);
      
      for (const item of pendingItems) {
        // Mark as processing
        await storage.updateProcessingQueueItem(item.id, { isProcessing: true });
        
        try {
          // Analyze content
          const analysis = await analyzeNoteContent(item.content, note.title);
          
          // Create suggestions
          for (const suggestion of analysis.suggestions) {
            await storage.createAiSuggestion({
              noteId: note.id,
              type: suggestion.type,
              content: suggestion.content,
              status: "pending",
              metadata: { 
                confidence: suggestion.confidence,
                reasoning: suggestion.metadata?.reasoning,
                autonomous: true
              }
            });
          }
          
          // Remove from queue
          await storage.deleteProcessingQueueItem(item.id);
        } catch (error) {
          console.error("Error processing queue item:", error);
          // Mark as not processing so it can be retried
          await storage.updateProcessingQueueItem(item.id, { isProcessing: false });
        }
      }
    }
  } catch (error) {
    console.error("Error in processAIQueue:", error);
  }
}
