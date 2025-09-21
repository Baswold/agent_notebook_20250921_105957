'use client';

import { Note } from '@/types';
import { cn, formatDate } from '@/lib/utils';
import { PlusIcon, DocumentTextIcon } from '@heroicons/react/24/outline';

interface NotesPanelProps {
  notes: Note[];
  activeNoteId: string | null;
  onSelectNote: (noteId: string) => void;
  onCreateNote: () => void;
  onDeleteNote: (noteId: string) => void;
}

export default function NotesPanel({
  notes,
  activeNoteId,
  onSelectNote,
  onCreateNote,
  onDeleteNote,
}: NotesPanelProps) {
  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Notes
          </h2>
          <button
            onClick={onCreateNote}
            className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            title="Create new note"
          >
            <PlusIcon className="w-5 h-5" />
          </button>
        </div>
        
        <div className="text-sm text-gray-500 dark:text-gray-400">
          {notes.length} {notes.length === 1 ? 'note' : 'notes'}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {notes.length === 0 ? (
          <div className="p-8 text-center">
            <DocumentTextIcon className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              No notes yet
            </p>
            <button
              onClick={onCreateNote}
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <PlusIcon className="w-4 h-4 mr-2" />
              Create your first note
            </button>
          </div>
        ) : (
          <div className="p-2">
            {notes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                isActive={activeNoteId === note.id}
                onClick={() => onSelectNote(note.id)}
                onDelete={() => onDeleteNote(note.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface NoteCardProps {
  note: Note;
  isActive: boolean;
  onClick: () => void;
  onDelete: () => void;
}

function NoteCard({ note, isActive, onClick, onDelete }: NoteCardProps) {
  const preview = (note.content || '')
    .replace(/[#*`]/g, '')
    .substring(0, 120);

  return (
    <div
      className={cn(
        'p-3 rounded-lg cursor-pointer transition-all duration-200 mb-2',
        'hover:bg-gray-50 dark:hover:bg-gray-700',
        isActive && 'bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-600'
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <h3 className={cn(
            'font-medium text-sm truncate',
            isActive 
              ? 'text-blue-900 dark:text-blue-100' 
              : 'text-gray-900 dark:text-white'
          )}>
            {(note.title && note.title.trim()) ? note.title : 'Untitled Note'}
          </h3>
          
          {preview && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
              {preview}...
            </p>
          )}
          
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-gray-400 dark:text-gray-500">
              {formatDate(note.updatedAt)}
            </span>
            
            {note.lifeline.length > 0 && (
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 bg-green-500 rounded-full" />
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  {note.lifeline.length}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
