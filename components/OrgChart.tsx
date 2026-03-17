'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';

const AGENT_COLORS = [
  '#20b0b0', '#2060d0', '#20a090', '#d04060',
  '#608030', '#a09060', '#9040d0', '#d08020',
];

const CARD_W  = 272; // px — all cards the same width
const CARD_GAP = 20; // px — gap between peer cards

type AgentLike = {
  id: string; name: string; emoji: string; role: string;
  status: string; model?: string; duties?: string[];
};

// ── Primitives ─────────────────────────────────────────────────────────────────

function VLine({ h = 28 }: { h?: number }) {
  return (
    <div className="flex justify-center flex-shrink-0" style={{ height: h }}>
      <div className="w-px bg-[#3a3020] h-full" />
    </div>
  );
}

// ── CEO card ───────────────────────────────────────────────────────────────────

function CeoCard() {
  return (
    <div
      className="flex items-center gap-4 px-5 py-4 border border-[#c09830] bg-[#100e07] flex-shrink-0"
      style={{ width: CARD_W }}
    >
      <div className="w-11 h-11 flex items-center justify-center text-2xl flex-shrink-0 border border-[#c09830]/50 bg-[#c09830]/15 rounded-sm">
        👤
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <p className="text-white font-mono font-bold uppercase tracking-wider text-sm">Joseph</p>
          <span className="ml-auto text-[9px] font-mono text-[#c09830] border border-[#c09830]/40 px-1.5 py-px uppercase tracking-widest flex-shrink-0">
            CEO
          </span>
        </div>
        <p className="text-[#8a7840] font-mono text-[10px] leading-relaxed">
          Final authority · full override
        </p>
      </div>
    </div>
  );
}

// ── Agent card ─────────────────────────────────────────────────────────────────

function AgentCard({
  agent, color, expanded, onToggle,
}: {
  agent: AgentLike; color: string; expanded: boolean; onToggle: () => void;
}) {
  const isActive  = agent.status === 'active';
  const hasDuties = (agent.duties?.length ?? 0) > 0;

  return (
    <div
      className="flex-shrink-0 flex flex-col"
      style={{ width: CARD_W, border: `1px solid ${color}55`, background: '#0f0e0b' }}
    >
      {/* Header row */}
      <button
        onClick={hasDuties ? onToggle : undefined}
        className={`flex items-center gap-3 px-5 py-4 w-full text-left transition-colors ${
          hasDuties ? 'hover:bg-white/[0.03] cursor-pointer' : 'cursor-default'
        }`}
        style={{ borderBottom: expanded ? `1px solid ${color}25` : undefined }}
      >
        {/* Emoji avatar */}
        <div
          className="w-11 h-11 flex items-center justify-center text-xl flex-shrink-0 rounded-sm"
          style={{ background: color + '22', border: `1px solid ${color}40` }}
        >
          {agent.emoji}
        </div>

        {/* Name / role / model */}
        <div className="flex-1 min-w-0">
          <p
            className="font-mono font-bold uppercase tracking-wider text-sm truncate mb-1"
            style={{ color }}
          >
            {agent.name}
          </p>
          <p className="text-[#a08850] font-mono text-[10px] uppercase tracking-wide truncate">
            {agent.role}
          </p>
          {agent.model && (
            <p className="text-[#6a5e38] font-mono text-[9px] mt-0.5 truncate">{agent.model}</p>
          )}
        </div>

        {/* Status dot + expand chevron */}
        <div className="flex flex-col items-end gap-2 flex-shrink-0">
          <div className="flex items-center gap-1.5">
            <span
              className="text-[9px] font-mono uppercase tracking-wide"
              style={{ color: isActive ? '#50c050' : '#5a5040' }}
            >
              {agent.status}
            </span>
            <span
              className="w-1.5 h-1.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: isActive ? '#40e040' : '#3a3428' }}
            />
          </div>
          {hasDuties && (
            <span
              className="font-mono text-[10px] transition-transform duration-200 leading-none"
              style={{
                color: color + 'aa',
                transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
              }}
            >
              ▼
            </span>
          )}
        </div>
      </button>

      {/* Expanded duties */}
      {expanded && hasDuties && (
        <div className="px-5 pt-3 pb-4" style={{ background: color + '08' }}>
          <p
            className="text-[9px] font-mono uppercase tracking-[0.2em] mb-2.5"
            style={{ color: color + 'bb' }}
          >
            Responsibilities
          </p>
          <div className="flex flex-col gap-2">
            {agent.duties!.map(d => (
              <div key={d} className="flex items-start gap-2">
                <span
                  className="font-mono text-[10px] flex-shrink-0 mt-0.5"
                  style={{ color: color + 'cc' }}
                >
                  ›
                </span>
                <span className="text-[10px] font-mono text-[#c0a060] leading-relaxed">{d}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Planned card ───────────────────────────────────────────────────────────────

function PlannedCard({ role }: { role: { emoji: string; title: string; desc: string } }) {
  return (
    <div
      className="flex items-center gap-3 px-4 py-3 border border-dashed border-[#3a3020] bg-[#0c0a07] flex-shrink-0"
      style={{ width: 200 }}
    >
      <span className="text-xl opacity-40 flex-shrink-0">{role.emoji}</span>
      <div className="min-w-0">
        <p className="text-[10px] font-mono text-[#7a6a38] uppercase tracking-wider mb-0.5 truncate">
          {role.title}
        </p>
        <p className="text-[9px] font-mono text-[#5a4e28] leading-relaxed truncate">
          {role.desc.split(',')[0]}
        </p>
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function OrgChart({ onClose }: { onClose: () => void }) {
  const agents       = useStore(s => s.agents);
  const plannedRoles = useStore(s => s.plannedRoles);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const coordinator = agents[0] ?? null;
  const peers       = agents.slice(1);

  const toggle = (id: string) =>
    setExpandedId(prev => (prev === id ? null : id));

  const peersRowW = peers.length * CARD_W + Math.max(0, peers.length - 1) * CARD_GAP;
  const halfCard  = CARD_W / 2;
  const chartW    = Math.max(CARD_W + 96, peersRowW + 96);

  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-[#060508]">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 flex items-center justify-between px-8 py-4 border-b border-[#2a2418] bg-[#0b0a07]">
        <div className="flex items-center gap-5">
          <div>
            <p className="text-[9px] font-mono tracking-[0.35em] text-[#c09830] uppercase mb-0.5">
              JMT Office
            </p>
            <h1 className="text-[15px] font-mono font-bold text-white uppercase tracking-[0.18em]">
              Chain of Command
            </h1>
          </div>
          <div className="h-8 w-px bg-[#2a2418]" />
          <div className="flex gap-4 text-[10px] font-mono items-center">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#40e040]" />
              <span className="text-[#8a7840]">Active</span>
              <span className="text-[#c09830] font-bold">{agents.length}</span>
            </span>
            <span className="text-[#4a4030]">·</span>
            <span className="text-[#8a7840]">
              Planned <span className="text-[#9a8848] font-bold">{plannedRoles.length}</span>
            </span>
          </div>
        </div>

        <button
          onClick={onClose}
          className="flex items-center gap-2 px-4 py-2 border border-[#3a3020] text-[#8a7840] hover:text-[#c09830] hover:border-[#6a5a30] font-mono text-[10px] uppercase tracking-widest transition-colors"
        >
          ✕ &nbsp;Close
        </button>
      </div>

      {/* ── Scrollable chart ────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto">
        <div
          className="flex flex-col items-center py-12 px-12 mx-auto"
          style={{ minWidth: chartW }}
        >

          {/* CEO */}
          <CeoCard />
          <VLine h={28} />

          {/* Coordinator */}
          {coordinator && (
            <AgentCard
              agent={coordinator}
              color={AGENT_COLORS[0]}
              expanded={expandedId === coordinator.id}
              onToggle={() => toggle(coordinator.id)}
            />
          )}

          {/* Branch to peers */}
          {peers.length > 0 && (
            <>
              <VLine h={24} />

              <div className="relative flex-shrink-0" style={{ width: peersRowW }}>
                {peers.length > 1 && (
                  <div
                    className="absolute top-0 h-px bg-[#3a3020]"
                    style={{ left: halfCard, right: halfCard }}
                  />
                )}

                <div className="flex" style={{ gap: CARD_GAP }}>
                  {peers.map((agent, i) => (
                    <div
                      key={agent.id}
                      className="flex flex-col items-center flex-shrink-0"
                      style={{ width: CARD_W }}
                    >
                      <div className="w-px bg-[#3a3020]" style={{ height: 24 }} />
                      <AgentCard
                        agent={agent}
                        color={AGENT_COLORS[(i + 1) % AGENT_COLORS.length]}
                        expanded={expandedId === agent.id}
                        onToggle={() => toggle(agent.id)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ── Planned roles ─────────────────────────────────────────────── */}
          {plannedRoles.length > 0 && (
            <div className="mt-14 w-full" style={{ maxWidth: Math.max(700, peersRowW) }}>
              <div className="flex items-center gap-4 mb-6">
                <div className="flex-1 h-px bg-[#2a2418]" />
                <span className="text-[9px] font-mono uppercase tracking-[0.3em] text-[#6a5a30]">
                  Planned — not yet deployed
                </span>
                <div className="flex-1 h-px bg-[#2a2418]" />
              </div>
              <div className="flex gap-4 flex-wrap justify-center">
                {plannedRoles.map(p => (
                  <PlannedCard key={p.title} role={p} />
                ))}
              </div>
            </div>
          )}

          {/* Standing orders */}
          <div className="mt-12 pb-6 text-center">
            <p className="text-[9px] font-mono text-[#5a5030] uppercase tracking-widest leading-loose">
              Joseph has full override authority
              <span className="mx-3 text-[#3a3020]">·</span>
              No external actions without approval
              <span className="mx-3 text-[#3a3020]">·</span>
              All activity logged
            </p>
          </div>

        </div>
      </div>

    </div>
  );
}
