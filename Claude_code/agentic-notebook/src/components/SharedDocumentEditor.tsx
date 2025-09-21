'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { Note, SlashCommand, ContentSegment, AISettings, DisplaySettings, DEFAULT_DISPLAY_SETTINGS } from '@/types';
import { cn, createContentSegment, cleanAIText } from '@/lib/utils';
import VoiceInput from './VoiceInput';
import MarkdownRenderer from './MarkdownRenderer';

interface SharedDocumentEditorProps {
  note: Note | null;
  onUpdateNote: (note: Note) => void;
  onSlashCommand: (command: SlashCommand, note: Note) => void;
  isProcessing: boolean;
  aiSettings?: AISettings;
  displaySettings?: DisplaySettings;
}

const SLASH_COMMANDS = [
  { command: 'h1', label: 'Heading 1' },
  { command: 'h2', label: 'Heading 2' },
  { command: 'h3', label: 'Heading 3' },
  { command: 'table', label: 'Insert table' },
  { command: 'list', label: 'Bullet list' },
  { command: 'code', label: 'Code block' },
] as const;

function getFontFamily(family: string, customFamily?: string): string {
  switch (family) {
    case 'serif':
      return 'Georgia, serif';
    case 'mono':
      return 'ui-monospace, SFMono-Regular, "SF Mono", Monaco, Consolas, "Liberation Mono", "Courier New", monospace';
    case 'custom':
      return customFamily || 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    case 'system':
    default:
      return 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  }
}

export default function SharedDocumentEditor({ 
  note, 
  onUpdateNote, 
  onSlashCommand, 
  isProcessing,
  aiSettings,
  displaySettings = DEFAULT_DISPLAY_SETTINGS
}: SharedDocumentEditorProps) {
  const [title, setTitle] = useState(note?.title || '');
  const [content, setContent] = useState(note?.content || '');
  const [cursorPosition, setCursorPosition] = useState(0);
  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [slashMenuPosition, setSlashMenuPosition] = useState({ x: 0, y: 0 });
  const [slashSelectedIndex, setSlashSelectedIndex] = useState(0);
  const [slashQuery, setSlashQuery] = useState('');
  const [commentState, setCommentState] = useState<{ hasPartialComment: boolean; commentStartTime: number; lastCommentContent: string; lastKeyAt: number; }>({ hasPartialComment: false, commentStartTime: 0, lastCommentContent: '', lastKeyAt: 0 });
  const [isTyping, setIsTyping] = useState(false);
  const commentTimerRef = useRef<number | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement | null>(null);
  const markerRef = useRef<HTMLSpanElement | null>(null);
  const aiCursorRef = useRef<HTMLDivElement | null>(null);
  const processedCommentsRef = useRef<Set<string>>(new Set());
  const contentRef = useRef<string>('');
  useEffect(()=>{ contentRef.current = content; }, [content]);

  // Cleanup typing timeout on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  // --- AI Cursor implementation ---
  class AICursor {
    editor: HTMLTextAreaElement | null;
    element: HTMLDivElement;
    isVisible = false;
    isThinking = false;
    constructor(editor: HTMLTextAreaElement | null) {
      this.editor = editor;
      this.element = this.createCursorElement();
    }
    createCursorElement() {
      const cursor = document.createElement('div');
      cursor.className = 'ai-cursor';
      const tip = document.createElement('div');
      tip.className = 'cursor-tooltip';
      tip.textContent = 'AI thinking...';
      cursor.appendChild(tip);
      return cursor as HTMLDivElement;
    }
    mount(container: HTMLElement) {
      if (!this.element.parentElement) container.appendChild(this.element);
    }
    getCoordinatesFromPosition(position: number) {
      // Ensure measurement nodes exist and mirror overlay layout
      if (!measureRef.current) {
        const container = document.createElement('div');
        container.style.position = 'absolute';
        container.style.visibility = 'hidden';
        container.style.whiteSpace = 'pre-wrap';
        container.style.wordWrap = 'break-word';
        container.style.pointerEvents = 'none';
        container.style.left = '0px';
        container.style.top = '0px';
        container.style.lineHeight = '1.625';
        container.style.fontFamily = 'ui-monospace, SFMono-Regular, "SF Mono", Monaco, Consolas, "Liberation Mono", "Courier New", monospace';
        container.style.fontSize = '1.125rem';
        overlayRef.current?.appendChild(container);
        measureRef.current = container;
      }
      const container = measureRef.current!;
      const ow = overlayRef.current?.clientWidth || 0;
      if (ow) container.style.width = ow + 'px';

      const text = contentRef.current || '';
      const clamped = Math.max(0, Math.min(position, text.length));
      const before = text.slice(0, clamped);
      container.innerHTML = '';
      container.appendChild(document.createTextNode(before));
      const marker = document.createElement('span');
      marker.style.display = 'inline-block';
      marker.style.width = '0px';
      marker.style.height = '1em';
      container.appendChild(marker);
      markerRef.current = marker;
      const mrect = marker.getBoundingClientRect();
      const base = overlayRef.current?.getBoundingClientRect();
      return { x: (mrect.left - (base?.left || 0)), y: (mrect.top - (base?.top || 0)) };
    }
    moveTo(position: number, animated = true) {
      if (!overlayRef.current) return;
      this.mount(overlayRef.current);
      const coords = this.getCoordinatesFromPosition(position);
      this.element.style.transition = animated ? 'all 0.8s cubic-bezier(0.25, 0.46, 0.45, 0.94)' : 'none';
      this.element.style.left = `${Math.max(0, coords.x)}px`;
      this.element.style.top = `${Math.max(0, coords.y)}px`;
    }
    show() { this.isVisible = true; this.element.style.display = 'block'; }
    hide() { this.isVisible = false; this.element.style.display = 'none'; }
    setThinking(on: boolean) {
      this.isThinking = on;
      this.element.classList.toggle('thinking', !!on);
      const tip = this.element.querySelector('.cursor-tooltip') as HTMLDivElement | null;
      if (tip) tip.textContent = on ? 'AI thinking...' : '';
    }
  }
  const getAICursor = () => {
    if (!aiCursorRef.current) {
      const c = new AICursor(textareaRef.current);
      aiCursorRef.current = c.element;
      // mount once
      setTimeout(() => {
        if (overlayRef.current) overlayRef.current.appendChild(c.element);
      }, 0);
      return c;
    }
    // wrap existing
    const wrapper = new AICursor(textareaRef.current);
    wrapper.element = aiCursorRef.current!;
    return wrapper;
  };

  useEffect(() => {
    if (note) {
      // Treat legacy 'Untitled Note' as empty for display
      const t = note.title === 'Untitled Note' ? '' : (note.title || '');
      setTitle(t);
      setContent(note.content);
    }
  }, [note]);

  const handleTitleChange = useCallback((newTitle: string) => {
    setTitle(newTitle);
    if (note) {
      const updatedNote = {
        ...note,
        // Keep empty when user hasn't provided a title so placeholder shows
        title: newTitle,
        updatedAt: new Date(),
      };
      onUpdateNote(updatedNote);
    }
  }, [note, onUpdateNote]);

  const handleContentChange = useCallback((newContent: string, newCursorPos?: number) => {
    setContent(newContent);
    if (newCursorPos !== undefined) {
      setCursorPosition(newCursorPos);
    }

    // Track typing state for markdown rendering
    setIsTyping(true);
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = window.setTimeout(() => {
      setIsTyping(false);
    }, 1000); // Stop considering as "typing" after 1 second of no activity
    
    // Check for slash commands
    const beforeCursor = newContent.substring(0, newCursorPos || newContent.length);
    const lastSlashIndex = beforeCursor.lastIndexOf('/');
    const wordAfterSlash = lastSlashIndex >= 0 ? beforeCursor.substring(lastSlashIndex + 1) : '';
    const hasSpace = /\s/.test(wordAfterSlash);
    if (aiSettings?.slashCommands && lastSlashIndex >= 0 && !hasSpace) {
      // typing a slash command token; position menu near caret
      if (overlayRef.current) {
        // Use same marker method to place the menu by the caret
        if (!measureRef.current) {
          const container = document.createElement('div');
          container.style.position = 'absolute';
          container.style.visibility = 'hidden';
          container.style.whiteSpace = 'pre-wrap';
          container.style.wordWrap = 'break-word';
          container.style.pointerEvents = 'none';
          container.style.left = '0px';
          container.style.top = '0px';
          container.style.lineHeight = '1.625';
          container.style.fontFamily = 'ui-monospace, SFMono-Regular, "SF Mono", Monaco, Consolas, "Liberation Mono", "Courier New", monospace';
          container.style.fontSize = '1.125rem';
          overlayRef.current.appendChild(container);
          measureRef.current = container;
        }
        const container = measureRef.current!;
        container.style.width = (overlayRef.current?.clientWidth || 0) + 'px';
        container.innerHTML = '';
        container.appendChild(document.createTextNode(beforeCursor));
        const marker = document.createElement('span');
        marker.style.display = 'inline-block';
        marker.style.width = '0px';
        marker.style.height = '1em';
        container.appendChild(marker);
        const rect = marker.getBoundingClientRect();
        const base = (rootRef.current || overlayRef.current).getBoundingClientRect();
        setSlashMenuPosition({ x: rect.left - base.left + 6, y: rect.bottom - base.top + 6 });
      }
      setSlashQuery(wordAfterSlash.toLowerCase());
      setSlashSelectedIndex(0);
      setShowSlashMenu(true);
    } else if (showSlashMenu) {
      setShowSlashMenu(false);
      setSlashQuery('');
      setSlashSelectedIndex(0);
    }

    if (note) {
      const updatedNote = {
        ...note,
        content: newContent,
        updatedAt: new Date(),
      };
      onUpdateNote(updatedNote);
    }

    // Inline features: slash formatting and #comments
    setTimeout(() => {
      if (!textareaRef.current) return;
      const pos = textareaRef.current.selectionStart;
      const afterFormat = showSlashMenu ? newContent : applyFormattingSlashCommands(newContent, pos);
      if (afterFormat !== newContent) {
        setContent(afterFormat);
        const updated = { ...note!, content: afterFormat, updatedAt: new Date() };
        onUpdateNote(updated);
      }
      // Enhanced #comment detection with timing (only if commenting is enabled)
      if (aiSettings?.commenting) {
        scheduleCommentProcessing(afterFormat);
      }
    }, 0);
  }, [note, onUpdateNote, showSlashMenu]);

  const handleSlashCommand = (command: string) => {
    if (!note || !textareaRef.current) return;
    
    const textarea = textareaRef.current;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const slashStart = content.lastIndexOf('/', Math.max(0, start - 1));
    const removalStart = slashStart >= 0 ? slashStart : start - 1;
    const beforeSlash = content.substring(0, removalStart); // Remove '/<query>'
    const afterCursor = content.substring(end);
    
    let insertion = '';
    let newCursorPos = start - 1;
    
    switch (command) {
      case 'h1':
        insertion = '# ';
        newCursorPos = start - 1 + insertion.length;
        break;
      case 'h2':
        insertion = '## ';
        newCursorPos = start - 1 + insertion.length;
        break;
      case 'h3':
        insertion = '### ';
        newCursorPos = start - 1 + insertion.length;
        break;
      case 'table':
        insertion = '| Column 1 | Column 2 | Column 3 |\n|----------|----------|----------|\n| Cell 1   | Cell 2   | Cell 3   |\n';
        newCursorPos = start - 1 + insertion.length;
        break;
      case 'list':
        insertion = '- ';
        newCursorPos = start - 1 + insertion.length;
        break;
      case 'code':
        insertion = '```\n\n```';
        newCursorPos = start - 1 + 4; // Position cursor inside code block
        break;
    }
    
    const newContent = beforeSlash + insertion + afterCursor;
    setContent(newContent);
    setShowSlashMenu(false);
    
    // Set cursor position
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.setSelectionRange(newCursorPos, newCursorPos);
        textareaRef.current.focus();
      }
    }, 0);
    
    const updatedNote = { ...note, content: newContent };
    onUpdateNote(updatedNote);
  };

  const addAIContent = useCallback((aiText: string) => {
    if (!note) return;
    
    const newContent = content + '\n\n' + aiText;
    const aiSegment = createContentSegment('ai', aiText, content.length + 2, newContent.length);
    
    const updatedNote = {
      ...note,
      content: newContent,
      segments: [...note.segments, aiSegment],
      updatedAt: new Date(),
    };
    
    setContent(newContent);
    onUpdateNote(updatedNote);
  }, [note, content, onUpdateNote]);

  // Reflect global processing state into cursor visualization
  useEffect(() => {
    if (!aiSettings?.aiCursor) return;
    try {
      const c = getAICursor();
      if (isProcessing) {
        c.show();
        c.setThinking(true);
        const pos = textareaRef.current?.selectionStart || (content?.length || 0);
        c.moveTo(pos, true);
      } else {
        c.setThinking(false);
        c.hide();
      }
    } catch {}
  }, [isProcessing, aiSettings?.aiCursor]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape' && showSlashMenu) {
      setShowSlashMenu(false);
      e.preventDefault();
      }
    // Keyboard navigation for slash menu
    if (showSlashMenu) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSlashSelectedIndex((i) => Math.min(i + 1, filteredSlashCommands().length - 1));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSlashSelectedIndex((i) => Math.max(i - 1, 0));
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        const items = filteredSlashCommands();
        const sel = items[Math.max(0, Math.min(slashSelectedIndex, items.length - 1))];
        if (sel) applySlashSelection(sel.command);
        return;
      }
    }
    
    // Track cursor position
    setTimeout(() => {
      if (textareaRef.current) {
        setCursorPosition(textareaRef.current.selectionStart);
      }
    }, 0);
  };

  const filteredSlashCommands = () => {
    if (!aiSettings?.slashCommands) return [];
    const base = SLASH_COMMANDS as { command: string; label: string }[];
    const q = (slashQuery || '').replace(/^\//,'');
    if (!q) return base;
    return base.filter(c => c.command.toLowerCase().includes(q) || c.label.toLowerCase().includes(q));
  };

  const applySlashSelection = (command: string) => {
    // Remove from last '/' to current caret, then apply formatting
    if (!textareaRef.current) return;
    const caret = textareaRef.current.selectionStart;
    const slashStart = content.lastIndexOf('/', Math.max(0, caret - 1));
    const before = slashStart >= 0 ? content.slice(0, slashStart) : content.slice(0, caret - 1);
    const after = content.slice(caret);
    const intermediate = before + after;
    setContent(intermediate);
    setShowSlashMenu(false);
    setSlashQuery('');
    setSlashSelectedIndex(0);
    // Restore caret to the removal point then call existing handler
    setTimeout(() => {
      if (!textareaRef.current) return;
      const pos = before.length + 1; // simulate cursor after replaced segment
      textareaRef.current.setSelectionRange(pos, pos);
      handleSlashCommand(command.replace(/^\//,''));
    }, 0);
  };

  // --- Slash commands (immediate formatting typed inline) ---
  const applyFormattingSlashCommands = (text: string, cursorPos: number): string => {
    const ahead = text.slice(0, cursorPos);
    const match = ahead.match(/(?:^|\s)(\/h1|\/h2|\/h3|\/bullet|\/number|\/quote|\/code|\/line|\/table|\/todo)$/i);
    if (!match) return text;
    const cmd = match[1].toLowerCase();
    const startIdx = ahead.lastIndexOf(cmd);
    let insertion = '';
    switch (cmd) {
      case '/h1': insertion = '# '; break;
      case '/h2': insertion = '## '; break;
      case '/h3': insertion = '### '; break;
      case '/bullet': insertion = '• '; break;
      case '/number': insertion = '1. '; break;
      case '/quote': insertion = '> '; break;
      case '/code': insertion = '```\n\n```'; break;
      case '/line': insertion = '\n---\n'; break;
      case '/table': insertion = '| Column 1 | Column 2 | Column 3 |\n|----------|----------|----------|\n| Cell 1   | Cell 2   | Cell 3   |\n'; break;
      case '/todo': insertion = '- [ ] '; break;
    }
    const before = text.slice(0, startIdx);
    const after = text.slice(cursorPos);
    const updated = before + insertion + after;
    // move caret just after insertion
    setTimeout(() => {
      if (textareaRef.current) {
        const pos = before.length + insertion.length;
        textareaRef.current.setSelectionRange(pos, pos);
        textareaRef.current.focus();
      }
    }, 0);
    return updated;
  };

  // --- #comment processing with timing ---
  const detectCompleteAIComments = (text: string): { hasPartialComment: boolean; completeComments: Array<{ instruction: string; fullMatch: string; startIndex: number; endIndex: number }>; } => {
    const completeCommentRegex = /#([^#\n]{3,})/g; // at least 3 chars after #
    const partialCommentRegex = /#([^#\n]{0,2})$/; // trailing partial
    const completeComments: Array<{ instruction: string; fullMatch: string; startIndex: number; endIndex: number }> = [];
    let match: RegExpExecArray | null;
    while ((match = completeCommentRegex.exec(text)) !== null) {
      const instruction = (match[1] || '').trim();
      if (instruction.length >= 3 && /[a-zA-Z]/.test(instruction)) {
        completeComments.push({ instruction, fullMatch: match[0], startIndex: match.index, endIndex: match.index + match[0].length });
      }
    }
    const hasPartialComment = partialCommentRegex.test(text);
    return { hasPartialComment, completeComments };
  };

  const scheduleCommentProcessing = (text: string) => {
    const now = Date.now();
    const { hasPartialComment, completeComments } = detectCompleteAIComments(text);

    // Update state to reflect that the user is currently writing a comment
    setCommentState((prev) => ({
      hasPartialComment: hasPartialComment || completeComments.length > 0,
      commentStartTime: prev.hasPartialComment ? prev.commentStartTime : (hasPartialComment || completeComments.length > 0 ? now : 0),
      lastCommentContent: text,
      lastKeyAt: now,
    }));

    // Always clear any pending timer; we'll reschedule from the last keystroke
    if (commentTimerRef.current) {
      clearTimeout(commentTimerRef.current);
      commentTimerRef.current = null;
    }

    // Only schedule when we have one or more complete comments present
    if (completeComments.length > 0) {
      commentTimerRef.current = window.setTimeout(() => {
        const current = contentRef.current;
        const { completeComments: still } = detectCompleteAIComments(current);
        if (still.length > 0) {
          processCompleteComments(current, still);
        }
        commentTimerRef.current = null;
      }, 10000); // wait 10s after the last keystroke in the comment
    }
  };

  const processCompleteComments = async (content: string, comments: Array<{ instruction: string; fullMatch: string; startIndex: number; endIndex: number }>) => {
    for (const cmt of comments) {
      const key = `${cmt.startIndex}:${cmt.fullMatch}`;
      if (processedCommentsRef.current.has(key)) continue;
      processedCommentsRef.current.add(key);
      try {
        const cursor = getAICursor();
        cursor.show();
        cursor.setThinking(true);
        cursor.moveTo(cmt.startIndex, true);
      } catch {}
      try {
        const aiText = await processAIInstruction(cmt.instruction, cmt.startIndex);
        const cur = contentRef.current;
        const before = cur.slice(0, cmt.startIndex);
        const after = cur.slice(cmt.startIndex + cmt.fullMatch.length);
        const cleaned = before + aiText + after;
        setContent(cleaned);
        if (note) onUpdateNote({ ...note, content: cleaned, updatedAt: new Date() });
      } catch (e) {
        console.error('AI comment processing failed', e);
      } finally {
        try { const c = getAICursor(); c.setThinking(false); c.hide(); } catch {}
      }
    }
  };

  async function processAIInstruction(instruction: string, position: number): Promise<string> {
    const prompt = `User instruction: "${instruction}"\nContext: User is writing in a collaborative notebook.\nRespond with the content that should replace this instruction. Be concise and directly address what they asked for.\nExamples:\n- "please summarize the above" → provide a summary\n- "add pros and cons" → create a pros/cons list\n- "research this topic" → add relevant facts and sources\n- "make this clearer" → rewrite for clarity`;
    try {
      const { AIProcessor } = await import('@/lib/ai');
      const processor = new AIProcessor('anthropic');
      const tmp = { ...(note as Note), content: prompt };
      const res = await processor.executeCommand('expand', tmp);
      return cleanAIText(res.content || '');
    } catch (e) {
      console.error('AI instruction error', e);
      return '';
    }
  }

  const renderWithAICommentSpans = (t: string, keyPrefix: string) => {
    const parts: React.ReactNode[] = [];
    const regex = /#([^#\n]+)/g;
    let last = 0; let m: RegExpExecArray | null; let i = 0;
    while ((m = regex.exec(t)) !== null) {
      if (m.index > last) parts.push(<span key={`${keyPrefix}-s-${i++}`} className="text-gray-900 dark:text-white">{t.slice(last, m.index)}</span>);
      const cls = (m[1] && m[1].length >= 3) ? 'complete-comment' : 'partial-comment';
      parts.push(<span key={`${keyPrefix}-c-${i++}`} className={cls}>{m[0]}</span>);
      last = m.index + m[0].length;
    }
    if (last < t.length) parts.push(<span key={`${keyPrefix}-e`} className="text-gray-900 dark:text-white">{t.slice(last)}</span>);
    return <>{parts}</>;
  };

  const renderStyledContent = () => {
    if (!note || !note.segments.length) {
      return (
        <span className="text-gray-900 dark:text-white">
          {content || ''}
        </span>
      );
    }

    const segments = [...note.segments].sort((a, b) => a.startIndex - b.startIndex);
    const result = [];
    let lastEnd = 0;

    segments.forEach((segment, index) => {
      // Add any content before this segment
      if (segment.startIndex > lastEnd) {
        const beforeText = content.substring(lastEnd, segment.startIndex);
        if (beforeText) result.push(<span key={`before-${index}`}>{renderWithAICommentSpans(beforeText, `bf-${index}`)}</span>);
      }

      // Add the segment with appropriate styling
      const segmentText = content.substring(segment.startIndex, segment.endIndex);
      if (segmentText) {
        const className = segment.type === 'ai' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-900 dark:text-white';
        result.push(<span key={segment.id} className={className}>{renderWithAICommentSpans(segmentText, `seg-${index}`)}</span>);
      }

      lastEnd = segment.endIndex;
    });

    // Add any remaining content after the last segment
    if (lastEnd < content.length) {
      const remainingText = content.substring(lastEnd);
      if (remainingText) result.push(<span key="remaining">{renderWithAICommentSpans(remainingText, 'rem')}</span>);
    }

    return <>{result}</>;
  };

  if (!note) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4 text-4xl">📝</div>
          <p className="text-xl font-medium text-gray-600 dark:text-gray-400 mb-2">
            Start writing your ideas
          </p>
          <p className="text-gray-500 dark:text-gray-500">
            AI will collaborate with you in real-time
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-800 relative" ref={rootRef}>
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-gray-700 px-8 py-4 flex-shrink-0">
        <input
          ref={titleRef}
          type="text"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          placeholder="Untitled Note"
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
              const newContent = content + (content ? '\n\n' : '') + text;
              handleContentChange(newContent, newContent.length);
            }}
            isProcessing={isProcessing}
          />
        </div>
      </div>

      {/* Shared Document Editor */}
      <div className="flex-1 px-8 py-6 overflow-hidden">
        <div className="relative h-full" ref={overlayRef}>
          {/* Styled content display */}
          <div
            className="absolute inset-0 pointer-events-none whitespace-pre-wrap overflow-y-auto scrollbar-hide"
            style={{ 
              fontFamily: getFontFamily(displaySettings.fontFamily, displaySettings.customFontFamily),
              fontSize: `${displaySettings.fontSize}px`,
              lineHeight: displaySettings.lineHeight,
              zIndex: 1,
              padding: '0',
              margin: '0',
              minHeight: 'calc(100% + 200px)', // Match textarea height
              paddingBottom: '200px' // Match textarea padding
            }}
          >
            <div className="min-h-full">
              {content ? (
                displaySettings.renderMarkdown && !isTyping ? (
                  <MarkdownRenderer 
                    content={content} 
                    displaySettings={displaySettings}
                    className="min-h-full"
                  />
                ) : (
                  renderStyledContent()
                )
              ) : (
                <span className="text-gray-400 dark:text-gray-500">
                  Start writing your ideas... AI will collaborate automatically. Use / for formatting commands.
                </span>
              )}
            </div>
          </div>
          
          {/* Invisible textarea for input */}
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => {
              const newContent = e.target.value;
              const cursorPos = e.target.selectionStart;
              handleContentChange(newContent, cursorPos);
            }}
            onKeyDown={handleKeyDown}
            onSelect={(e) => setCursorPosition((e.target as HTMLTextAreaElement).selectionStart)}
            onScroll={(e) => {
              // Sync scroll position with styled content
              const styledDiv = e.currentTarget.previousElementSibling;
              if (styledDiv) {
                styledDiv.scrollTop = e.currentTarget.scrollTop;
                styledDiv.scrollLeft = e.currentTarget.scrollLeft;
              }
            }}
            className="w-full h-full bg-transparent border-none outline-none resize-none relative overflow-y-auto"
            style={{ 
              fontFamily: getFontFamily(displaySettings.fontFamily, displaySettings.customFontFamily),
              fontSize: `${displaySettings.fontSize}px`,
              lineHeight: displaySettings.lineHeight,
              color: 'transparent',
              caretColor: '#374151',
              zIndex: 2,
              minHeight: 'calc(100% + 200px)', // Add extra height for better scrolling
              paddingBottom: '200px' // Add padding at bottom for scrolling space
            }}
          />
        </div>
      </div>

      {/* Slash Command Menu */}
      {showSlashMenu && (
        <div className="slash-commands-menu" style={{ left: slashMenuPosition.x, top: slashMenuPosition.y }}>
          {filteredSlashCommands().map(({ command, label }, idx) => (
            <div
              key={command}
              onMouseDown={(e) => { e.preventDefault(); applySlashSelection(command); }}
              className={cn('slash-command-item', idx === slashSelectedIndex && 'selected')}
            >
              <span className="chip">/{command}</span>
              <span className="desc">{label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
