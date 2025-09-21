'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { Note, SlashCommand, ContentBlock } from '@/types';
import { cn, createContentBlock } from '@/lib/utils';
import { 
  MagnifyingGlassIcon, 
  LightBulbIcon, 
  DocumentMagnifyingGlassIcon,
  RectangleGroupIcon,
  UserIcon,
  SparklesIcon,
  PlusIcon
} from '@heroicons/react/24/outline';
import VoiceInput from './VoiceInput';

interface CollaborativeEditorProps {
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
  { command: 'business' as SlashCommand, icon: DocumentMagnifyingGlassIcon, label: 'Business analysis' },
  { command: 'creative' as SlashCommand, icon: LightBulbIcon, label: 'Creative development' },
  { command: 'analyze' as SlashCommand, icon: MagnifyingGlassIcon, label: 'Deep analysis' },
  { command: 'cleanup' as SlashCommand, icon: DocumentMagnifyingGlassIcon, label: 'Clean & improve' },
];

export default function CollaborativeEditor({ 
  note, 
  onUpdateNote, 
  onSlashCommand, 
  isProcessing 
}: CollaborativeEditorProps) {
  const [title, setTitle] = useState(note?.title || '');
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [slashMenuPosition, setSlashMenuPosition] = useState({ x: 0, y: 0 });
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      // Auto-create first user block if note is empty
      if (note.blocks.length === 0) {
        const newBlock = createContentBlock('user', '');
        const updatedNote = {
          ...note,
          blocks: [newBlock],
          updatedAt: new Date(),
        };
        onUpdateNote(updatedNote);
        setActiveBlockId(newBlock.id);
      }
    }
  }, [note, onUpdateNote]);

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

  const handleBlockContentChange = useCallback((blockId: string, content: string) => {
    if (!note) return;

    const updatedBlocks = note.blocks.map(block =>
      block.id === blockId ? { ...block, content, timestamp: new Date() } : block
    );

    const updatedNote = {
      ...note,
      blocks: updatedBlocks,
      updatedAt: new Date(),
    };
    onUpdateNote(updatedNote);

    // Check for slash commands
    if (content.endsWith('/')) {
      setShowSlashMenu(true);
      // Position menu would need more sophisticated positioning logic
      setSlashMenuPosition({ x: 100, y: 200 });
    } else {
      setShowSlashMenu(false);
    }
  }, [note, onUpdateNote]);

  const handleAddBlock = useCallback((afterBlockId?: string) => {
    if (!note) return;

    const newBlock = createContentBlock('user', '');
    let updatedBlocks;

    if (afterBlockId) {
      const insertIndex = note.blocks.findIndex(b => b.id === afterBlockId) + 1;
      updatedBlocks = [
        ...note.blocks.slice(0, insertIndex),
        newBlock,
        ...note.blocks.slice(insertIndex)
      ];
    } else {
      updatedBlocks = [...note.blocks, newBlock];
    }

    const updatedNote = {
      ...note,
      blocks: updatedBlocks,
      updatedAt: new Date(),
    };
    onUpdateNote(updatedNote);
    setActiveBlockId(newBlock.id);
  }, [note, onUpdateNote]);

  const handleSlashCommand = (command: SlashCommand) => {
    if (!note) return;

    // Remove the slash from the active block
    if (activeBlockId) {
      const updatedBlocks = note.blocks.map(block =>
        block.id === activeBlockId 
          ? { ...block, content: block.content.slice(0, -1) }
          : block
      );
      
      const updatedNote = { ...note, blocks: updatedBlocks };
      onSlashCommand(command, updatedNote);
    }
    
    setShowSlashMenu(false);
  };

  const addAIResponse = useCallback((content: string) => {
    if (!note) return;

    const aiBlock = createContentBlock('ai', content);
    const updatedNote = {
      ...note,
      blocks: [...note.blocks, aiBlock],
      updatedAt: new Date(),
    };
    onUpdateNote(updatedNote);
  }, [note, onUpdateNote]);

  if (!note) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <DocumentMagnifyingGlassIcon className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
          <p className="text-xl font-medium text-gray-600 dark:text-gray-400 mb-2">
            Start a new collaborative note
          </p>
          <p className="text-gray-500 dark:text-gray-500">
            Write your ideas and AI will join the conversation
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
        <div className="mt-2 flex items-center justify-between">
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Last updated {note.updatedAt.toLocaleString()}
            {isProcessing && (
              <span className="ml-2 text-blue-600 dark:text-blue-400 flex items-center">
                • <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse mr-1"></div>
                AI collaborating...
              </span>
            )}
          </div>
          
          <VoiceInput 
            onTranscript={(text) => {
              const newBlock = createContentBlock('user', text);
              const updatedNote = {
                ...note,
                blocks: [...note.blocks, newBlock],
                updatedAt: new Date(),
              };
              onUpdateNote(updatedNote);
            }}
            isProcessing={isProcessing}
          />
        </div>
      </div>

      {/* Collaborative Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto space-y-4">
          {note.blocks.map((block, index) => (
            <ContentBlockComponent
              key={block.id}
              block={block}
              isActive={activeBlockId === block.id}
              onContentChange={(content) => handleBlockContentChange(block.id, content)}
              onFocus={() => setActiveBlockId(block.id)}
              onAddBlock={() => handleAddBlock(block.id)}
            />
          ))}
          
          {/* Add new block button */}
          <button
            onClick={() => handleAddBlock()}
            className="w-full p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg hover:border-gray-400 dark:hover:border-gray-500 transition-colors flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <PlusIcon className="w-5 h-5 mr-2" />
            Add new block
          </button>
        </div>
      </div>

      {/* Slash Command Menu */}
      {showSlashMenu && (
        <div
          className="absolute z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-2 min-w-48"
          style={{
            left: slashMenuPosition.x,
            top: slashMenuPosition.y,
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

interface ContentBlockComponentProps {
  block: ContentBlock;
  isActive: boolean;
  onContentChange: (content: string) => void;
  onFocus: () => void;
  onAddBlock: () => void;
}

function ContentBlockComponent({
  block,
  isActive,
  onContentChange,
  onFocus,
  onAddBlock,
}: ContentBlockComponentProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [block.content]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      onAddBlock();
    }
  };

  return (
    <div
      className={cn(
        'group relative rounded-lg border transition-all duration-200',
        isActive 
          ? 'border-blue-500 shadow-lg' 
          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600',
        block.type === 'ai' 
          ? 'bg-blue-50 dark:bg-blue-900/10' 
          : 'bg-white dark:bg-gray-800'
      )}
    >
      {/* Block Header */}
      <div className="flex items-center justify-between p-3 border-b border-gray-100 dark:border-gray-700">
        <div className="flex items-center space-x-2">
          {block.type === 'ai' ? (
            <SparklesIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          ) : (
            <UserIcon className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          )}
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300 capitalize">
            {block.type === 'ai' ? 'AI Collaborator' : 'You'}
          </span>
        </div>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {block.timestamp instanceof Date 
            ? block.timestamp.toLocaleTimeString() 
            : new Date(block.timestamp).toLocaleTimeString()}
        </span>
      </div>

      {/* Block Content */}
      <div className="p-4">
        {block.type === 'user' ? (
          <textarea
            ref={textareaRef}
            value={block.content}
            onChange={(e) => onContentChange(e.target.value)}
            onFocus={onFocus}
            onKeyDown={handleKeyDown}
            placeholder="Start writing your ideas... AI will collaborate automatically"
            className="w-full bg-transparent border-none outline-none resize-none text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 text-base leading-relaxed min-h-[60px]"
            style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
          />
        ) : (
          <div className="prose prose-gray dark:prose-invert max-w-none">
            <div className="text-gray-800 dark:text-gray-200 text-base leading-relaxed whitespace-pre-wrap">
              {block.content}
            </div>
          </div>
        )}
      </div>

      {/* Add Block Button (visible on hover) */}
      <button
        onClick={onAddBlock}
        className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 rounded-full p-2"
        title="Add block below (⌘ + Enter)"
      >
        <PlusIcon className="w-4 h-4 text-gray-600 dark:text-gray-400" />
      </button>
    </div>
  );
}