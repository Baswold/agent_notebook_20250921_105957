'use client';

import React, { useState } from 'react';
import { AISettings, DEFAULT_AI_SETTINGS, DisplaySettings, DEFAULT_DISPLAY_SETTINGS, StorageSettings, DEFAULT_STORAGE_SETTINGS } from '@/types';

interface SettingsMenuProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AISettings;
  onSettingsChange: (settings: AISettings) => void;
  displaySettings: DisplaySettings;
  onDisplaySettingsChange: (settings: DisplaySettings) => void;
}

export default function SettingsMenu({ isOpen, onClose, settings, onSettingsChange, displaySettings, onDisplaySettingsChange }: SettingsMenuProps) {
  const [localSettings, setLocalSettings] = useState<AISettings>(settings);
  const [localDisplaySettings, setLocalDisplaySettings] = useState<DisplaySettings>(displaySettings);

  if (!isOpen) return null;

  const updateSetting = <K extends keyof AISettings>(key: K, value: AISettings[K]) => {
    const newSettings = { ...localSettings, [key]: value };
    setLocalSettings(newSettings);
    onSettingsChange(newSettings);
  };

  const updateDisplaySetting = <K extends keyof DisplaySettings>(key: K, value: DisplaySettings[K]) => {
    const newSettings = { ...localDisplaySettings, [key]: value };
    setLocalDisplaySettings(newSettings);
    onDisplaySettingsChange(newSettings);
  };

  const ToggleSwitch = ({ 
    label, 
    description, 
    enabled, 
    onChange,
    dependency 
  }: { 
    label: string; 
    description: string; 
    enabled: boolean; 
    onChange: (value: boolean) => void;
    dependency?: boolean;
  }) => {
    const isDisabled = dependency !== undefined && !dependency;
    
    return (
      <div className={`flex items-center justify-between p-3 rounded-lg border ${
        isDisabled ? 'opacity-50 bg-gray-50 dark:bg-gray-800' : 'bg-white dark:bg-gray-700'
      }`}>
        <div className="flex-1">
          <div className="font-medium text-gray-900 dark:text-white">{label}</div>
          <div className="text-sm text-gray-600 dark:text-gray-400">{description}</div>
        </div>
        <button
          onClick={() => !isDisabled && onChange(!enabled)}
          disabled={isDisabled}
          className={`relative w-12 h-6 rounded-full transition-colors duration-200 ${
            enabled && !isDisabled ? 'bg-blue-600' : 'bg-gray-300'
          }`}
        >
          <div
            className={`absolute w-5 h-5 bg-white rounded-full shadow-md transition-transform duration-200 top-0.5 ${
              enabled && !isDisabled ? 'translate-x-6' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>
    );
  };

  const applyPreset = (preset: 'minimal' | 'balanced' | 'full') => {
    let newSettings: AISettings;
    
    switch (preset) {
      case 'minimal':
        newSettings = { ...DEFAULT_AI_SETTINGS };
        break;
      case 'balanced':
        newSettings = {
          ...DEFAULT_AI_SETTINGS,
          autonomous: true,
          contextAnalysis: true,
          editing: true,
          writing: true
        };
        break;
      case 'full':
        newSettings = {
          ...localSettings,
          autonomous: true,
          editing: true,
          writing: true,
          contextAnalysis: true,
          questionDetection: true,
          webSearching: true
        };
        break;
    }
    
    setLocalSettings(newSettings);
    onSettingsChange(newSettings);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto m-4">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">AI Settings</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
            >
              ×
            </button>
          </div>
          <p className="text-gray-600 dark:text-gray-400 mt-2">Control how the AI assists with your writing</p>
        </div>

        <div className="p-6 space-y-6">
          {/* Master Controls */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Master Controls</h3>
            <div className="space-y-3">
              <ToggleSwitch
                label="Autonomous Mode"
                description="AI automatically decides when to help (Master toggle)"
                enabled={localSettings.autonomous}
                onChange={(value) => updateSetting('autonomous', value)}
              />
            </div>
          </div>

          {/* Core AI Features */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">AI Actions</h3>
            <div className="space-y-3">
              <ToggleSwitch
                label="Editing"
                description="AI can modify and improve your existing text"
                enabled={localSettings.editing}
                onChange={(value) => updateSetting('editing', value)}
              />
              <ToggleSwitch
                label="Writing" 
                description="AI can add new content to your documents"
                enabled={localSettings.writing}
                onChange={(value) => updateSetting('writing', value)}
              />
              <ToggleSwitch
                label="# Comments"
                description="Process #instructions like #research or #expand"
                enabled={localSettings.commenting}
                onChange={(value) => updateSetting('commenting', value)}
              />
              <ToggleSwitch
                label="Web Searching"
                description="AI can search the web for research and facts"
                enabled={localSettings.webSearching}
                onChange={(value) => updateSetting('webSearching', value)}
              />
              <ToggleSwitch
                label="Web Linking"
                description="AI suggests and inserts clickable links to relevant content"
                enabled={localSettings.webLinking}
                onChange={(value) => updateSetting('webLinking', value)}
              />
            </div>
          </div>

          {/* Analysis Features */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">AI Analysis</h3>
            <div className="space-y-3">
              <ToggleSwitch
                label="Context Analysis"
                description="AI analyzes your writing to find improvement opportunities"
                enabled={localSettings.contextAnalysis}
                onChange={(value) => updateSetting('contextAnalysis', value)}
                dependency={localSettings.autonomous}
              />
              <ToggleSwitch
                label="Question Detection"
                description="AI automatically answers questions it finds in your text"
                enabled={localSettings.questionDetection}
                onChange={(value) => updateSetting('questionDetection', value)}
                dependency={localSettings.autonomous}
              />
              <ToggleSwitch
                label="AI Personas"
                description="AI adapts its personality for business, creative, or technical content"
                enabled={localSettings.aiPersonas}
                onChange={(value) => updateSetting('aiPersonas', value)}
              />
            </div>
          </div>

          {/* User Commands */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">User Commands</h3>
            <div className="space-y-3">
              <ToggleSwitch
                label="Slash Commands"
                description="Enable /research, /expand, /clarify commands"
                enabled={localSettings.slashCommands}
                onChange={(value) => updateSetting('slashCommands', value)}
              />
            </div>
          </div>

          {/* Visual Features */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Visual Features</h3>
            <div className="space-y-3">
              <ToggleSwitch
                label="AI Cursor"
                description="Show animated cursor when AI is thinking or working"
                enabled={localSettings.aiCursor}
                onChange={(value) => updateSetting('aiCursor', value)}
              />
              <ToggleSwitch
                label="Lifeline Updates"
                description="Show AI insights and contributions in the timeline"
                enabled={localSettings.lifelineUpdates}
                onChange={(value) => updateSetting('lifelineUpdates', value)}
              />
            </div>
          </div>

          {/* Timing Settings */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Timing</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Analysis Delay: {localSettings.analysisDelay} seconds
                </label>
                <input
                  type="range"
                  min="2"
                  max="10" 
                  value={localSettings.analysisDelay}
                  onChange={(e) => updateSetting('analysisDelay', parseInt(e.target.value))}
                  className="w-full"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">How long to wait after you stop typing before AI analyzes</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Cooldown Delay: {localSettings.cooldownDelay} seconds  
                </label>
                <input
                  type="range"
                  min="5"
                  max="30"
                  value={localSettings.cooldownDelay}
                  onChange={(e) => updateSetting('cooldownDelay', parseInt(e.target.value))}
                  className="w-full"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Minimum time between AI contributions</p>
              </div>
            </div>
          </div>

          {/* Provider Settings */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">AI Provider</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Preferred AI Provider</label>
                <select
                  value={localSettings.aiProvider}
                  onChange={(e) => updateSetting('aiProvider', e.target.value as 'openai' | 'anthropic')}
                  className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="anthropic">Anthropic (Claude)</option>
                  <option value="openai">OpenAI (GPT-4)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Display Settings */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Display & Formatting</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Font Size: {localDisplaySettings.fontSize}px
                </label>
                <input
                  type="range"
                  min="12"
                  max="24"
                  value={localDisplaySettings.fontSize}
                  onChange={(e) => updateDisplaySetting('fontSize', parseInt(e.target.value))}
                  className="w-full"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Font Family</label>
                <select
                  value={localDisplaySettings.fontFamily}
                  onChange={(e) => updateDisplaySetting('fontFamily', e.target.value as DisplaySettings['fontFamily'])}
                  className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="system">System Default</option>
                  <option value="serif">Serif</option>
                  <option value="mono">Monospace</option>
                  <option value="custom">Custom</option>
                </select>
              </div>

              {localDisplaySettings.fontFamily === 'custom' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Custom Font Family</label>
                  <input
                    type="text"
                    value={localDisplaySettings.customFontFamily}
                    onChange={(e) => updateDisplaySetting('customFontFamily', e.target.value)}
                    placeholder="e.g., Inter, Roboto, Arial"
                    className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Line Height: {localDisplaySettings.lineHeight}
                </label>
                <input
                  type="range"
                  min="1.2"
                  max="2.0"
                  step="0.1"
                  value={localDisplaySettings.lineHeight}
                  onChange={(e) => updateDisplaySetting('lineHeight', parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>

              <div className="space-y-3">
                <ToggleSwitch
                  label="Markdown Rendering"
                  description="Render markdown formatting (headers, lists, links, etc.)"
                  enabled={localDisplaySettings.renderMarkdown}
                  onChange={(value) => updateDisplaySetting('renderMarkdown', value)}
                />
                <ToggleSwitch
                  label="Math Rendering"
                  description="Render LaTeX math expressions (requires markdown)"
                  enabled={localDisplaySettings.mathRendering}
                  onChange={(value) => updateDisplaySetting('mathRendering', value)}
                  dependency={localDisplaySettings.renderMarkdown}
                />
                <ToggleSwitch
                  label="Syntax Highlighting"
                  description="Highlight code blocks with syntax coloring"
                  enabled={localDisplaySettings.syntaxHighlighting}
                  onChange={(value) => updateDisplaySetting('syntaxHighlighting', value)}
                />
              </div>
            </div>
          </div>

          {/* Preset Configurations */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Quick Presets</h3>
            <div className="flex gap-3 flex-wrap">
              <button
                onClick={() => applyPreset('minimal')}
                className="px-4 py-2 bg-green-100 text-green-800 rounded-md hover:bg-green-200 dark:bg-green-900 dark:text-green-200 dark:hover:bg-green-800"
              >
                Minimal (Safe Start)
              </button>
              
              <button
                onClick={() => applyPreset('balanced')}
                className="px-4 py-2 bg-blue-100 text-blue-800 rounded-md hover:bg-blue-200 dark:bg-blue-900 dark:text-blue-200 dark:hover:bg-blue-800"
              >
                Balanced
              </button>
              
              <button
                onClick={() => applyPreset('full')}
                className="px-4 py-2 bg-purple-100 text-purple-800 rounded-md hover:bg-purple-200 dark:bg-purple-900 dark:text-purple-200 dark:hover:bg-purple-800"
              >
                Full Power
              </button>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <div className="flex justify-between items-center">
            <button
              onClick={onClose}
              className="px-6 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500"
            >
              Close
            </button>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Settings are saved automatically
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}