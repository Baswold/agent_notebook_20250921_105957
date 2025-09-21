'use client';

import { useEffect, useState } from 'react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export default function SettingsModal({ isOpen, onClose, onSaved }: SettingsModalProps) {
  const [provider, setProvider] = useState<'anthropic' | 'openai'>('anthropic');
  const [maxTokens, setMaxTokens] = useState<number>(800);
  const [anthropicKey, setAnthropicKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    try {
      const p = (localStorage.getItem('aiProvider') as 'anthropic' | 'openai') || 'anthropic';
      setProvider(p === 'openai' ? 'openai' : 'anthropic');
      const mt = Number(localStorage.getItem('maxTokens') || '800');
      setMaxTokens(Number.isFinite(mt) && mt >= 128 ? mt : 800);
      setAnthropicKey(localStorage.getItem('anthropicKey') || '');
      setOpenaiKey(localStorage.getItem('openaiKey') || '');
    } catch {}
  }, [isOpen]);

  const save = () => {
    try {
      localStorage.setItem('aiProvider', provider);
      localStorage.setItem('maxTokens', String(Math.max(128, Number(maxTokens || 800))));
      if (anthropicKey) localStorage.setItem('anthropicKey', anthropicKey);
      if (openaiKey) localStorage.setItem('openaiKey', openaiKey);
    } catch {}
    onSaved?.();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-md rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-xl">
        <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Settings</h2>
        </div>
        <div className="px-5 py-4 space-y-4">
          <div className="p-3 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-200 text-xs">
            For local development only: keys are stored in your browser's localStorage. Prefer server-side keys or .env.local in production.
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">AI Provider</label>
            <select
              value={provider}
              onChange={(e) => setProvider((e.target.value as 'anthropic' | 'openai'))}
              className="w-full rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 px-3 py-2 text-gray-900 dark:text-white"
            >
              <option value="anthropic">Claude (Anthropic)</option>
              <option value="openai">OpenAI</option>
            </select>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Defaults to Claude if keys are available.</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Claude API Key</label>
            <input
              type="password"
              placeholder="sk-ant-..."
              value={anthropicKey}
              onChange={(e) => setAnthropicKey(e.target.value)}
              className="w-full rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 px-3 py-2 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">OpenAI API Key</label>
            <input
              type="password"
              placeholder="sk-..."
              value={openaiKey}
              onChange={(e) => setOpenaiKey(e.target.value)}
              className="w-full rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 px-3 py-2 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Max tokens per response</label>
            <input
              type="number"
              min={128}
              step={64}
              value={maxTokens}
              onChange={(e) => setMaxTokens(Number(e.target.value))}
              className="w-full rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 px-3 py-2 text-gray-900 dark:text-white"
            />
          </div>
        </div>
      <div className="px-5 py-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200">Cancel</button>
          <button onClick={save} className="px-4 py-2 rounded-lg bg-blue-600 text-white">Save</button>
        </div>
      </div>
    </div>
  );
}
