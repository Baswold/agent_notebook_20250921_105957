'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { Note, SlashCommand } from '@/types';
import { cn } from '@/lib/utils';
import { 
  MagnifyingGlassIcon, 
  LightBulbIcon, 
  DocumentMagnifyingGlassIcon,
  RectangleGroupIcon 
} from '@heroicons/react/24/outline';

interface NoteEditorProps {
  note: Note | null;
  onUpdateNote: (note: Note) => void;
  onSlashCommand: (command: SlashCommand, note: Note) => void;
  isProcessing: boolean;
}

const SLASH_COMMANDS = [
  { command: 'research' as SlashCommand, icon: MagnifyingGlassIcon, label: 'Research topic' },
  { command: 'expand' as SlashCommand, icon: LightBulbIcon, label: 'Expand ideas' },
  { command: 'clarify' as SlashCommand, icon: DocumentMagnifyingGlassIcon, label: 'Clarify concepts' },
  { command: 'plan' as SlashCommand, icon: RectangleGroupIcon, label: 'Create plan' },
];

export default function NoteEditor({ 
  note, 
  onUpdateNote, 
  onSlashCommand, 
  isProcessing 
}: NoteEditorProps) {
  const [title, setTitle] = useState(note?.title || '');
  const [content, setContent] = useState(note?.content || '');
  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [slashMenuPosition, setSlashMenuPosition] = useState({ x: 0, y: 0 });
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.content);
    }
  }, [note]);

  const handleTitleChange = useCallback((newTitle: string) => {
    setTitle(newTitle);
    if (note) {
      const updatedNote = {
        ...note,
        title: newTitle || 'Untitled Note',
        updatedAt: new Date(),
      };
      onUpdateNote(updatedNote);
    }
  }, [note, onUpdateNote]);

  const handleContentChange = useCallback((newContent: string) => {
    setContent(newContent);
    
    // Check for slash commands
    const lastChar = newContent.slice(-1);
    const beforeCursor = newContent.substring(0, newContent.length);
    const lastSlashIndex = beforeCursor.lastIndexOf('/');
    
    if (lastChar === '/' && textareaRef.current) {
      const rect = textareaRef.current.getBoundingClientRect();
      setSlashMenuPosition({ x: rect.left, y: rect.bottom });
      setShowSlashMenu(true);
    } else if (showSlashMenu && lastSlashIndex === -1) {
      setShowSlashMenu(false);
    }

    if (note) {
      const updatedNote = {
        ...note,
        content: newContent,
        updatedAt: new Date(),
      };
      onUpdateNote(updatedNote);
    }
  }, [note, onUpdateNote, showSlashMenu]);

  const handleSlashCommand = (command: SlashCommand) => {
    if (!note) return;
    
    // Remove the slash from content
    const newContent = content.slice(0, -1);
    setContent(newContent);
    setShowSlashMenu(false);
    
    const updatedNote = { ...note, content: newContent };
    onSlashCommand(command, updatedNote);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape' && showSlashMenu) {
      setShowSlashMenu(false);
      e.preventDefault();
    }
  };

  if (!note) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <DocumentMagnifyingGlassIcon className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
          <p className="text-xl font-medium text-gray-600 dark:text-gray-400 mb-2">
            Select a note to start writing
          </p>
          <p className="text-gray-500 dark:text-gray-500">
            Your ideas will come to life with AI assistance
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-800 relative">
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-gray-700 p-6">
        <input
          ref={titleRef}
          type="text"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          placeholder="Note title..."
          className="w-full text-2xl font-bold bg-transparent border-none outline-none text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
        />
        <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          Last updated {note.updatedAt.toLocaleString()}
          {isProcessing && (
            <span className="ml-2 text-blue-600 dark:text-blue-400">
              • AI processing...
            </span>
          )}
        </div>
      </div>

      {/* Content Editor */}
      <div className="flex-1 p-6">
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => handleContentChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Start writing your ideas... Use / for AI commands"
          className="w-full h-full bg-transparent border-none outline-none resize-none text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 text-base leading-relaxed"
          style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
        />
      </div>

      {/* Slash Command Menu */}
      {showSlashMenu && (
        <div
          className="absolute z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-2 min-w-48"
          style={{
            left: slashMenuPosition.x,
            top: slashMenuPosition.y + 5,
          }}
        >
          {SLASH_COMMANDS.map(({ command, icon: Icon, label }) => (
            <button
              key={command}
              onClick={() => handleSlashCommand(command)}
              className="w-full px-4 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center space-x-3 transition-colors"
            >
              <Icon className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              <div>
                <div className="text-sm font-medium text-gray-900 dark:text-white">
                  /{command}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {label}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}