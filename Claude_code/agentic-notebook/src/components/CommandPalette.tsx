'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Note, SlashCommand } from '@/types';

export interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  activeNote: Note | null;
  onCommand: (command: SlashCommand, note: Note) => void;
  onCreateNote: () => void;
  onExport: (format: 'markdown' | 'pdf') => void;
}

interface Command {
  id: string;
  label: string;
  description: string;
  category: 'ai' | 'note' | 'export' | 'navigation';
  icon: string;
  keywords: string[];
  action: () => void;
  shortcut?: string;
}

export default function CommandPalette({
  isOpen,
  onClose,
  activeNote,
  onCommand,
  onCreateNote,
  onExport,
}: CommandPaletteProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const commandListRef = useRef<HTMLDivElement>(null);

  // Define all available commands
  const allCommands: Command[] = [
    // AI Commands
    {
      id: 'research',
      label: '/research',
      description: 'Research the selected topic automatically',
      category: 'ai',
      icon: '🔍',
      keywords: ['search', 'find', 'investigate', 'study'],
      action: () => {
        if (activeNote) {
          onCommand('research', activeNote);
          onClose();
        }
      },
      shortcut: 'Alt+R',
    },
    {
      id: 'plan',
      label: '/plan',
      description: 'Create a structured plan from your ideas',
      category: 'ai',
      icon: '📋',
      keywords: ['organize', 'structure', 'outline', 'roadmap'],
      action: () => {
        if (activeNote) {
          onCommand('plan', activeNote);
          onClose();
        }
      },
      shortcut: 'Alt+P',
    },
    {
      id: 'clarify',
      label: '/clarify',
      description: 'Get clarification on vague concepts',
      category: 'ai',
      icon: '💡',
      keywords: ['explain', 'understand', 'elaborate', 'details'],
      action: () => {
        if (activeNote) {
          onCommand('clarify', activeNote);
          onClose();
        }
      },
      shortcut: 'Alt+C',
    },
    {
      id: 'expand',
      label: '/expand',
      description: 'Expand on the current topic with details',
      category: 'ai',
      icon: '📝',
      keywords: ['elaborate', 'extend', 'detail', 'develop'],
      action: () => {
        if (activeNote) {
          onCommand('expand', activeNote);
          onClose();
        }
      },
      shortcut: 'Alt+E',
    },
    {
      id: 'business',
      label: '/business',
      description: 'Analyze business potential and strategy',
      category: 'ai',
      icon: '💼',
      keywords: ['market', 'strategy', 'revenue', 'monetize'],
      action: () => {
        if (activeNote) {
          onCommand('business', activeNote);
          onClose();
        }
      },
    },
    {
      id: 'creative',
      label: '/creative',
      description: 'Develop creative elements and storytelling',
      category: 'ai',
      icon: '🎨',
      keywords: ['story', 'narrative', 'character', 'plot'],
      action: () => {
        if (activeNote) {
          onCommand('creative', activeNote);
          onClose();
        }
      },
    },
    {
      id: 'analyze',
      label: '/analyze',
      description: 'Deep analytical breakdown and insights',
      category: 'ai',
      icon: '📊',
      keywords: ['examine', 'investigate', 'breakdown', 'assessment'],
      action: () => {
        if (activeNote) {
          onCommand('analyze', activeNote);
          onClose();
        }
      },
    },
    {
      id: 'cleanup',
      label: '/cleanup',
      description: 'Refine and improve content clarity',
      category: 'ai',
      icon: '✨',
      keywords: ['improve', 'refine', 'polish', 'edit'],
      action: () => {
        if (activeNote) {
          onCommand('cleanup', activeNote);
          onClose();
        }
      },
    },

    // Note Commands
    {
      id: 'new-note',
      label: 'New Note',
      description: 'Create a new note',
      category: 'note',
      icon: '➕',
      keywords: ['create', 'add', 'start'],
      action: () => {
        onCreateNote();
        onClose();
      },
      shortcut: 'Ctrl+N',
    },

    // Export Commands
    {
      id: 'export-markdown',
      label: 'Export as Markdown',
      description: 'Download note as .md file',
      category: 'export',
      icon: '📥',
      keywords: ['download', 'save', 'md'],
      action: () => {
        onExport('markdown');
        onClose();
      },
    },
    {
      id: 'export-pdf',
      label: 'Export as PDF',
      description: 'Download note as PDF file',
      category: 'export',
      icon: '📄',
      keywords: ['download', 'save', 'print'],
      action: () => {
        onExport('pdf');
        onClose();
      },
    },
  ];

  // Filter commands based on search query
  const filteredCommands = allCommands.filter((command) => {
    const query = searchQuery.toLowerCase();
    return (
      command.label.toLowerCase().includes(query) ||
      command.description.toLowerCase().includes(query) ||
      command.keywords.some((keyword) => keyword.toLowerCase().includes(query))
    );
  });

  // Group commands by category
  const groupedCommands = filteredCommands.reduce((groups, command) => {
    if (!groups[command.category]) {
      groups[command.category] = [];
    }
    groups[command.category].push(command);
    return groups;
  }, {} as Record<string, Command[]>);

  // Reset selected index when filtered commands change
  useEffect(() => {
    setSelectedIndex(0);
  }, [searchQuery]);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) => Math.min(prev + 1, filteredCommands.length - 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) => Math.max(prev - 1, 0));
          break;
        case 'Enter':
          e.preventDefault();
          if (filteredCommands[selectedIndex]) {
            filteredCommands[selectedIndex].action();
          }
          break;
        case 'Escape':
          e.preventDefault();
          onClose();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, filteredCommands, onClose]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Scroll selected command into view
  useEffect(() => {
    if (commandListRef.current) {
      const selectedElement = commandListRef.current.querySelector(`[data-index="${selectedIndex}"]`);
      if (selectedElement) {
        selectedElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [selectedIndex]);

  if (!isOpen) return null;

  const categoryLabels: Record<string, string> = {
    ai: 'AI Commands',
    note: 'Note Actions',
    export: 'Export Options',
    navigation: 'Navigation',
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-40 animate-fade-in"
        onClick={onClose}
      />

      {/* Command Palette */}
      <div className="fixed top-1/4 left-1/2 -translate-x-1/2 w-full max-w-2xl z-50 animate-slide-up">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          {/* Search Input */}
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="relative">
              <span className="absolute left-3 top-3 text-gray-400">🔍</span>
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Type a command or search..."
                className="w-full pl-10 pr-4 py-2 bg-transparent border-none outline-none text-gray-900 dark:text-gray-100 placeholder-gray-500"
              />
            </div>
          </div>

          {/* Commands List */}
          <div
            ref={commandListRef}
            className="max-h-96 overflow-y-auto p-2"
          >
            {filteredCommands.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                No commands found for "{searchQuery}"
              </div>
            ) : (
              Object.entries(groupedCommands).map(([category, commands]) => (
                <div key={category} className="mb-4 last:mb-0">
                  <div className="px-3 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    {categoryLabels[category] || category}
                  </div>
                  <div className="space-y-1">
                    {commands.map((command, index) => {
                      const globalIndex = filteredCommands.indexOf(command);
                      const isSelected = globalIndex === selectedIndex;

                      return (
                        <div
                          key={command.id}
                          data-index={globalIndex}
                          onClick={command.action}
                          className={`
                            flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer transition-colors
                            ${
                              isSelected
                                ? 'bg-blue-500 text-white'
                                : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                            }
                          `}
                        >
                          <span className="text-2xl flex-shrink-0">{command.icon}</span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className="font-medium truncate">{command.label}</span>
                              {command.shortcut && (
                                <span
                                  className={`
                                    text-xs px-2 py-1 rounded
                                    ${
                                      isSelected
                                        ? 'bg-blue-600 text-blue-100'
                                        : 'bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300'
                                    }
                                  `}
                                >
                                  {command.shortcut}
                                </span>
                              )}
                            </div>
                            <p
                              className={`
                                text-sm truncate
                                ${isSelected ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400'}
                              `}
                            >
                              {command.description}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="p-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <kbd className="px-2 py-1 bg-white dark:bg-gray-800 rounded border border-gray-300 dark:border-gray-600">↑</kbd>
                  <kbd className="px-2 py-1 bg-white dark:bg-gray-800 rounded border border-gray-300 dark:border-gray-600">↓</kbd>
                  Navigate
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-2 py-1 bg-white dark:bg-gray-800 rounded border border-gray-300 dark:border-gray-600">↵</kbd>
                  Select
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-2 py-1 bg-white dark:bg-gray-800 rounded border border-gray-300 dark:border-gray-600">Esc</kbd>
                  Close
                </span>
              </div>
              <span>{filteredCommands.length} commands</span>
            </div>
          </div>
        </div>
      </div>

      {/* Animations */}
      <style jsx>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes slide-up {
          from {
            opacity: 0;
            transform: translate(-50%, 20px);
          }
          to {
            opacity: 1;
            transform: translate(-50%, 0);
          }
        }

        .animate-fade-in {
          animation: fade-in 0.2s ease-out;
        }

        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>
    </>
  );
}
