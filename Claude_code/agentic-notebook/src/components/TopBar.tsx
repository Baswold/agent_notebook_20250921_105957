'use client';

import { useState, useEffect } from 'react';
import { 
  SparklesIcon, 
  CommandLineIcon,
  MoonIcon,
  SunIcon,
  Cog6ToothIcon,
  Bars3Icon 
} from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';
import { AISettings, DisplaySettings } from '@/types';
import SettingsMenu from '@/components/SettingsMenu';

interface TopBarProps {
  autonomousMode: boolean;
  onToggleAutonomous: (enabled: boolean) => void;
  onOpenCommandPalette: () => void;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  aiPanelOpen?: boolean;
  onToggleAIPanel?: () => void;
  onImprove?: () => void;
  aiSettings?: AISettings;
  onSettingsChange?: (settings: AISettings) => void;
  displaySettings?: DisplaySettings;
  onDisplaySettingsChange?: (settings: DisplaySettings) => void;
}

export default function TopBar({ 
  autonomousMode, 
  onToggleAutonomous, 
  onOpenCommandPalette,
  sidebarCollapsed,
  onToggleSidebar,
  aiPanelOpen,
  onToggleAIPanel,
  onImprove,
  aiSettings,
  onSettingsChange,
  displaySettings,
  onDisplaySettingsChange
}: TopBarProps) {
  const [darkMode, setDarkMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Ensure default provider is Claude if none set yet
  useEffect(() => {
    try {
      if (!localStorage.getItem('aiProvider')) {
        localStorage.setItem('aiProvider', 'anthropic');
      }
    } catch {}
  }, []);

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle('dark');
  };

  return (
    <div className="h-16 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-6">
      {/* Logo and Title */}
      <div className="flex items-center space-x-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          title="Toggle sidebar"
        >
          <Bars3Icon className="w-5 h-5" />
        </button>
        
        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
          <SparklesIcon className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
            Agentic Notebook
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            AI-powered note taking
          </p>
        </div>
      </div>

      {/* Center Controls */}
      <div className="flex items-center space-x-4">
        {/* Autonomous Mode Toggle */}
        <div className="flex items-center space-x-3">
          <span className="text-sm text-gray-600 dark:text-gray-400">
            Autonomous Mode
          </span>
          <button
            onClick={() => onToggleAutonomous(!autonomousMode)}
            className={cn(
              'relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ease-in-out',
              autonomousMode 
                ? 'bg-blue-600' 
                : 'bg-gray-200 dark:bg-gray-700'
            )}
            aria-pressed={autonomousMode}
            aria-label="Toggle autonomous mode"
          >
            <span
              className={cn(
                'inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ease-in-out',
                autonomousMode ? 'translate-x-6' : 'translate-x-1'
              )}
            />
          </button>
          {autonomousMode && (
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-xs text-green-600 dark:text-green-400 font-medium">
                Active
              </span>
            </div>
          )}
        </div>

        {/* AI Panel Toggle */}
        {onToggleAIPanel && (
          <button
            onClick={onToggleAIPanel}
            className={cn(
              'inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg transition-colors',
              aiPanelOpen ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            )}
            title="Toggle AI panel"
          >
            <SparklesIcon className="w-4 h-4" />
            <span className="text-sm">AI</span>
          </button>
        )}

        {/* Improve (two-pass) */}
        {onImprove && (
          <button
            onClick={onImprove}
            className="inline-flex items-center space-x-2 px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            title="Analyze then Improve"
          >
            <SparklesIcon className="w-4 h-4" />
            <span className="text-sm">Improve</span>
          </button>
        )}

        {/* Command Palette Button */}
        <button
          onClick={onOpenCommandPalette}
          className="inline-flex items-center space-x-2 px-3 py-1.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          title="Open command palette (⌘K)"
        >
          <CommandLineIcon className="w-4 h-4" />
          <span className="text-sm">Commands</span>
          <span className="text-xs text-gray-500 dark:text-gray-400 ml-1">
            ⌘K
          </span>
        </button>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-2">
        {/* Dark Mode Toggle */}
        <button
          onClick={toggleDarkMode}
          className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          title="Toggle dark mode"
        >
          {darkMode ? (
            <SunIcon className="w-5 h-5" />
          ) : (
            <MoonIcon className="w-5 h-5" />
          )}
        </button>

        {/* Settings */}
        <button
          onClick={() => setSettingsOpen(true)}
          className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          title="AI Settings"
        >
          <Cog6ToothIcon className="w-5 h-5" />
        </button>
      </div>

      {aiSettings && onSettingsChange && displaySettings && onDisplaySettingsChange && (
        <SettingsMenu
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          settings={aiSettings}
          onSettingsChange={onSettingsChange}
          displaySettings={displaySettings}
          onDisplaySettingsChange={onDisplaySettingsChange}
        />
      )}
    </div>
  );
}
