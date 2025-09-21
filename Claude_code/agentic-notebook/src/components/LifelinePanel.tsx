'use client';

import { Note, LifelineEntry } from '@/types';
import { cn, formatDate } from '@/lib/utils';
import {
  MagnifyingGlassIcon,
  LightBulbIcon,
  DocumentMagnifyingGlassIcon,
  RectangleGroupIcon,
  LinkIcon,
  SparklesIcon,
  ClockIcon,
} from '@heroicons/react/24/outline';

interface LifelinePanelProps {
  note: Note | null;
  isProcessing: boolean;
}

const ENTRY_ICONS = {
  research: MagnifyingGlassIcon,
  expansion: LightBulbIcon,
  clarification: DocumentMagnifyingGlassIcon,
  plan: RectangleGroupIcon,
  connection: LinkIcon,
  suggestion: SparklesIcon,
};

const ENTRY_COLORS = {
  research: 'text-blue-600 bg-blue-100 dark:text-blue-400 dark:bg-blue-900/20',
  expansion: 'text-yellow-600 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-900/20',
  clarification: 'text-green-600 bg-green-100 dark:text-green-400 dark:bg-green-900/20',
  plan: 'text-purple-600 bg-purple-100 dark:text-purple-400 dark:bg-purple-900/20',
  connection: 'text-orange-600 bg-orange-100 dark:text-orange-400 dark:bg-orange-900/20',
  suggestion: 'text-pink-600 bg-pink-100 dark:text-pink-400 dark:bg-pink-900/20',
};

export default function LifelinePanel({ note, isProcessing }: LifelinePanelProps) {
  if (!note) {
    return (
      <div className="h-full bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <SparklesIcon className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
          <p className="text-lg font-medium text-gray-600 dark:text-gray-400 mb-2">
            AI Lifeline
          </p>
          <p className="text-gray-500 dark:text-gray-500 text-sm">
            AI insights and expansions will appear here
          </p>
        </div>
      </div>
    );
  }

  const sortedLifeline = [...note.lifeline].sort(
    (a, b) => b.timestamp.getTime() - a.timestamp.getTime()
  );

  return (
    <div className="h-full flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-2">
          <SparklesIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            AI Lifeline
          </h2>
          {isProcessing && (
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
          )}
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          {sortedLifeline.length} {sortedLifeline.length === 1 ? 'insight' : 'insights'}
        </p>
      </div>

      {/* Timeline */}
      <div className="flex-1 overflow-y-auto">
        {sortedLifeline.length === 0 ? (
          <div className="p-8 text-center">
            <ClockIcon className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
            <p className="text-gray-500 dark:text-gray-400 mb-2">
              No AI insights yet
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500">
              Start writing and AI will help develop your ideas
            </p>
          </div>
        ) : (
          <div className="p-4 space-y-4">
            {sortedLifeline.map((entry) => (
              <LifelineEntryCard key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface LifelineEntryCardProps {
  entry: LifelineEntry;
}

function LifelineEntryCard({ entry }: LifelineEntryCardProps) {
  const Icon = ENTRY_ICONS[entry.type];
  const colorClasses = ENTRY_COLORS[entry.type];

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-gray-100 dark:border-gray-700">
        <div className="flex items-center space-x-2">
          <div className={cn('p-1.5 rounded-lg', colorClasses)}>
            <Icon className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-medium text-gray-900 dark:text-white capitalize">
              {entry.type}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {formatDate(entry.timestamp)}
              {entry.isAuto && (
                <span className="ml-2 px-2 py-0.5 bg-blue-100 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-full text-xs">
                  Auto
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-3">
        <div className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
          {entry.content}
        </div>
        
        {entry.citations && entry.citations.length > 0 && (
          <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
            <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">
              Sources:
            </div>
            <div className="space-y-1">
              {entry.citations.map((citation, index) => (
                <div key={index} className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">
                  {citation}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}