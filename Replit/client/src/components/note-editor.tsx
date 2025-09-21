import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { 
  Bold, 
  Italic, 
  Underline, 
  List, 
  ListOrdered, 
  Terminal,
  Activity
} from "lucide-react";
import { useUpdateNote } from "@/hooks/use-notes";
import { formatSelection, createList, getWordCount } from "@/lib/editor";
import type { Note } from "@shared/schema";

interface NoteEditorProps {
  note: Note | null;
  autonomousMode: boolean;
  onAutonomousModeToggle: () => void;
  onOpenCommandPalette: () => void;
}

export function NoteEditor({ 
  note, 
  autonomousMode, 
  onAutonomousModeToggle, 
  onOpenCommandPalette 
}: NoteEditorProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [wordCount, setWordCount] = useState(0);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  
  const editorRef = useRef<HTMLDivElement>(null);
  const updateNoteMutation = useUpdateNote();
  
  // Auto-save timer
  const saveTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.content);
      setWordCount(getWordCount(note.content));
      setLastSaved(note.updatedAt ? new Date(note.updatedAt) : null);
      
      // Update editor content
      if (editorRef.current) {
        editorRef.current.innerHTML = note.content;
      }
    }
  }, [note?.id]);

  const handleTitleChange = (newTitle: string) => {
    setTitle(newTitle);
    debouncedSave(newTitle, content);
  };

  const handleContentChange = () => {
    if (!editorRef.current || !note) return;
    
    const newContent = editorRef.current.innerHTML;
    setContent(newContent);
    setWordCount(getWordCount(editorRef.current.textContent || ""));
    debouncedSave(title, newContent);
  };

  const debouncedSave = (currentTitle: string, currentContent: string) => {
    if (!note) return;
    
    clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      updateNoteMutation.mutate({
        id: note.id,
        data: { title: currentTitle, content: currentContent }
      });
      setLastSaved(new Date());
    }, 1000);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Command palette shortcut
    if ((e.metaKey || e.ctrlKey) && e.key === "k") {
      e.preventDefault();
      onOpenCommandPalette();
    }
    
    // Format shortcuts
    if (e.metaKey || e.ctrlKey) {
      switch (e.key) {
        case "b":
          e.preventDefault();
          formatSelection("bold");
          break;
        case "i":
          e.preventDefault();
          formatSelection("italic");
          break;
        case "u":
          e.preventDefault();
          formatSelection("underline");
          break;
      }
    }
  };

  if (!note) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <div className="text-center">
          <h2 className="text-2xl font-semibold text-muted-foreground mb-2">No Note Selected</h2>
          <p className="text-muted-foreground">Create a new note or select an existing one to start writing</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* Top Bar */}
      <div className="h-16 border-b border-border flex items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-semibold" data-testid="text-note-title">{title}</h2>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span data-testid="text-word-count">{wordCount} words</span>
            <span>•</span>
            <span data-testid="text-last-saved">
              {lastSaved ? `Saved ${getTimeAgo(lastSaved)}` : "Not saved"}
            </span>
            {updateNoteMutation.isPending && (
              <>
                <span>•</span>
                <span className="text-primary">Saving...</span>
              </>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Autonomous Mode Toggle */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Autonomous Mode</span>
            <Switch 
              checked={autonomousMode}
              onCheckedChange={onAutonomousModeToggle}
              data-testid="switch-autonomous-mode"
            />
            {autonomousMode && (
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" title="AI is actively processing" />
            )}
          </div>
          
          {/* Command Palette Trigger */}
          <Button 
            variant="outline" 
            onClick={onOpenCommandPalette}
            data-testid="button-command-palette"
          >
            <Terminal className="w-4 h-4 mr-2" />
            Commands
            <Badge variant="secondary" className="ml-2 text-xs">⌘K</Badge>
          </Button>
        </div>
      </div>
      
      {/* Editor Content */}
      <div className="flex-1 p-6">
        <div className="max-w-4xl mx-auto">
          {/* Title Input */}
          <Input
            type="text"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            className="text-3xl font-bold bg-transparent border-none outline-none w-full mb-6 p-0 focus-visible:ring-0 focus-visible:ring-offset-0"
            placeholder="Untitled Note"
            data-testid="input-note-title"
          />
          
          {/* Rich Text Editor */}
          <div
            ref={editorRef}
            contentEditable
            className="editor-content prose prose-lg max-w-none min-h-[500px] focus:outline-none"
            onInput={handleContentChange}
            onKeyDown={handleKeyDown}
            placeholder="Start writing your ideas..."
            data-testid="editor-content"
            suppressContentEditableWarning
          />
        </div>
      </div>
      
      {/* Formatting Toolbar */}
      <div className="border-t border-border p-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-2">
            <div className="flex items-center border border-border rounded-md">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => formatSelection("bold")}
                data-testid="button-format-bold"
              >
                <Bold className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => formatSelection("italic")}
                data-testid="button-format-italic"
              >
                <Italic className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => formatSelection("underline")}
                data-testid="button-format-underline"
              >
                <Underline className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="flex items-center border border-border rounded-md">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => createList(false)}
                data-testid="button-bullet-list"
              >
                <List className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => createList(true)}
                data-testid="button-numbered-list"
              >
                <ListOrdered className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-xs text-muted-foreground">Type / for commands</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function getTimeAgo(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const seconds = Math.floor(diff / 1000);
  
  if (seconds < 60) return `${seconds}s ago`;
  
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
