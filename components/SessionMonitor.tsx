'use client';

import { useStore } from '@/lib/store';

export function SessionMonitor() {
  const sessions = useStore((state) => state.sessions);

  return (
    <div className="bg-[#211d19]/80 backdrop-blur-sm border border-[#3a3530] rounded-lg p-4">
      <h2 className="text-lg font-semibold text-[#f59e0b] mb-3 flex items-center gap-2">
        <span className="text-2xl">🔌</span>
        Active Sessions
      </h2>

      <div className="space-y-2">
        {sessions.length === 0 ? (
          <div className="text-[#666] text-sm text-center py-4">
            No active sessions
          </div>
        ) : (
          sessions.map((session) => (
            <div
              key={session.key}
              className="p-2 bg-[#1a1714]/50 rounded text-sm border border-[#2a2520]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[#ccc] font-mono text-xs truncate max-w-[200px]">
                  {session.displayName || session.key}
                </span>
                <span className="text-xs text-[#888]">
                  {session.channel}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
