import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const notes = pgTable("notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull().default("Untitled Note"),
  content: text("content").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  wordCount: varchar("word_count").default("0"),
});

export const aiSuggestions = pgTable("ai_suggestions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  noteId: varchar("note_id").notNull().references(() => notes.id, { onDelete: "cascade" }),
  type: varchar("type").notNull(), // "research", "plan", "clarify", "expand", "auto"
  content: text("content").notNull(),
  status: varchar("status").notNull().default("pending"), // "pending", "accepted", "dismissed"
  createdAt: timestamp("created_at").defaultNow(),
  metadata: jsonb("metadata"), // Additional data like sources, confidence, etc.
});

export const aiProcessingQueue = pgTable("ai_processing_queue", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  noteId: varchar("note_id").notNull().references(() => notes.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  type: varchar("type").notNull(), // "autonomous", "command"
  isProcessing: boolean("is_processing").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertNoteSchema = createInsertSchema(notes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAiSuggestionSchema = createInsertSchema(aiSuggestions).omit({
  id: true,
  createdAt: true,
});

export const insertAiProcessingQueueSchema = createInsertSchema(aiProcessingQueue).omit({
  id: true,
  createdAt: true,
});

export type Note = typeof notes.$inferSelect;
export type InsertNote = z.infer<typeof insertNoteSchema>;
export type AiSuggestion = typeof aiSuggestions.$inferSelect;
export type InsertAiSuggestion = z.infer<typeof insertAiSuggestionSchema>;
export type AiProcessingQueue = typeof aiProcessingQueue.$inferSelect;
export type InsertAiProcessingQueue = z.infer<typeof insertAiProcessingQueueSchema>;
