import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Moon, Sun } from "lucide-react";
import { useTheme } from "./theme-provider";
import { useNotes, useCreateNote } from "@/hooks/use-notes";
import { useAiSuggestions } from "@/hooks/use-ai-suggestions";
import type { Note } from "@shared/schema";

interface NotesListSidebarProps {
  activeNoteId: string | null;
  onNoteSelect: (noteId: string) => void;
}

export function NotesListSidebar({ activeNoteId, onNoteSelect }: NotesListSidebarProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const { theme, toggleTheme } = useTheme();
  
  const { data: notes = [], isLoading } = useNotes();
  const createNoteMutation = useCreateNote();

  const filteredNotes = notes.filter(note =>
    note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    note.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCreateNote = async () => {
    try {
      const newNote = await createNoteMutation.mutateAsync({
        title: "Untitled Note",
        content: "",
      });
      onNoteSelect(newNote.id);
    } catch (error) {
      console.error("Failed to create note:", error);
    }
  };

  return (
    <div className="w-80 bg-muted/30 border-r border-border flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-semibold text-foreground">Agentic Notebook</h1>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={toggleTheme}
            data-testid="button-toggle-theme"
          >
            {theme === "light" ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </Button>
        </div>
        
        {/* New Note Button */}
        <Button 
          className="w-full mb-3" 
          onClick={handleCreateNote}
          disabled={createNoteMutation.isPending}
          data-testid="button-create-note"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Note
        </Button>
        
        {/* Search */}
        <div className="relative">
          <Input
            type="text"
            placeholder="Search notes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
            data-testid="input-search-notes"
          />
          <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
        </div>
      </div>
      
      {/* Notes List */}
      <div className="flex-1 overflow-y-auto p-2">
        {isLoading ? (
          <div className="p-4 text-center text-muted-foreground">Loading notes...</div>
        ) : filteredNotes.length === 0 ? (
          <div className="p-4 text-center text-muted-foreground">
            {searchTerm ? "No notes match your search" : "No notes yet. Create your first note!"}
          </div>
        ) : (
          filteredNotes.map((note) => (
            <NoteListItem
              key={note.id}
              note={note}
              isActive={note.id === activeNoteId}
              onSelect={onNoteSelect}
            />
          ))
        )}
      </div>
    </div>
  );
}

interface NoteListItemProps {
  note: Note;
  isActive: boolean;
  onSelect: (noteId: string) => void;
}

function NoteListItem({ note, isActive, onSelect }: NoteListItemProps) {
  const { data: suggestions = [] } = useAiSuggestions(note.id);
  const pendingSuggestions = suggestions.filter(s => s.status === "pending");
  
  const timeAgo = getTimeAgo(note.updatedAt!);
  const preview = note.content.replace(/<[^>]*>/g, "").substring(0, 100) || "No content";

  return (
    <Card 
      className={`p-3 mb-2 cursor-pointer transition-colors ${
        isActive ? "bg-accent border-border" : "hover:bg-accent/50"
      }`}
      onClick={() => onSelect(note.id)}
      data-testid={`card-note-${note.id}`}
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className="font-medium text-sm line-clamp-1" data-testid={`text-note-title-${note.id}`}>
          {note.title}
        </h3>
        <div className="flex items-center gap-1">
          {pendingSuggestions.length > 0 && (
            <div 
              className="w-2 h-2 bg-green-500 rounded-full animate-pulse" 
              title="AI Processing"
            />
          )}
          <span className="text-xs text-muted-foreground" data-testid={`text-note-time-${note.id}`}>
            {timeAgo}
          </span>
        </div>
      </div>
      <p className="text-xs text-muted-foreground line-clamp-2" data-testid={`text-note-preview-${note.id}`}>
        {preview}
      </p>
      {pendingSuggestions.length > 0 && (
        <div className="flex items-center gap-2 mt-2">
          <Badge variant="secondary" className="text-xs" data-testid={`badge-suggestions-${note.id}`}>
            {pendingSuggestions.length} AI suggestion{pendingSuggestions.length !== 1 ? "s" : ""}
          </Badge>
        </div>
      )}
    </Card>
  );
}

function getTimeAgo(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
