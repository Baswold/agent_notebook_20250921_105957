// Agentic Notebook – Vanilla JS implementation
// Data model in localStorage, optional encryption via Web Crypto

const STORAGE_KEY = 'agentic-notebook:v1';
const DEFAULT_MODEL = 'gpt-4o-mini';
const DEFAULT_CLAUDE_MODEL = 'claude-3-5-sonnet-20240620';
const MIN_RATE_MS = 8000; // rate limit between AI calls

let state = {
  notes: [],
  settings: {
    autonomousMode: false,
    coauthorMode: false,
    apiKeyEnc: null, // {ciphertext, iv, salt}
    anthropicKeyEnc: null, // Claude key (encrypted)
    processingDelay: 1500,
    model: DEFAULT_MODEL,
    theme: 'dark',
    editorFont: 'Inter, system-ui',
    editorFontSize: '16px',
    markdownPreview: false,
    maxTokens: 800,
    showAiPanel: false,
    sidebarCollapsed: false,
  },
  volatile: {
    apiKey: null, // decrypted runtime key (not persisted)
    anthropicKey: null,
    lastAiCallAt: 0,
    inflight: false,
    queue: [], // task queue
    running: false,
    search: '',
    mdBackup: null,
    lastUserEditAt: 0,
  }
};

// ---------- Utilities ----------
const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));
const nowIso = () => new Date().toISOString();
const uid = () => crypto.randomUUID();

function plainText(html) { return (html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); }

function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h += (h<<1) + (h<<4) + (h<<7) + (h<<8) + (h<<24); }
  return (h >>> 0).toString(16);
}

function contentFingerprint(note) {
  const t = plainText(note.content || '');
  const segment = t.slice(-500);
  return fnv1a(segment + '|' + t.length);
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed.notes) state.notes = parsed.notes;
    if (parsed.settings) state.settings = { ...state.settings, ...parsed.settings };
  } catch (e) {
    console.warn('Failed to load state', e);
  }
}

function saveState() {
  try {
    const toStore = { notes: state.notes, settings: state.settings };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
  } catch (e) {
    console.warn('Failed to save state', e);
  }
}

function getCurrentNote() {
  const id = $('#notePicker').value;
  return state.notes.find(n => n.id === id);
}

function updateNote(note) {
  const idx = state.notes.findIndex(n => n.id === note.id);
  if (idx >= 0) {
    state.notes[idx] = note;
    saveState();
  }
}

// ---------- Crypto for API key ----------
async function deriveKey(passphrase, saltB64) {
  const enc = new TextEncoder();
  const salt = saltB64 ? base64ToBytes(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
  const exported = new Uint8Array(await crypto.subtle.exportKey('raw', key));
  return { key, saltB64: saltB64 || bytesToBase64(salt), thumbprint: bytesToHex(exported.slice(0,6)) };
}

async function encryptApiKey(apiKey, passphrase) {
  const { key, saltB64 } = await deriveKey(passphrase);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(apiKey)));
  return { ciphertext: bytesToBase64(ciphertext), iv: bytesToBase64(iv), salt: saltB64 };
}

async function decryptApiKey(encObj, passphrase) {
  const { key } = await deriveKey(passphrase, encObj.salt);
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64ToBytes(encObj.iv) },
    key,
    base64ToBytes(encObj.ciphertext)
  );
  return new TextDecoder().decode(plaintext);
}

function bytesToBase64(bytes) { return btoa(String.fromCharCode(...bytes)); }
function base64ToBytes(b64) { return Uint8Array.from(atob(b64), c => c.charCodeAt(0)); }
function bytesToHex(bytes) { return [...bytes].map(x=>x.toString(16).padStart(2,'0')).join(''); }

// ---------- OpenAI API ----------
async function callOpenAI({ type, content, note, model }) {
  const apiKey = state.volatile.apiKey;
  if (!apiKey) return localSuggest({ type, content, note });

  const system = buildSystemPrompt();
  const user = buildUserPrompt({ type, content, note });

  const body = {
    model: model || state.settings.model || DEFAULT_MODEL,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user }
    ],
    temperature: 0.4,
    max_tokens: Math.max(128, Number(state.settings.maxTokens || 800)),
  };

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const t = await res.text();
      console.warn('OpenAI error', res.status, t);
      return localSuggest({ type, content, note });
    }
    const data = await res.json();
    const text = data.choices?.[0]?.message?.content?.trim() || '';
    const suggestion = parseSuggestionText(text, type);
    return suggestion;
  } catch (e) {
    console.warn('OpenAI fetch failed, using local suggest', e);
    return localSuggest({ type, content, note });
  }
}

// ---------- Anthropic (Claude) API ----------
async function callAnthropicMessages({ system, messages, model, maxTokens }) {
  const key = state.volatile.anthropicKey;
  if (!key) throw new Error('Claude API key not set.');
  const body = {
    model: model || DEFAULT_CLAUDE_MODEL,
    max_tokens: Math.max(128, Number(maxTokens || state.settings.maxTokens || 800)),
    system: system || undefined,
    messages,
    temperature: 0.4,
  };
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Claude API ${res.status}: ${t.slice(0,200)}`);
  }
  const data = await res.json();
  const part = (data.content || []).find(p => p.type === 'text');
  return part?.text || '';
}

function buildSystemPrompt() {
  return `You are the AI Companion inside an agentic notebook. Be concise, factual, and helpful.
Output STRICTLY in JSON with keys: type, content, citations? (array of {title,url}) optional, steps? (array) optional.
No preamble, no markdown fences.
Types: research|clarify|expand|plan|diagram|mockup.
When research: include 2-4 reputable citations with titles and URLs. Prefer official docs and high-quality sources. If unsure, state uncertainty.
When clarify: ask specific, pointed questions or provide concrete rewrite suggestions.
When plan: output a brief, ordered plan (5-8 steps max) and key risks.
When diagram: output mermaid diagram text in content (no fences). Keep it small and readable.
When mockup: describe a low-fidelity wireframe with key sections and sample copy.
When expand: enrich the idea with examples and related connections.
Keep responses compact.`;
}

function buildUserPrompt({ type, content, note }) {
  const title = (note?.title ?? '').slice(0, 140);
  const ctx = (note?.content ?? '').slice(-4000); // last chunk
  const goal = type ? `Task: ${type}` : 'Task: infer best task from the text.';
  const tip = 'If there is a direct question, prefer research.';
  return `${goal}\nTitle: ${title}\nText:\n${ctx}\n\nFocus: ${content || 'Use the current text as context.'}\n${tip}`;
}

function parseSuggestionText(text, fallbackType='expand') {
  // Try to parse strict JSON, then try to extract the first JSON object
  try {
    const obj = JSON.parse(text);
    return sanitizeSuggestion(obj, fallbackType, text);
  } catch {}
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    try {
      const obj = JSON.parse(text.slice(start, end + 1));
      return sanitizeSuggestion(obj, fallbackType, text);
    } catch {}
  }
  return { type: fallbackType || 'expand', content: text };
}

function sanitizeSuggestion(obj, fallbackType, rawText) {
  let type = (obj.type || '').toLowerCase();
  if (type === 'cleanup') type = 'clarify';
  if (!['research','clarify','expand','plan','diagram','mockup'].includes(type)) {
    type = (fallbackType || 'expand');
  }
  const content = typeof obj.content === 'string' ? obj.content : rawText || '';
  const citations = Array.isArray(obj.citations) ? obj.citations.filter(c => c && c.url).slice(0,6) : [];
  const steps = Array.isArray(obj.steps) ? obj.steps : [];
  return { type, content, citations, steps };
}

function localSuggest({ type='expand', content, note }) {
  const txt = (note?.content || '').replace(/<[^>]+>/g,' ').trim();
  const title = note?.title || 'Untitled';
  const when = new Date().toLocaleString();
  const snippets = txt ? txt.split(/\n+/).slice(-3).join('\n') : '';
  const base = {
    research: () => ({
      type:'research',
      content: `Offline demo suggestion at ${when}. Consider verifying facts.\n- Clarify the question scope\n- Identify primary sources\n- Draft 3 key findings based on your current text: ${snippets.slice(0,160)}...`,
      citations: []
    }),
    clarify: () => ({
      type:'clarify',
      content: `To make "${title}" clearer, specify:\n- Audience (who is this for?)\n- Success criteria (how do we know it works?)\n- Constraints (time, budget, tech)`
    }),
    plan: () => ({
      type:'plan',
      content: `Plan for ${title}:\n1) Define scope and MVP\n2) Outline architecture\n3) Milestones (week 1–4)\n4) Risks & mitigations`,
      steps: ['Scope', 'Architecture', 'Milestones', 'Risks']
    }),
    diagram: () => ({
      type:'diagram',
      content: `graph TD\n  A[${title}] --> B[Inputs]\n  A --> C[Processing]\n  C --> D[Outputs]\n  B --> C`
    }),
    mockup: () => ({
      type:'mockup',
      content: `Wireframe:\n- Header: Title + Actions\n- Left: Sidebar with notes\n- Center: Editor (contenteditable)\n- Right: AI panel with suggestions\n- Footer: Status/shortcuts`
    }),
    expand: () => ({
      type:'expand',
      content: `Further thoughts on ${title}: consider key users, contexts of use, and edge cases. Tie to adjacent ideas: ${snippets.slice(0,200)}...`
    })
  };
  const fn = base[type] || base.expand;
  const s = fn();
  s.timestamp = nowIso();
  s.accepted = false;
  return s;
}

// ---------- Claude Two-pass Improve ----------
async function reviewAndImproveWithClaude() {
  try {
    const note = getCurrentNote();
    if (!note) return;
    if (!state.volatile.anthropicKey) {
      toast('Add your Claude API key in Settings');
      openSettings();
      return;
    }
    showThinking(true);
    const currentText = (editor.innerText || '').slice(0, 20000);
    const system1 = 'You are an expert editor. Analyze the user\'s note for clarity, structure, and usefulness. Return strict JSON: {"should_edit": true|false, "reasons": ["..."], "edit_instructions": "..."}. Only suggest changes that make sense for a personal agentic notebook (no filler, no hallucinations).';
    const analysis = await callAnthropicMessages({
      system: system1,
      messages: [{ role: 'user', content: `Note text:\n\n${currentText}` }],
      maxTokens: 400
    });
    let plan = { should_edit: true, reasons: [], edit_instructions: '' };
    try { plan = JSON.parse(analysis); } catch {}
    if (!plan.should_edit) {
      toast('Claude: Note already looks good.');
      showThinking(false);
      return;
    }
    const system2 = 'You are a careful reviser. Rewrite or extend the note to improve clarity and usefulness while preserving the user\'s voice. Keep content grounded to what is present; do not invent facts. Output plain text only (no markdown fences).';
    const revised = await callAnthropicMessages({
      system: system2,
      messages: [
        { role: 'user', content: `Original note:\n\n${currentText}` },
        { role: 'user', content: `Edit instructions:\n${plan.edit_instructions || (plan.reasons || []).join('\n') || 'Improve clarity and structure only.'}` }
      ]
    });

    const apply = confirm('Claude prepared an improved version. Replace current note content?');
    if (apply) {
      editor.innerText = revised;
      onEditorInput();
    } else {
      insertAIBlockAtCursor({ type: 'clarify', content: revised, timestamp: nowIso() });
    }
  } catch (e) {
    toast(e.message || 'Claude error', 'danger');
  } finally {
    showThinking(false);
  }
}

// ---------- Heuristics & Autonomous ----------
function detectTasksFromContent(text) {
  const tasks = [];
  const lower = text.toLowerCase();
  if (text.includes('?')) tasks.push('research');
  const vaguePatterns = /(maybe|sort of|kind of|probably|somehow|sometime|eventually|thing|stuff)/i;
  if (vaguePatterns.test(lower)) tasks.push('clarify');
  const planPatterns = /(build|create|project|roadmap|ship|mvp|launch|prototype|architecture)/i;
  if (planPatterns.test(lower)) tasks.push('plan');
  // Expand if there is a short paragraph with nouns/verbs
  const words = lower.trim().split(/\s+/).filter(Boolean);
  if (words.length > 20 && words.length < 200) tasks.push('expand');
  return Array.from(new Set(tasks));
}

let typingTimer = null;
function scheduleAutonomousProcessing() {
  clearTimeout(typingTimer);
  if (!state.settings.autonomousMode) return;
  typingTimer = setTimeout(async () => {
    await maybeProcessAutonomously();
  }, Math.max(500, Number(state.settings.processingDelay || 1500)));
}

async function maybeProcessAutonomously() {
  if (state.volatile.inflight) return;
  const elapsed = Date.now() - state.volatile.lastAiCallAt;
  if (elapsed < MIN_RATE_MS) return; // rate limit
  const note = getCurrentNote();
  if (!note) return;
  const text = note.content || '';
  const tasks = detectTasksFromContent(text);
  if (tasks.length === 0) return;
  const best = tasks[0];
  await runAiTask(best, { reason: 'autonomous' });
}

// ---------- Rendering ----------
function renderNotesPicker() {
  const picker = $('#notePicker');
  picker.innerHTML = '';
  for (const n of state.notes) {
    const opt = document.createElement('option');
    opt.value = n.id;
    opt.textContent = n.title || 'Untitled';
    picker.appendChild(opt);
  }
}

function renderEditor(note) {
  $('#editorTitle').innerText = note.title || '';
  $('#noteEditor').innerHTML = sanitizeHtml(note.content || '');
  applyEditorStyle();
  updateSaveStatus('Saved');
  renderAIFeed(note);
  renderTimeline(note);
  renderHistory(note);
  renderLifelines(note);
  renderTasks(note);
  renderSidebarList();
}

function renderAIFeed(note) {
  const feed = $('#aiFeed');
  feed.innerHTML = '';
  const suggestions = note.aiSuggestions?.filter(s => !s.accepted) || [];
  for (const s of suggestions) {
    feed.appendChild(suggestionEl(s));
  }
  if (suggestions.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'muted';
    empty.textContent = 'No pending suggestions yet.';
    feed.appendChild(empty);
  }
}

function renderTimeline(note) {
  const el = $('#timeline');
  el.innerHTML = '';
  const items = (note.aiSuggestions || []).filter(s => s.accepted);
  for (const s of items) {
    const item = document.createElement('div');
    item.className = 'item';
    const icon = document.createElement('div');
    icon.className = `icon ${s.type}`;
    const content = document.createElement('div');
    const when = document.createElement('div');
    when.className = 'when';
    when.textContent = new Date(s.timestamp).toLocaleString();
    const text = document.createElement('div');
    text.textContent = (s.content || '').slice(0, 240);
    content.appendChild(text);
    content.appendChild(when);
    item.appendChild(icon);
    item.appendChild(content);
    el.appendChild(item);
  }
  if (items.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'muted';
    empty.textContent = 'Accepted items appear here over time.';
    el.appendChild(empty);
  }
}

function renderHistory(note) {
  const el = $('#history');
  el.innerHTML = '';
  const items = note.aiSuggestions || [];
  for (const s of items) {
    const item = document.createElement('div');
    item.className = 'item';
    const icon = document.createElement('div');
    icon.className = `icon ${s.type}`;
    const content = document.createElement('div');
    const text = document.createElement('div');
    text.textContent = `${s.type.toUpperCase()}: ${(s.content || '').slice(0, 240)}`;
    const meta = document.createElement('div');
    meta.className = 'when';
    meta.textContent = `${new Date(s.timestamp).toLocaleString()}${s.accepted ? ' • accepted' : ''}`;
    content.appendChild(text);
    content.appendChild(meta);
    item.appendChild(icon);
    item.appendChild(content);
    el.appendChild(item);
  }
  if (items.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'muted';
    empty.textContent = 'Conversation history shows all AI responses.';
    el.appendChild(empty);
  }
}

function suggestionEl(sug) {
  const wrap = document.createElement('div');
  wrap.className = 'suggestion';
  const meta = document.createElement('div');
  meta.className = 'meta';
  const typePill = document.createElement('span');
  typePill.className = `pill ${sug.type}`;
  typePill.textContent = sug.type;
  const time = document.createElement('span');
  time.className = 'muted';
  time.textContent = new Date(sug.timestamp).toLocaleTimeString();
  meta.appendChild(typePill);
  meta.appendChild(time);

  const content = document.createElement('div');
  content.className = 'content';
  if (sug.type === 'diagram') {
    const d = document.createElement('div');
    d.className = 'mermaid';
    d.textContent = sug.content || '';
    content.appendChild(d);
    try { if (window.mermaid) window.mermaid.init(undefined, d); } catch {}
  } else {
    content.innerText = sug.content;
  }

  if (sug.citations?.length) {
    const cites = document.createElement('div');
    cites.className = 'muted';
    cites.style.marginTop = '8px';
    cites.innerHTML = sug.citations.map(c => `<a href="${c.url}" target="_blank" rel="noopener">${escapeHtml(c.title || c.url)}</a>`).join(' • ');
    content.appendChild(cites);
  }

  const actions = document.createElement('div');
  actions.className = 'actions';
  const accept = document.createElement('button');
  accept.className = 'btn';
  accept.textContent = 'Accept';
  accept.onclick = () => acceptSuggestion(sug);
  const reject = document.createElement('button');
  reject.className = 'btn btn-ghost';
  reject.textContent = 'Dismiss';
  reject.onclick = () => rejectSuggestion(sug);
  const branch = document.createElement('button');
  branch.className = 'btn btn-ghost';
  branch.textContent = 'Add to branch…';
  branch.onclick = () => addSuggestionToBranch(sug);
  actions.appendChild(accept);
  actions.appendChild(reject);
  actions.appendChild(branch);

  wrap.appendChild(meta);
  wrap.appendChild(content);
  wrap.appendChild(actions);
  return wrap;
}

// ---------- Editor & Commands ----------
const editor = $('#noteEditor');
const editorTitle = $('#editorTitle');
const saveStatus = $('#saveStatus');
const slashHelper = $('#slashHelper');

function updateSaveStatus(text) {
  saveStatus.textContent = text;
}

function sanitizeHtml(html) {
  // extremely minimal sanitizer for contenteditable content
  const div = document.createElement('div');
  div.innerHTML = html;
  // remove scripts/styles
  $$('script,style', div).forEach(n => n.remove());
  // allow basic tags; unwrap others
  const allowed = new Set(['B','STRONG','I','EM','U','A','P','BR','DIV','UL','OL','LI','H1','H2','H3','H4','H5','H6','SPAN','PRE','CODE']);
  (function walk(node){
    [...node.children].forEach(child => {
      walk(child);
      if (!allowed.has(child.tagName)) {
        // unwrap
        child.replaceWith(...child.childNodes);
      } else if (child.tagName === 'A') {
        child.setAttribute('rel','noopener');
        child.setAttribute('target','_blank');
      }
    });
  })(div);
  return div.innerHTML;
}

function escapeHtml(str) {
  return (str||'').replace(/[&<>"]+/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[s]));
}

let saveTimer = null;
function onEditorInput() {
  updateSaveStatus('Saving…');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const note = getCurrentNote();
    if (!note) return;
    note.content = editor.innerHTML;
    note.title = extractTitle();
    note.lastModified = nowIso();
    updateNote(note);
    renderNotesPicker();
    updateSaveStatus('Saved');
    state.volatile.lastUserEditAt = Date.now();
    scheduleAutonomousProcessing();
  }, 400);
  showSlashHelperIfNeeded();
}

function onTitleInput() {
  const note = getCurrentNote();
  if (!note) return;
  note.title = extractTitle();
  note.lastModified = nowIso();
  updateNote(note);
  renderNotesPicker();
}

function extractTitle() {
  const t = editorTitle.innerText.trim();
  if (t) return t;
  const text = editor.innerText.trim();
  return text.split('\n')[0]?.slice(0, 80) || 'Untitled';
}

function showSlashHelperIfNeeded() {
  const sel = window.getSelection();
  const range = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
  if (!range) return hideSlashHelper();
  const preceding = getTextBeforeCaret(editor, 40);
  const match = preceding.match(/\/(research|plan|expand|clarify|cleanup|diagram|mockup)\b$/i);
  if (match) {
    const cmd = match[1].toLowerCase();
    const rect = range.getBoundingClientRect();
    const editorRect = editor.getBoundingClientRect();
    slashHelper.textContent = `Press Enter to run /${cmd}`;
    slashHelper.style.left = `${Math.max(8, rect.left - editorRect.left)}px`;
    slashHelper.style.top = `${Math.max(8, rect.top - editorRect.top - 10)}px`;
    slashHelper.classList.remove('hidden');
  } else hideSlashHelper();
}

function hideSlashHelper() { slashHelper.classList.add('hidden'); }

function getTextBeforeCaret(root, maxLen=100) {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return '';
  const range = sel.getRangeAt(0).cloneRange();
  range.collapse(true);
  const prefixRange = document.createRange();
  prefixRange.setStart(root, 0);
  prefixRange.setEnd(range.endContainer, range.endOffset);
  const text = prefixRange.toString();
  return text.slice(-maxLen);
}

editor.addEventListener('input', onEditorInput);
editorTitle.addEventListener('input', onTitleInput);

editor.addEventListener('keydown', async (e) => {
  // Slash command execution on Enter
  if (e.key === 'Enter') {
    const preceding = getTextBeforeCaret(editor, 40);
    const m = preceding.match(/\/(research|plan|expand|clarify|cleanup|diagram|mockup)\b$/i);
    if (m) {
      e.preventDefault();
      let cmd = m[1].toLowerCase();
      if (cmd === 'cleanup') cmd = 'clarify';
      await runAiTask(cmd, { reason: 'slash' });
      hideSlashHelper();
      return;
    }
  }
  // Save
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    onEditorInput();
  }
  // Autonomous toggle
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    const t = $('#autonomousToggle');
    t.checked = !t.checked;
    state.settings.autonomousMode = t.checked;
    saveState();
    if (t.checked) scheduleAutonomousProcessing();
  }
});

// ---------- Suggestions actions ----------
function acceptSuggestion(s) {
  const note = getCurrentNote();
  if (!note) return;
  // Insert as AI block
  insertAIBlockAtCursor(s);
  s.accepted = true;
  ensureMainThread(note);
  if (!s.threadId) s.threadId = note.threads[0].id; // Main
  updateNote(note);
  renderAIFeed(note);
  renderTimeline(note);
  renderHistory(note);
  renderLifelines(note);
}

function rejectSuggestion(s) {
  const note = getCurrentNote();
  if (!note) return;
  const idx = note.aiSuggestions.findIndex(x => x.timestamp === s.timestamp && x.type === s.type);
  if (idx >= 0) {
    note.aiSuggestions.splice(idx, 1);
  }
  updateNote(note);
  renderAIFeed(note);
  renderTimeline(note);
  renderHistory(note);
}

function insertTextAtCursor(el, text) {
  el.focus();
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) {
    el.innerHTML += text;
    return;
  }
  const range = sel.getRangeAt(0);
  const node = document.createTextNode(text);
  range.insertNode(node);
  range.setStartAfter(node);
  range.setEndAfter(node);
  sel.removeAllRanges();
  sel.addRange(range);
  onEditorInput();
}

// ---------- AI Task Runner ----------
async function runAiTask(type, { reason, content } = {}) {
  const note = getCurrentNote();
  if (!note) return;
  if (state.volatile.inflight) return;
  const elapsed = Date.now() - state.volatile.lastAiCallAt;
  if (elapsed < MIN_RATE_MS && reason !== 'slash') return;
  showThinking(true);
  state.volatile.inflight = true;
  try {
    let guidance = content;
    if (!guidance && type === 'diagram') guidance = 'Create a concise mermaid diagram for the main system described. Keep nodes under 8.';
    if (!guidance && type === 'mockup') guidance = 'Describe a low-fidelity wireframe layout with sections and sample copy.';
    const suggestion = await callOpenAI({ type, content: guidance, note });
    const sugObj = {
      type: suggestion.type || type || 'expand',
      content: suggestion.content || '',
      citations: suggestion.citations || [],
      steps: suggestion.steps || [],
      timestamp: nowIso(),
      accepted: false,
    };
    note.aiSuggestions = note.aiSuggestions || [];
    // Co-author mode: auto-insert into editor and mark accepted
    if (state.settings.coauthorMode) {
      insertAIBlockAtCursor(sugObj);
      sugObj.accepted = true;
      ensureMainThread(note);
      if (!sugObj.threadId) sugObj.threadId = note.threads?.[0]?.id || null;
      note.aiSuggestions.unshift(sugObj);
      updateNote(note);
      renderTimeline(note);
      renderLifelines(note);
      renderHistory(note);
    } else {
      note.aiSuggestions.unshift(sugObj);
      updateNote(note);
      renderAIFeed(note);
      renderHistory(note);
    }
  } catch (err) {
    console.error(err);
    toast(`AI error: ${err.message}`, 'danger');
  } finally {
    state.volatile.inflight = false;
    state.volatile.lastAiCallAt = Date.now();
    showThinking(false);
  }
}

function addSuggestionToBranch(sug) {
  const note = getCurrentNote(); if (!note) return;
  const name = prompt('Branch name:', 'New direction');
  if (!name) return;
  acceptSuggestion(sug);
  assignToThread(note, sug, name);
}

function showThinking(on) {
  $('#aiThinking').classList.toggle('hidden', !on);
}

function showChatThinking(on) { $('#chatThinking').classList.toggle('hidden', !on); }

// ---------- Tabs ----------
$$('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('.tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    $$('.tabpanel').forEach(p => p.classList.remove('active'));
    document.getElementById(tab).classList.add('active');
  });
});

// ---------- Settings Modal ----------
$('#settingsBtn').addEventListener('click', () => openSettings());
$('#closeSettingsBtn').addEventListener('click', () => closeSettings());
$('#saveSettingsBtn').addEventListener('click', () => saveSettings());

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === ',') {
    e.preventDefault();
    openSettings();
  }
});

function openSettings() {
  const s = state.settings;
  $('#processingDelayInput').value = s.processingDelay;
  $('#modelSelect').value = s.model || DEFAULT_MODEL;
  $('#apiKeyInput').value = state.volatile.apiKey || '';
  $('#anthropicKeyInput').value = state.volatile.anthropicKey || '';
  $('#maxTokensInput').value = s.maxTokens || 800;
  $('#passphraseInput').value = '';
  $('#settingsModal').classList.remove('hidden');
}
function closeSettings() { $('#settingsModal').classList.add('hidden'); }

async function saveSettings() {
  const apiKey = $('#apiKeyInput').value.trim();
  const anthropicKey = $('#anthropicKeyInput').value.trim();
  const passphrase = $('#passphraseInput').value;
  state.settings.processingDelay = Math.max(500, Number($('#processingDelayInput').value || 1500));
  state.settings.model = $('#modelSelect').value || DEFAULT_MODEL;
  state.settings.maxTokens = Math.max(128, Number($('#maxTokensInput').value || 800));
  if (apiKey) {
    if (passphrase.length < 6) {
      toast('Add a passphrase (6+ chars) to encrypt your key.', 'warning');
      return;
    }
    const enc = await encryptApiKey(apiKey, passphrase);
    state.settings.apiKeyEnc = enc;
    state.volatile.apiKey = apiKey; // keep in-memory for session
  }
  if (anthropicKey) {
    if (passphrase.length < 6) {
      toast('Add a passphrase (6+ chars) to encrypt your key.', 'warning');
      return;
    }
    const encC = await encryptApiKey(anthropicKey, passphrase);
    state.settings.anthropicKeyEnc = encC;
    state.volatile.anthropicKey = anthropicKey;
  }
  saveState();
  closeSettings();
  toast('Settings saved');
}

$('#autonomousToggle').addEventListener('change', (e) => {
  state.settings.autonomousMode = e.target.checked;
  saveState();
  if (e.target.checked) scheduleAutonomousProcessing();
});

$('#coauthorToggle').addEventListener('change', (e) => {
  state.settings.coauthorMode = e.target.checked;
  saveState();
});

$('#clearSuggestionsBtn').addEventListener('click', () => {
  const note = getCurrentNote();
  if (!note) return;
  note.aiSuggestions = (note.aiSuggestions || []).filter(s => s.accepted);
  updateNote(note);
  renderAIFeed(note);
  renderHistory(note);
});

$('#proposeIdeaBtn').addEventListener('click', proposeIdea);

// ---------- Notes controls ----------
$('#newNoteBtn').addEventListener('click', () => {
  const n = {
    id: uid(),
    title: 'Untitled',
    content: '',
    aiSuggestions: [],
    lastModified: nowIso(),
  };
  state.notes.unshift(n);
  saveState();
  renderNotesPicker();
  $('#notePicker').value = n.id;
  renderEditor(n);
  editorTitle.focus();
});

$('#sidebarNewNoteBtn').addEventListener('click', () => $('#newNoteBtn').click());

$('#deleteNoteBtn').addEventListener('click', () => {
  const cur = getCurrentNote();
  if (!cur) return;
  if (!confirm('Delete this note?')) return;
  state.notes = state.notes.filter(n => n.id !== cur.id);
  saveState();
  renderNotesPicker();
  if (state.notes.length) {
    $('#notePicker').value = state.notes[0].id;
    renderEditor(state.notes[0]);
  } else {
    // create a new blank
    $('#newNoteBtn').click();
  }
});

$('#notePicker').addEventListener('change', () => {
  const n = getCurrentNote();
  if (n) renderEditor(n);
  if ($('#chatView').classList.contains('active')) {
    $('#chatNoteTitle').textContent = n?.title || 'Untitled';
    renderChat();
  }
});

// ---------- Toast ----------
function toast(msg, tone='') {
  const t = document.createElement('div');
  t.textContent = msg;
  t.style.position = 'fixed';
  t.style.bottom = '18px';
  t.style.right = '18px';
  t.style.padding = '10px 12px';
  t.style.borderRadius = '10px';
  t.style.border = '1px solid var(--border)';
  t.style.background = tone==='danger' ? '#3b1212' : (tone==='warning' ? '#3b3312' : '#0f131a');
  t.style.color = 'var(--text)';
  t.style.boxShadow = 'var(--shadow)';
  document.body.appendChild(t);
  setTimeout(()=> t.remove(), 2600);
}

// ---------- Bootstrap ----------
(async function init() {
  loadState();
  if (state.notes.length === 0) {
    state.notes.push({ id: uid(), title: 'Untitled', content: '', aiSuggestions: [], lastModified: nowIso() });
  }
  applyTheme(state.settings.theme || 'dark');
  applyEditorStyle();
  renderNotesPicker();
  $('#notePicker').value = state.notes[0].id;
  renderEditor(state.notes[0]);
  $('#autonomousToggle').checked = !!state.settings.autonomousMode;
  $('#coauthorToggle').checked = !!state.settings.coauthorMode;
  try { if (window.mermaid) window.mermaid.initialize({ startOnLoad: false, theme: 'dark' }); } catch {}
  setupVoice();

  // Initialize font pickers and markdown controls
  try {
    $('#fontSelect').value = state.settings.editorFont || 'Inter, system-ui';
    $('#fontSizeSelect').value = state.settings.editorFontSize || '16px';
    $('#fontSelect').addEventListener('change', (e) => {
      state.settings.editorFont = e.target.value;
      applyEditorStyle(); saveState();
    });
    $('#fontSizeSelect').addEventListener('change', (e) => {
      state.settings.editorFontSize = e.target.value;
      applyEditorStyle(); saveState();
    });
    $('#mdPreviewToggle').addEventListener('click', () => {
      state.settings.markdownPreview = !state.settings.markdownPreview;
      $('#mdPreviewToggle').classList.toggle('active', state.settings.markdownPreview);
      enableMarkdownPreview(state.settings.markdownPreview);
    });
    if (state.settings.markdownPreview) {
      $('#mdPreviewToggle').classList.add('active');
      enableMarkdownPreview(true);
    }
    $('#mdFormatBtn').addEventListener('click', () => applyMarkdownFormatting());
  } catch {}
  // Apply layout preferences (hide AI panel by default, collapsible sidebar)
  try { applyLayoutToggles(); } catch {}

  // If we have encrypted key, ask to unlock on first use via settings.
  if (state.settings.apiKeyEnc) {
    // try sessionStorage for a cached thumb key
    openUnlockIfNeeded();
  }
})();

function openUnlockIfNeeded() {
  // Lightweight unlock prompt inline in settings modal using passphrase
  openSettings();
  $('#apiKeyInput').placeholder = 'Encrypted — enter passphrase to unlock';
  $('#apiKeyInput').value = '';
}

// Attempt unlock when passphrase typed and field blurs
$('#passphraseInput').addEventListener('change', async () => {
  const pass = $('#passphraseInput').value;
  if (pass.length < 6) return;
  try {
    if (state.settings.apiKeyEnc) {
      const key = await decryptApiKey(state.settings.apiKeyEnc, pass);
      state.volatile.apiKey = key;
      $('#apiKeyInput').value = key.replace(/.(?=.{4})/g, '•');
    }
    if (state.settings.anthropicKeyEnc) {
      const akey = await decryptApiKey(state.settings.anthropicKeyEnc, pass);
      state.volatile.anthropicKey = akey;
      $('#anthropicKeyInput').value = akey.replace(/.(?=.{4})/g, '•');
    }
    toast('Keys unlocked');
  } catch {
    toast('Failed to unlock with that passphrase', 'danger');
  }
});

// ---------- AI Blocks ----------
function insertAIBlockAtCursor(s) {
  const block = document.createElement('div');
  block.className = 'ai-block';
  block.setAttribute('data-type', s.type);
  block.setAttribute('data-ts', s.timestamp || nowIso());

  const header = document.createElement('div');
  header.className = 'ai-block-header';
  const pill = document.createElement('span');
  pill.className = `pill ${s.type}`;
  pill.textContent = `AI · ${s.type}`;
  const actions = document.createElement('div');
  actions.className = 'ai-block-actions';
  const toTextBtn = document.createElement('button');
  toTextBtn.className = 'btn btn-ghost';
  toTextBtn.textContent = 'Flatten';
  toTextBtn.title = 'Convert to plain text';
  toTextBtn.onclick = () => flattenAIBlock(block);
  const removeBtn = document.createElement('button');
  removeBtn.className = 'btn btn-ghost';
  removeBtn.textContent = 'Remove';
  removeBtn.onclick = () => { block.remove(); onEditorInput(); };
  actions.appendChild(toTextBtn);
  actions.appendChild(removeBtn);
  header.appendChild(pill);
  header.appendChild(actions);

  const content = document.createElement('div');
  content.className = 'content';
  if (s.type === 'diagram') {
    const d = document.createElement('div');
    d.className = 'mermaid';
    d.textContent = s.content || '';
    content.appendChild(d);
    try { if (window.mermaid) window.mermaid.init(undefined, d); } catch {}
  } else {
    content.innerText = s.content || '';
  }

  if (s.citations?.length) {
    const cites = document.createElement('div');
    cites.className = 'muted';
    cites.style.marginTop = '8px';
    cites.innerHTML = s.citations.map(c => `<a href="${c.url}" target="_blank" rel="noopener">${escapeHtml(c.title || c.url)}</a>`).join(' • ');
    content.appendChild(cites);
  }
  if (s.steps?.length) {
    const ul = document.createElement('ul');
    for (const step of s.steps) {
      const li = document.createElement('li');
      li.textContent = step;
      ul.appendChild(li);
    }
    content.appendChild(ul);
  }

  block.appendChild(header);
  block.appendChild(content);
  insertNodeAtCursor(editor, block);
  onEditorInput();
}

function flattenAIBlock(block) {
  const text = block.querySelector('.content')?.innerText || '';
  const node = document.createTextNode(`\n${text}\n`);
  block.replaceWith(node);
  onEditorInput();
}

function insertNodeAtCursor(el, node) {
  el.focus();
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) {
    el.appendChild(node);
    return;
  }
  const range = sel.getRangeAt(0);
  range.collapse(false);
  range.insertNode(node);
  range.setStartAfter(node);
  range.setEndAfter(node);
  sel.removeAllRanges();
  sel.addRange(range);
}

// ---------- Top navigation (Notebook / Chat) ----------
$$('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('.nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const view = btn.dataset.view;
    switchView(view);
  });
});

function switchView(view) {
  $('#notebookView').classList.toggle('active', view === 'notebook');
  $('#chatView').classList.toggle('active', view === 'chat');
  $('#chatNoteTitle').textContent = getCurrentNote()?.title || 'Untitled';
  if (view === 'chat') renderChat();
}

// ---------- Chat ----------
function getChat(note) {
  note.chat = note.chat || [];
  return note.chat;
}

function renderChat() {
  const note = getCurrentNote();
  if (!note) return;
  const msgs = getChat(note);
  const wrap = $('#chatMessages');
  wrap.innerHTML = '';
  for (const m of msgs) {
    const div = document.createElement('div');
    div.className = `msg ${m.role}`;
    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = `${m.role} • ${new Date(m.timestamp).toLocaleTimeString()}`;
    const body = document.createElement('div');
    body.textContent = m.content;
    div.appendChild(meta);
    div.appendChild(body);
    if (m.role === 'assistant') {
      const actions = document.createElement('div');
      actions.className = 'ai-block-actions';
      const insertBtn = document.createElement('button');
      insertBtn.className = 'btn btn-ghost';
      insertBtn.textContent = 'Insert into note';
      insertBtn.onclick = () => {
        insertAIBlockAtCursor({ type:'expand', content: m.content, timestamp: nowIso() });
        switchView('notebook');
      };
      actions.appendChild(insertBtn);
      div.appendChild(actions);
    }
    wrap.appendChild(div);
  }
  wrap.scrollTop = wrap.scrollHeight;
}

$('#chatSendBtn').addEventListener('click', sendChat);
$('#chatInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendChat();
  }
});

async function sendChat() {
  const note = getCurrentNote();
  if (!note) return;
  const input = $('#chatInput');
  const text = input.value.trim();
  if (!text) return;
  const msgs = getChat(note);
  msgs.push({ role:'user', content: text, timestamp: nowIso() });
  input.value = '';
  updateNote(note);
  renderChat();
  showChatThinking(true);
  try {
    const assistant = await callOpenAIChat({ note, chat: msgs });
    msgs.push({ role:'assistant', content: assistant, timestamp: nowIso() });
    updateNote(note);
    renderChat();
  } catch (e) {
    toast(`Chat error: ${e.message}`, 'danger');
  } finally {
    showChatThinking(false);
  }
}

// already defined above

async function callOpenAIChat({ note, chat }) {
  const apiKey = state.volatile.apiKey;
  if (!apiKey) {
    const last = chat.slice(-1)[0]?.content || '';
    return `Offline demo assistant: I hear "${last.slice(0,160)}". One next step: summarize your goal in one sentence and list 3 concrete actions.`;
  }
  const noteCtx = (note.content || '').replace(/<[^>]+>/g, ' ').slice(-2000);
  const system = 'You are a helpful collaborator chatting with the user about their note. Be concise but insightful.';
  const messages = [
    { role: 'system', content: system },
    { role: 'user', content: `Context (excerpt from note):\n${noteCtx}` },
    ...chat.slice(-12).map(m => ({ role: m.role, content: m.content }))
  ];
  const body = { model: state.settings.model || DEFAULT_MODEL, messages, temperature: 0.5, max_tokens: Math.max(128, Number(state.settings.maxTokens || 800)) };
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` }, body: JSON.stringify(body)
  });
  if (!res.ok) return `Assistant: (fallback) couldn't reach API (${res.status}). Consider trying again.`;
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || '';
}

// ---------- Task Queue & Classifier ----------
async function classifyTasks(note) {
  const apiKey = state.volatile.apiKey;
  if (!apiKey) {
    const types = detectTasksFromContent((note.content||'').replace(/<[^>]+>/g,' '));
    return types.map(t => ({ type: t.toUpperCase(), why: 'offline heuristic' }));
  }
  const system = 'You are a triage agent. Input is a raw idea note. Identify up to 3 tasks from: RESEARCH, CLEANUP, PLAN, DIAGRAM, MOCKUP. Return JSON: [{"type":"RESEARCH","why":"..."}]';
  const user = (note.content || '').replace(/<[^>]+>/g, ' ').slice(-3500);
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':`Bearer ${apiKey}` },
    body: JSON.stringify({ model: state.settings.model || DEFAULT_MODEL, messages:[{role:'system',content:system},{role:'user',content:user}], temperature:0 })
  });
  if (!res.ok) return [];
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content?.trim() || '[]';
  let arr = [];
  try { arr = JSON.parse(text); } catch { arr = []; }
  return Array.isArray(arr) ? arr.slice(0,3) : [];
}

function enqueueTasks(tasks, note) {
  note.tasks = note.tasks || [];
  for (const t of tasks) {
    const id = uid();
    const typeMap = { RESEARCH:'research', CLEANUP:'clarify', PLAN:'plan', DIAGRAM:'diagram', MOCKUP:'mockup' };
    const kind = typeMap[(t.type || '').toUpperCase()] || 'expand';
    const task = { id, type: kind, status: 'QUEUED', created_at: nowIso(), why: t.why || '', payload: t.payload || {} };
    state.volatile.queue.push({ noteId: note.id, task });
    note.tasks.push(task);
  }
  updateNote(note);
  renderTasks(note);
  processQueue();
}

function renderTasks(note) {
  const list = $('#taskList');
  list.innerHTML = '';
  const items = (note.tasks || []).slice(-6);
  for (const t of items) {
    const span = document.createElement('span');
    span.className = `task ${t.status.toLowerCase()}`;
    span.textContent = `${t.type}`;
    list.appendChild(span);
  }
}

async function processQueue() {
  if (state.volatile.running) return;
  const job = state.volatile.queue.shift();
  if (!job) return;
  state.volatile.running = true;
  const note = state.notes.find(n => n.id === job.noteId);
  if (!note) { state.volatile.running = false; return; }
  const task = note.tasks.find(x => x.id === job.task.id) || job.task;
  task.status = 'RUNNING';
  updateNote(note); renderTasks(note);
  // respect rate limit
  const since = Date.now() - state.volatile.lastAiCallAt;
  if (since < MIN_RATE_MS) await new Promise(r => setTimeout(r, MIN_RATE_MS - since));
  try {
    await runAiTask(task.type, { reason: 'autonomous' });
    task.status = 'DONE';
  } catch (e) {
    task.status = 'ERROR';
  } finally {
    updateNote(note); renderTasks(note);
    state.volatile.running = false;
    // process next
    setTimeout(processQueue, 200);
  }
}

// Hook autonomous to classifier + queue
async function maybeProcessAutonomously() {
  if (state.volatile.inflight || state.volatile.running) return;
  const note = getCurrentNote(); if (!note) return;

  // Gate by idle time and content quality
  const now = Date.now();
  const idleMs = now - (state.volatile.lastUserEditAt || 0);
  const minIdle = Math.max(8000, Number(state.settings.processingDelay || 1500));
  if (idleMs < minIdle) return; // user still typing

  // Rate limit across calls
  const elapsed = now - state.volatile.lastAiCallAt;
  if (elapsed < MIN_RATE_MS) return;

  // Avoid spamming when there are already pending suggestions
  const pending = (note.aiSuggestions || []).filter(s => !s.accepted).length;
  if (pending >= 3) return;

  // Require meaningful content and triggers
  const text = plainText(note.content || '');
  if (text.length < 120) return;
  const lower = text.toLowerCase();
  const strongTrigger = /\?|\bresearch\b|\bhow\b|\bwhy\b|\bplan\b|\bclarify\b|\btodo\b/.test(lower);
  if (!strongTrigger) return;

  // Skip if we already processed an identical recent snapshot
  note._lastAiHash = note._lastAiHash || '';
  const fp = contentFingerprint(note);
  if (note._lastAiHash === fp) return;
  try {
    const tasks = await classifyTasks(note);
    if (tasks.length) {
      enqueueTasks(tasks, note);
      note._lastAiHash = fp; updateNote(note);
    }
  } catch (e) {
    console.warn('Classifier error', e);
  }
}

// ---------- Reverse ideation ----------
async function proposeIdea() {
  const note = getCurrentNote(); if (!note) return;
  showThinking(true);
  try {
    const titles = state.notes.map(n => `- ${n.title}`).join('\n');
    const prompt = `Based on these past entries, propose one fresh, specific idea with a title and 3 bullets. Output JSON {type:'expand', content:'...'}\n${titles}`;
    await runAiTask('expand', { reason: 'slash', content: prompt });
  } finally {
    showThinking(false);
  }
}

// ---------- Lifelines (threads) ----------
function ensureMainThread(note) {
  if (!note) return;
  note.threads = note.threads || [];
  if (!note.threads.find(t => t.name === 'Main')) {
    note.threads.push({ id: uid(), name: 'Main' });
  }
  return note.threads[0];
}

function assignToThread(note, sug, name) {
  ensureMainThread(note);
  let th = note.threads.find(t => t.name === name);
  if (!th) { th = { id: uid(), name }; note.threads.push(th); }
  sug.threadId = th.id;
  updateNote(note);
  renderTimeline(note);
  renderLifelines(note);
}

function renderLifelines(note) {
  const el = $('#lifelines');
  if (!el || !note) return;
  
  el.innerHTML = '';
  const mainThread = ensureMainThread(note);
  if (!mainThread) return;

  const byThread = {};
  for (const t of note.threads || []) {
    byThread[t.id] = { thread: t, items: [] };
  }
  
  for (const s of (note.aiSuggestions || []).filter(x => x?.accepted)) {
    const tid = s.threadId || mainThread.id; // default Main
    if (!byThread[tid]) continue;
    byThread[tid].items.push(s);
  }
  for (const key of Object.keys(byThread)) {
    const { thread, items } = byThread[key];
    const wrap = document.createElement('div');
    wrap.className = 'thread';
    const title = document.createElement('div');
    title.className = 'thread-title';
    title.textContent = thread.name;
    const lane = document.createElement('div');
    lane.className = 'lane';
    for (const s of items) {
      const row = document.createElement('div');
      row.textContent = `${s.type}: ${(s.content || '').slice(0,160)}`;
      lane.appendChild(row);
    }
    wrap.appendChild(title);
    wrap.appendChild(lane);
    el.appendChild(wrap);
  }
  if (!el.children.length) {
    const empty = document.createElement('div');
    empty.className = 'muted';
    empty.textContent = 'Accepted items grouped by direction appear here.';
    el.appendChild(empty);
  }
}

// ---------- Voice Capture (Web Speech API) ----------
let recog = null; let recognizing = false; let interim = '';
function setupVoice() {
  const btn = $('#micBtn');
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    btn.addEventListener('click', () => toast('Speech recognition not supported in this browser', 'warning'));
    return;
  }
  recog = new SR();
  recog.lang = 'en-US';
  recog.interimResults = true;
  recog.continuous = true;
  recog.onresult = (e) => {
    let finalText = '';
    for (let i=e.resultIndex; i<e.results.length; i++) {
      const res = e.results[i];
      if (res.isFinal) finalText += res[0].transcript;
      else interim = res[0].transcript;
    }
    if (finalText) {
      insertTextAtCursor(editor, ` ${finalText} `);
      scheduleAutonomousProcessing();
    }
  };
  recog.onerror = (event) => {
    const errorMessage = event.error === 'aborted' ? 'Speech recognition was aborted' : 'Speech recognition error occurred';
    toast(errorMessage, 'warning');
    stopVoice();
  };
  recog.onend = () => { 
    recognizing = false; 
    $('#micBtn').classList.remove('active');
  };
  btn.addEventListener('click', () => {
    if (recognizing) { stopVoice(); } else { startVoice(); }
  });
}

function startVoice() {
  if (!recog) return;
  recognizing = true; $('#micBtn').classList.add('active');
  try { recog.start(); } catch {}
}
function stopVoice() { try { recog.stop(); } catch {} }

// ---------- Sidebar ----------
function renderSidebarList() {
  const list = $('#noteList'); if (!list) return;
  const q = (state.volatile.search || '').toLowerCase();
  list.innerHTML = '';
  const items = state.notes.filter(n => !q || (n.title||'').toLowerCase().includes(q) || (n.content||'').toLowerCase().includes(q));
  for (const n of items) {
    const div = document.createElement('div');
    div.className = 'note-item' + (getCurrentNote()?.id === n.id ? ' active' : '');
    const t = document.createElement('div');
    t.className = 'title';
    t.textContent = n.title || 'Untitled';
    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = new Date(n.lastModified).toLocaleDateString();
    div.appendChild(t); div.appendChild(meta);
    div.addEventListener('click', () => {
      $('#notePicker').value = n.id;
      renderEditor(n);
    });
    list.appendChild(div);
  }
}

$('#noteSearch').addEventListener('input', (e) => {
  state.volatile.search = e.target.value;
  renderSidebarList();
});

// ---------- Theme ----------
$('#themeToggle').addEventListener('click', () => toggleTheme());
function applyTheme(theme) {
  const t = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', t);
  state.settings.theme = t;
  saveState();
  $('#themeToggle').textContent = t === 'light' ? '☾' : '☀︎';
  try {
    if (window.mermaid) {
      window.mermaid.initialize({ startOnLoad: false, theme: t === 'light' ? 'default' : 'dark' });
      const nodes = $$('.mermaid');
      if (nodes.length) window.mermaid.init(undefined, nodes);
    }
  } catch {}
}
function toggleTheme() { applyTheme(state.settings.theme === 'light' ? 'dark' : 'light'); }

// ---------- Editor Style & Markdown ----------
function applyEditorStyle() {
  const root = document.documentElement;
  root.style.setProperty('--editor-font-family', state.settings.editorFont || 'Inter, system-ui');
  root.style.setProperty('--editor-font-size', state.settings.editorFontSize || '16px');
}

function markdownToHtml(md) {
  try {
    if (window.marked) {
      return window.marked.parse(md, { breaks: true, gfm: true });
    }
  } catch {}
  return md;
}

function enableMarkdownPreview(on) {
  const ed = $('#noteEditor');
  if (on) {
    if (!state.volatile.mdBackup) state.volatile.mdBackup = ed.innerHTML;
    const raw = ed.innerText;
    ed.innerHTML = markdownToHtml(raw);
    ed.setAttribute('contenteditable','false');
  } else {
    if (state.volatile.mdBackup != null) {
      ed.innerHTML = state.volatile.mdBackup;
      state.volatile.mdBackup = null;
    }
    ed.setAttribute('contenteditable','true');
  }
}

function applyMarkdownFormatting() {
  const ed = $('#noteEditor');
  const html = markdownToHtml(ed.innerText);
  ed.innerHTML = html;
  onEditorInput();
}

// ---------- Layout Toggles (AI panel + Sidebar) ----------
function applyLayoutToggles() {
  const main = document.getElementById('notebookView');
  if (!main) return;
  main.classList.toggle('no-ai', !state.settings.showAiPanel);
  main.classList.toggle('sidebar-collapsed', !!state.settings.sidebarCollapsed);
  // Button active states
  const aiBtn = document.getElementById('aiPanelToggleBtn');
  if (aiBtn) aiBtn.classList.toggle('active', !!state.settings.showAiPanel);
  const sbBtn = document.getElementById('sidebarToggleBtn');
  if (sbBtn) sbBtn.classList.toggle('active', !!state.settings.sidebarCollapsed);
}

document.getElementById('aiPanelToggleBtn').addEventListener('click', () => {
  state.settings.showAiPanel = !state.settings.showAiPanel;
  saveState();
  applyLayoutToggles();
});
document.getElementById('sidebarToggleBtn').addEventListener('click', () => {
  state.settings.sidebarCollapsed = !state.settings.sidebarCollapsed;
  saveState();
  applyLayoutToggles();
});

// Improve with Claude
document.getElementById('improveNoteBtn').addEventListener('click', () => reviewAndImproveWithClaude());
