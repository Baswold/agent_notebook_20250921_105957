import { useState, useEffect } from "react";
import { NotesListSidebar } from "@/components/notes-list-sidebar";
import { NoteEditor } from "@/components/note-editor";
import { AILifelineSidebar } from "@/components/ai-lifeline-sidebar";
import { CommandPalette } from "@/components/command-palette";
import { useNote } from "@/hooks/use-notes";

export default function Home() {
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [autonomousMode, setAutonomousMode] = useState(() => {
    const saved = localStorage.getItem("autonomousMode");
    return saved !== null ? JSON.parse(saved) : true;
  });
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [isAIProcessing, setIsAIProcessing] = useState(false);

  const { data: activeNote } = useNote(activeNoteId || "");

  useEffect(() => {
    localStorage.setItem("autonomousMode", JSON.stringify(autonomousMode));
  }, [autonomousMode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCommandPaletteOpen(true);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Simulate AI processing state
  useEffect(() => {
    if (autonomousMode && activeNote?.content) {
      setIsAIProcessing(true);
      const timer = setTimeout(() => setIsAIProcessing(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [autonomousMode, activeNote?.content]);

  return (
    <div className="flex h-screen overflow-hidden" data-testid="app-layout">
      <NotesListSidebar
        activeNoteId={activeNoteId}
        onNoteSelect={setActiveNoteId}
      />
      
      <NoteEditor
        note={activeNote || null}
        autonomousMode={autonomousMode}
        onAutonomousModeToggle={() => setAutonomousMode(!autonomousMode)}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
      />
      
      <AILifelineSidebar
        noteId={activeNoteId}
        isProcessing={isAIProcessing}
      />
      
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        noteId={activeNoteId}
        noteContent={activeNote?.content || ""}
      />
    </div>
  );
}
