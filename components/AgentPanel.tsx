'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Agent } from '@/lib/types';

type Tab = 'workspace' | 'memory' | 'config';

interface FileEntry {
  name: string;
  path: string;
  exists: boolean;
}

interface FilesData {
  workspace: FileEntry[];
  memory: FileEntry[];
  config: FileEntry[];
}

// Per-agent accent colours (matches TopBar AGENT_COLORS index order: kai=0, neo=1, sage=2)
const AGENT_ACCENT: Record<string, string> = {
  kai:  '#20b0b0',
  neo:  '#2060d0',
  sage: '#20a090',
};

export default function AgentPanel({
  agent,
  onClose,
}: {
  agent: Agent;
  onClose: () => void;
}) {
  const [tab, setTab]               = useState<Tab>('workspace');
  const [files, setFiles]           = useState<FilesData | null>(null);
  const [selected, setSelected]     = useState<FileEntry | null>(null);
  const [content, setContent]       = useState('');
  const [original, setOriginal]     = useState('');
  const [loading, setLoading]       = useState(false);
  const [saving, setSaving]         = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved' | 'error'>('idle');

  const accent = AGENT_ACCENT[agent.id] ?? '#c09830';

  // ── Fetch file list when agent changes ────────────────────────────────────
  useEffect(() => {
    setFiles(null);
    setSelected(null);
    setContent('');
    setOriginal('');
    fetch(`/api/agent/${agent.id}/files`)
      .then(r => r.json())
      .then((data: FilesData) => setFiles(data))
      .catch(() => setFiles({ workspace: [], memory: [], config: [] }));
  }, [agent.id]);

  // ── Open first existing file when tab or file list changes ────────────────
  const openFile = useCallback(async (file: FileEntry) => {
    setSelected(file);
    setLoading(true);
    setSaveStatus('idle');
    try {
      const r = await fetch(
        `/api/agent/${agent.id}/file?path=${encodeURIComponent(file.path)}`,
      );
      const { content: text } = await r.json() as { content: string };
      setContent(text ?? '');
      setOriginal(text ?? '');
    } catch {
      setContent('');
      setOriginal('');
    }
    setLoading(false);
  }, [agent.id]);

  useEffect(() => {
    if (!files) return;
    const list = files[tab];
    const first = list.find(f => f.exists) ?? list[0] ?? null;
    if (first) openFile(first);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, files]);

  // ── Save ──────────────────────────────────────────────────────────────────
  const save = async () => {
    if (!selected || saving) return;
    setSaving(true);
    try {
      const r = await fetch(
        `/api/agent/${agent.id}/file?path=${encodeURIComponent(selected.path)}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content }),
        },
      );
      if (r.ok) {
        setOriginal(content);
        setSaveStatus('saved');
        // Mark file as existing in the sidebar
        setFiles(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            [tab]: prev[tab].map(f =>
              f.path === selected.path ? { ...f, exists: true } : f,
            ),
          };
        });
        setTimeout(() => setSaveStatus('idle'), 2500);
      } else {
        setSaveStatus('error');
      }
    } catch {
      setSaveStatus('error');
    }
    setSaving(false);
  };

  const isDirty  = content !== original;
  const tabFiles = files ? files[tab] : [];

  // ── Keyboard shortcut Cmd/Ctrl+S ─────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        if (isDirty) save();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDirty, content, selected, saving]);

  return (
    <div className="absolute inset-y-0 right-0 w-[540px] bg-[#0b0a07] border-l border-[#252018] flex flex-col z-20 shadow-[−4px_0_24px_#000a]">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[#252018] flex-shrink-0">
        <span className="text-2xl leading-none">{agent.emoji}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-white font-mono font-bold uppercase tracking-wider text-sm">
              {agent.name}
            </span>
            <span
              className="w-1.5 h-1.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: agent.status === 'active' ? '#40e040' : '#504830' }}
            />
            <span
              className="text-[10px] font-mono uppercase tracking-widest"
              style={{ color: agent.status === 'active' ? '#40c040' : '#504830' }}
            >
              {agent.status}
            </span>
          </div>
          <p className="text-[11px] text-[#504830] font-mono truncate">{agent.role}</p>
        </div>
        <button
          onClick={onClose}
          className="w-6 h-6 flex items-center justify-center text-[#3a3020] hover:text-[#9a8850] font-mono transition-colors flex-shrink-0 text-base"
          title="Close"
        >
          ✕
        </button>
      </div>

      {/* ── Tabs ───────────────────────────────────────────────────────────── */}
      <div className="flex border-b border-[#1e1a10] flex-shrink-0">
        {(['workspace', 'memory', 'config'] as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 text-[10px] font-mono uppercase tracking-widest transition-colors ${
              tab === t
                ? 'text-white border-b-2'
                : 'text-[#4a4028] hover:text-[#7a6a40]'
            }`}
            style={tab === t ? { borderColor: accent } : {}}
          >
            {t}
          </button>
        ))}
      </div>

      {/* ── Body: sidebar + editor ─────────────────────────────────────────── */}
      <div className="flex flex-1 min-h-0">

        {/* File list */}
        <div className="w-44 flex-shrink-0 border-r border-[#1a1810] overflow-y-auto hq-scrollbar">
          {!files && (
            <p className="text-[11px] text-[#2a2418] font-mono p-3 animate-pulse">
              Loading…
            </p>
          )}
          {tabFiles.map(f => {
            const isActive = selected?.path === f.path;
            return (
              <button
                key={f.path}
                onClick={() => openFile(f)}
                className={`w-full text-left px-3 py-2.5 text-[11px] font-mono transition-colors border-b border-[#0f0e0b] ${
                  isActive
                    ? 'bg-[#161410] text-white'
                    : f.exists
                      ? 'text-[#7a6a40] hover:text-[#b0a060] hover:bg-[#0f0e0b]'
                      : 'text-[#2a2418] hover:text-[#4a4028] hover:bg-[#0f0e0b]'
                }`}
              >
                <span className="block truncate">{f.name}</span>
                {!f.exists && (
                  <span className="text-[9px] text-[#3a3020] uppercase tracking-wider">
                    create new
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Editor */}
        <div className="flex-1 flex flex-col min-w-0">
          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <span className="text-[11px] text-[#3a3020] font-mono uppercase tracking-widest animate-pulse">
                Loading…
              </span>
            </div>
          ) : (
            <textarea
              className="flex-1 w-full p-4 bg-[#0d0c09] font-mono text-[12px] leading-relaxed resize-none outline-none border-none hq-scrollbar"
              style={{ color: '#c8b870', caretColor: accent }}
              value={content}
              onChange={e => {
                setContent(e.target.value);
                setSaveStatus('idle');
              }}
              spellCheck={false}
              placeholder={
                selected
                  ? `${selected.name} — start typing to create`
                  : 'Select a file from the sidebar'
              }
            />
          )}
        </div>
      </div>

      {/* ── Footer / save bar ──────────────────────────────────────────────── */}
      <div className="flex-shrink-0 h-9 border-t border-[#1e1a10] flex items-center px-3 gap-3 bg-[#0b0a07]">
        <span className="text-[10px] font-mono text-[#2a2418] flex-1 truncate">
          {selected ? selected.path : '—'}
        </span>

        {isDirty && (
          <span className="text-[10px] font-mono text-[#605030] uppercase tracking-wider">
            unsaved
          </span>
        )}
        {saveStatus === 'saved' && (
          <span className="text-[10px] font-mono text-[#40a040] uppercase tracking-widest">
            Saved ✓
          </span>
        )}
        {saveStatus === 'error' && (
          <span className="text-[10px] font-mono text-[#c04040] uppercase tracking-widest">
            Error ✗
          </span>
        )}

        <button
          onClick={save}
          disabled={!isDirty || saving || !selected}
          className={`text-[10px] font-mono uppercase tracking-widest px-3 py-1 border transition-colors ${
            isDirty && !saving
              ? 'border-[#4a3818] text-[#c09830] hover:border-[#8a6820] hover:text-[#e0b840]'
              : 'border-[#1a1810] text-[#2a2418] cursor-not-allowed'
          }`}
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}
