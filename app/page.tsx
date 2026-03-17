'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useStore } from '@/lib/store';
import type { Agent } from '@/lib/types';

const HQOffice   = dynamic(() => import('@/components/HQOffice'),   { ssr: false });
const RightPanel = dynamic(() => import('@/components/RightPanel'), { ssr: false });
const AgentPanel = dynamic(() => import('@/components/AgentPanel'), { ssr: false });
const OrgChart   = dynamic(() => import('@/components/OrgChart'),   { ssr: false });

const AGENT_COLORS = [
  '#20b0b0', '#2060d0', '#20a090', '#d04060',
  '#608030', '#a09060', '#9040d0', '#d08020',
];

const LEFT_NAV_ITEMS = [
  { icon: '❮', label: 'Collapse' },
  { icon: '⊞', label: 'Overview' },
  { icon: '◎', label: 'Agents' },
  { icon: '≡', label: 'Tasks' },
] as const;

function LeftNav() {
  return (
    <div className="w-9 flex-shrink-0 bg-[#0b0a07] border-r border-[#252018] flex flex-col items-center py-2 gap-1 z-10">
      {LEFT_NAV_ITEMS.map(({ icon, label }) => (
        <button
          key={label}
          title={label}
          className="w-7 h-7 flex items-center justify-center text-[#5a5030] hover:text-[#9a8850] hover:bg-[#161410] rounded text-sm transition-colors"
        >
          {icon}
        </button>
      ))}
    </div>
  );
}

function TopBar({
  agents,
  hqName,
  selectedId,
  onAgentClick,
  teamOpen,
  onTeamClick,
}: {
  agents: Agent[];
  hqName: string;
  selectedId: string | null;
  onAgentClick: (id: string) => void;
  teamOpen: boolean;
  onTeamClick: () => void;
}) {
  return (
    <div className="flex-shrink-0 bg-[#0b0a07] border-b border-[#252018]">
      {/* Agent tabs + Team button */}
      <div className="flex items-end px-2 pt-1.5 gap-px overflow-x-auto">
        {agents.map((agent, i) => (
          <button
            key={agent.id}
            onClick={() => onAgentClick(agent.id)}
            title={`${agent.role} — click to open workspace`}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono transition-all flex-shrink-0 border-t border-x rounded-t ${
              selectedId === agent.id
                ? 'bg-[#161410] text-white border-[#3a3020]'
                : 'text-[#7a6a40] hover:text-[#b0a060] border-transparent hover:border-[#2a2418] hover:bg-[#0f0e0b]'
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: AGENT_COLORS[i % AGENT_COLORS.length] }}
            />
            <span className="uppercase tracking-wide">{agent.name}</span>
            <span
              className="text-xs transition-colors"
              style={{ color: selectedId === agent.id ? AGENT_COLORS[i % AGENT_COLORS.length] : '#3a3020' }}
            >
              ◎
            </span>
          </button>
        ))}

        {/* Separator */}
        <div className="w-px self-stretch bg-[#1e1a10] mx-1" />

        {/* Team / Org Chart button */}
        <button
          onClick={onTeamClick}
          title="Chain of Command — org chart"
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono transition-all flex-shrink-0 border-t border-x rounded-t ${
            teamOpen
              ? 'bg-[#161410] text-[#c09830] border-[#3a3020]'
              : 'text-[#7a6a40] hover:text-[#c09830] border-transparent hover:border-[#2a2418] hover:bg-[#0f0e0b]'
          }`}
        >
          <span className="text-xs">👥</span>
          <span className="uppercase tracking-wide">Team</span>
        </button>
      </div>
      {/* HQ title */}
      <div className="flex items-center px-3 py-1">
        <span className="text-[#c09830] mr-2 text-sm">🏴</span>
        <span className="text-white font-mono tracking-[0.2em] uppercase text-sm font-bold">
          {hqName}
        </span>
        <div className="flex-1 h-px bg-[#252018] mx-3" />
      </div>
    </div>
  );
}

function BottomBar({ agents }: { agents: Agent[] }) {
  let working = 0;
  for (const a of agents) if (a.status === 'active') working++;
  const idle = agents.length - working;

  return (
    <div className="flex-shrink-0 h-8 bg-[#0b0a07] border-t border-[#252018] flex items-center px-3 gap-3 text-[11px] font-mono">
      <div className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
        <span className="text-[#50a050] uppercase tracking-widest">Connected</span>
      </div>
      <span className="text-[#252018]">·</span>
      <span className="text-[#5a5030]">{working} working</span>
      <span className="text-[#252018]">·</span>
      <span className="text-[#5a5030]">{idle} idle</span>
      <span className="text-[#252018]">·</span>
      <span className="text-[#3a3020]">quiet</span>
      <div className="flex-1" />
      <span className="text-[#2a2418]">drag · scroll · space+drag · dbl-click</span>
      <button className="flex items-center gap-1.5 px-2.5 py-0.5 bg-[#161410] border border-[#3a3020] rounded text-[#7a6a40] hover:text-[#c0b070] hover:border-[#5a5030] transition-colors text-[11px]">
        <span>💬</span>
        <span className="uppercase tracking-widest">Chat</span>
      </button>
    </div>
  );
}

export default function MissionControl() {
  const { setAgents, setTasks, setSessions, setPlannedRoles, agents } = useStore();
  const prevSigRef = useRef('');
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [orgChartOpen, setOrgChartOpen]       = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res  = await fetch('/api/data');
        const data = await res.json();
        const sig  = JSON.stringify({ agents: data.agents, tasks: data.tasks });
        if (sig !== prevSigRef.current) {
          prevSigRef.current = sig;
          setAgents(data.agents || []);
          setTasks(data.tasks  || []);
        }
        setSessions(data.sessions || []);
        setPlannedRoles(data.plannedRoles || []);
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, [setAgents, setTasks, setSessions]);

  const hqName = 'Joseph Headquarters';

  const handleAgentClick = (id: string) =>
    setSelectedAgentId(prev => (prev === id ? null : id));

  const selectedAgent = agents.find(a => a.id === selectedAgentId) ?? null;

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#0b0a07] text-white">
      <LeftNav />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          agents={agents}
          hqName={hqName}
          selectedId={selectedAgentId}
          onAgentClick={handleAgentClick}
          teamOpen={orgChartOpen}
          onTeamClick={() => setOrgChartOpen(o => !o)}
        />
        <div className="flex-1 relative overflow-hidden">
          <HQOffice />
          {selectedAgent && (
            <AgentPanel
              agent={selectedAgent}
              onClose={() => setSelectedAgentId(null)}
            />
          )}
          {orgChartOpen && (
            <OrgChart onClose={() => setOrgChartOpen(false)} />
          )}
        </div>
        <BottomBar agents={agents} />
      </div>
      <RightPanel />
    </div>
  );
}
