'use client';

import { useStore } from '@/lib/store';
import { formatDistanceToNow } from 'date-fns';

export function ActivityFeed() {
  const messages = useStore((state) => state.messages);

  return (
    <div className="bg-[#211d19]/80 backdrop-blur-sm border border-[#3a3530] rounded-lg p-4">
      <h2 className="text-lg font-semibold text-[#f59e0b] mb-3 flex items-center gap-2">
        <span className="text-2xl">📡</span>
        Activity Feed
      </h2>

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="text-[#666] text-sm text-center py-4">
            No recent activity
          </div>
        ) : (
          messages.slice(0, 20).map((msg) => (
            <div
              key={msg.id}
              className="p-2 bg-[#1a1714]/50 rounded text-sm border-l-2 border-[#3a3530] hover:border-[#f59e0b]/50 transition-colors"
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[#f59e0b] font-medium text-xs">
                  {msg.from}
                </span>
                {msg.to && (
                  <>
                    <span className="text-[#555]">→</span>
                    <span className="text-[#8b5cf6] font-medium text-xs">
                      {msg.to}
                    </span>
                  </>
                )}
                <span className="text-[#555] text-xs ml-auto">
                  {formatDistanceToNow(msg.timestamp, { addSuffix: true })}
                </span>
              </div>
              <div className="text-[#999] text-xs line-clamp-2">
                {msg.content}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
