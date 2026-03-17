'use client';

import { useStore } from '@/lib/store';

export function AgentRoster() {
  const agents = useStore((state) => state.agents);

  return (
    <div className="bg-[#211d19]/80 backdrop-blur-sm border border-[#3a3530] rounded-lg p-4">
      <h2 className="text-lg font-semibold text-[#f59e0b] mb-3 flex items-center gap-2">
        <span className="text-2xl">👥</span>
        Agent Roster
      </h2>

      <div className="space-y-2">
        {agents.length === 0 ? (
          <div className="text-[#666] text-sm text-center py-4">
            Loading agents...
          </div>
        ) : (
          agents.map((agent) => (
            <div
              key={agent.id}
              className="flex items-center gap-3 p-2 bg-[#1a1714]/50 rounded border border-[#2a2520] hover:border-[#f59e0b]/30 transition-colors"
            >
              <span className="text-xl">{agent.emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-white">
                  {agent.name}
                </div>
                <div className="text-xs text-[#888] truncate">
                  {agent.role}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <div
                  className={`w-2 h-2 rounded-full ${
                    agent.status === 'active'
                      ? 'bg-emerald-400 shadow-[0_0_6px_rgba(16,185,129,0.5)]'
                      : 'bg-amber-400 shadow-[0_0_6px_rgba(245,158,11,0.3)]'
                  }`}
                />
                <span className={`text-xs ${
                  agent.status === 'active' ? 'text-emerald-400' : 'text-amber-400'
                }`}>
                  {agent.status === 'active' ? 'Working' : 'Idle'}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
