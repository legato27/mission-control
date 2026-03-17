'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';

type Tab = 'team' | 'inbox' | 'playbooks';

// Matches the AGENT_COLORS order in page.tsx (assigned by position index)
const AGENT_COLORS = [
  '#20b0b0', '#2060d0', '#20a090', '#d04060',
  '#608030', '#a09060', '#9040d0', '#d08020',
];

const TEMPLATES = [
  { name: 'DAILY MORNING BRIEFING',    desc: 'Every day at 9am. Summarize priorities, blockers, and what changed overnight.' },
  { name: 'NIGHTLY CODE REVIEW DIGEST', desc: 'Every night at midnight. Review the day and summarize risky changes or regressions.' },
  { name: 'HOURLY HEALTH CHECK',        desc: 'Every 60 minutes. Report runtime health, failures, and anything that needs intervention.' },
  { name: 'WEEKLY PROGRESS REPORT',     desc: 'Every Monday at 8am. Roll up wins, unfinished work, and next steps.' },
  { name: 'CONTINUOUS MONITOR',         desc: 'Every 15 minutes. Watch for drift, silent failures, or anything unusual.' },
];

export default function RightPanel() {
  const [tab, setTab]             = useState<Tab>('team');
  const [collapsed, setCollapsed] = useState(false);
  const [expanded, setExpanded]   = useState<string | null>(null);

  const agents       = useStore(s => s.agents);
  const plannedRoles = useStore(s => s.plannedRoles);

  // Auto-expand the first agent when the list first loads
  const firstId = agents[0]?.id ?? null;
  const openId  = expanded ?? firstId;

  if (collapsed) {
    return (
      <div className="w-8 flex-shrink-0 bg-[#0b0a07] border-l border-[#252018] flex items-center justify-center">
        <button
          onClick={() => setCollapsed(false)}
          className="text-[#5a5030] hover:text-[#9a8850] text-[10px] font-mono uppercase tracking-widest transition-colors"
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          Expand HQ
        </button>
      </div>
    );
  }

  return (
    <div className="w-64 flex-shrink-0 bg-[#0b0a07] border-l border-[#252018] flex flex-col relative">
      {/* Collapse strip */}
      <div className="absolute left-0 top-0 bottom-0 w-5 flex items-center justify-center border-r border-[#1a1810] z-10">
        <button
          onClick={() => setCollapsed(true)}
          className="text-[#3a3020] hover:text-[#7a6a40] text-[9px] font-mono uppercase tracking-widest transition-colors"
          style={{ writingMode: 'vertical-rl' }}
        >
          Collapse HQ
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 ml-5 overflow-hidden">

        {/* Header */}
        <div className="px-4 pt-4 pb-3 border-b border-[#1e1a10]">
          <p className="text-[11px] font-mono tracking-[0.2em] text-[#c09830] uppercase mb-1">
            Headquarters
          </p>
          <p className="text-[11px] text-[#504830] font-mono leading-relaxed">
            Monitor outputs, runs, and schedules.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#1e1a10]">
          {(['team', 'inbox', 'playbooks'] as Tab[]).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2 text-[10px] font-mono uppercase tracking-widest transition-colors ${
                tab === t
                  ? 'text-white border-b-2 border-[#c09830]'
                  : 'text-[#4a4028] hover:text-[#7a6a40]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto hq-scrollbar">

          {/* ── TEAM ──────────────────────────────────────────────────────── */}
          {tab === 'team' && (
            <div className="py-3">

              {/* CEO root node */}
              <div className="px-4 pb-3 border-b border-[#1a1810]">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-base">👤</span>
                  <span className="text-[11px] font-mono font-bold text-white uppercase tracking-wider">
                    Joseph
                  </span>
                  <span className="text-[9px] font-mono text-[#c09830] uppercase tracking-widest ml-auto">
                    CEO
                  </span>
                </div>
                <p className="text-[10px] text-[#504830] font-mono leading-relaxed pl-6">
                  Final authority · full override · direct access to all agents
                </p>
              </div>

              {/* Tree connector */}
              <div className="px-4 pt-2 pb-1">
                <div className="w-px h-3 bg-[#2a2418] ml-2" />
              </div>

              {/* Active agents — fully dynamic from store */}
              <div className="px-3 flex flex-col gap-1">
                {agents.map((agent, idx) => {
                  const color   = AGENT_COLORS[idx % AGENT_COLORS.length];
                  const isFirst = idx === 0;
                  const isOpen  = openId === agent.id;
                  // Indent nested agents (everyone after the first/chief)
                  const indent  = isFirst ? 0 : 20;

                  return (
                    <div key={agent.id}>
                      {!isFirst && (
                        <div className="flex items-center pl-5 mb-0.5">
                          <div className="w-3 h-px bg-[#2a2418]" />
                        </div>
                      )}

                      <button
                        onClick={() => setExpanded(isOpen ? null : agent.id)}
                        className={`text-left px-3 py-2 border transition-colors ${
                          isOpen
                            ? 'border-[#2a2018] bg-[#0f0e0b]'
                            : 'border-[#1a1810] hover:border-[#2a2018] hover:bg-[#0d0c09]'
                        }`}
                        style={{ marginLeft: indent, width: `calc(100% - ${indent}px)` }}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm leading-none">{agent.emoji}</span>
                          <span className="text-[11px] font-mono font-bold uppercase tracking-wide" style={{ color }}>
                            {agent.name}
                          </span>
                          <span className="text-[9px] font-mono text-[#504830] uppercase tracking-widest ml-auto truncate max-w-[72px]">
                            {agent.role}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5 pl-5">
                          <span
                            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                            style={{ backgroundColor: agent.status === 'active' ? '#40e040' : '#3a3020' }}
                          />
                          <span
                            className="text-[9px] font-mono uppercase tracking-widest"
                            style={{ color: agent.status === 'active' ? '#40c040' : '#3a3020' }}
                          >
                            {agent.status}
                          </span>
                          {agent.model && (
                            <span className="text-[9px] font-mono text-[#2a2418] ml-auto truncate">
                              {agent.model}
                            </span>
                          )}
                        </div>
                      </button>

                      {/* Expanded: duties from TEAM.md */}
                      {isOpen && (agent.duties?.length ?? 0) > 0 && (
                        <div
                          className="border border-t-0 border-[#1a1810] bg-[#0d0c09] px-3 py-2"
                          style={{ marginLeft: indent, width: `calc(100% - ${indent}px)` }}
                        >
                          <ul className="flex flex-col gap-1">
                            {agent.duties!.map(d => (
                              <li key={d} className="flex items-start gap-1.5">
                                <span className="text-[#3a3020] font-mono text-[10px] mt-0.5 flex-shrink-0">›</span>
                                <span className="text-[10px] font-mono text-[#605040] leading-relaxed">{d}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Planned roles — dynamic from TEAM.md */}
              {plannedRoles.length > 0 && (
                <div className="px-3 mt-4 pt-3 border-t border-[#1a1810]">
                  <p className="text-[9px] font-mono uppercase tracking-widest text-[#2a2418] mb-2 px-1">
                    Planned · not yet deployed
                  </p>
                  <div className="flex flex-col gap-1">
                    {plannedRoles.map(p => (
                      <div
                        key={p.title}
                        className="flex items-center gap-2 px-3 py-1.5 border border-dashed border-[#1a1810]"
                      >
                        <span className="text-xs opacity-40">{p.emoji}</span>
                        <span className="text-[10px] font-mono text-[#2a2418] uppercase tracking-wide">
                          {p.title}
                        </span>
                        <span className="text-[9px] font-mono text-[#1e1810] ml-auto leading-relaxed text-right truncate max-w-[72px]">
                          {p.desc.split(',')[0]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Standing orders */}
              <div className="px-4 mt-4 pt-3 border-t border-[#1a1810]">
                <p className="text-[9px] font-mono text-[#2a2418] leading-relaxed uppercase tracking-wide">
                  No external actions without Joseph's approval · all activity logged · Joseph has full override
                </p>
              </div>
            </div>
          )}

          {/* ── INBOX ─────────────────────────────────────────────────────── */}
          {tab === 'inbox' && (
            <div className="p-4">
              <p className="text-[11px] text-[#3a3020] font-mono">No messages yet.</p>
            </div>
          )}

          {/* ── PLAYBOOKS ─────────────────────────────────────────────────── */}
          {tab === 'playbooks' && (
            <>
              <div className="px-4 pt-4 pb-3 border-b border-[#1e1a10]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono tracking-widest text-[#9a8048] uppercase">
                    Playbooks
                  </span>
                  <button className="text-[10px] font-mono uppercase tracking-widest text-[#5a5030] hover:text-[#9a8850] border border-[#2a2418] hover:border-[#4a4028] px-2 py-0.5 transition-colors">
                    Refresh
                  </button>
                </div>
                <p className="text-[11px] text-[#3a3020] font-mono leading-relaxed">
                  Launch reusable schedules for the whole headquarters.
                </p>
              </div>
              <div className="px-4 py-3 border-b border-[#1e1a10]">
                <p className="text-[10px] font-mono uppercase tracking-widest text-[#504830] mb-2">Active Jobs</p>
                <p className="text-[11px] text-[#302818] font-mono">No active playbooks yet.</p>
              </div>
              <div className="px-4 py-3">
                <p className="text-[10px] font-mono uppercase tracking-widest text-[#504830] mb-3">Templates</p>
                <div className="flex flex-col gap-2">
                  {TEMPLATES.map(tpl => (
                    <button
                      key={tpl.name}
                      className="text-left p-3 border border-[#1e1a10] hover:border-[#3a3020] hover:bg-[#0f0e0b] transition-colors group"
                    >
                      <p className="text-[10px] font-mono text-[#b09040] uppercase tracking-wide mb-1.5 group-hover:text-[#d0b050] transition-colors">
                        {tpl.name}
                      </p>
                      <p className="text-[11px] font-mono text-[#3a3020] leading-relaxed group-hover:text-[#504830] transition-colors">
                        {tpl.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
