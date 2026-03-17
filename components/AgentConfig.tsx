'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/lib/store';

const AGENTS = [
  { id: 'kai', name: 'Kai' },
  { id: 'neo', name: 'Neo' },
  { id: 'sage', name: 'Sage' },
];

const FILES = [
  'SOUL.md',
  'AGENTS.md',
  'HEARTBEAT.md',
  'TOOLS.md',
  'TEAM.md',
  'USER.md',
];

export function AgentConfig() {
  const [selectedAgent, setSelectedAgent] = useState<string>('neo');
  const [fileContents, setFileContents] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Load config on agent change
  useEffect(() => {
    async function fetchConfig() {
      setLoading(true);
      try {
        const res = await fetch(`/api/config?agent=${selectedAgent}`);
        const data = await res.json();
        setFileContents(data.files || {});
      } catch (e) {
        console.error('Failed to load config', e);
      }
      setLoading(false);
    }
    fetchConfig();
  }, [selectedAgent]);

  const handleChange = (file: string, value: string) => {
    setFileContents((prev) => ({ ...prev, [file]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agent: selectedAgent, files: fileContents }),
      });
      // Optionally refresh data store if needed
    } catch (e) {
      console.error('Save error', e);
    }
    setSaving(false);
  };

  return (
    <div className="bg-slate-900/80 border border-slate-700 rounded-lg p-4">
      <h2 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
        <span className="text-2xl">⚙️</span> Agent Config
      </h2>

      {/* Agent selector */}
      <div className="mb-4">
        <label className="block text-slate-300 mb-1">Select Agent</label>
        <select
          value={selectedAgent}
          onChange={(e) => setSelectedAgent(e.target.value)}
          className="w-full bg-slate-800 text-white p-2 rounded"
        >
          {AGENTS.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </div>

      {/* File editors */}
      {loading ? (
        <p className="text-slate-400">Loading...</p>
      ) : (
        FILES.map((file) => (
          <div key={file} className="mb-4">
            <label className="block text-slate-300 mb-1">{file}</label>
            <textarea
              value={fileContents[file] || ''}
              onChange={(e) => handleChange(file, e.target.value)}
              rows={6}
              className="w-full bg-slate-800 text-white p-2 rounded focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        ))
      )}

      <button
        onClick={handleSave}
        disabled={saving}
        className="mt-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded disabled:opacity-50"
      >
        {saving ? 'Saving...' : 'Save Changes'}
      </button>
    </div>
  );
}
