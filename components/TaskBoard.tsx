'use client';

import { useStore } from '@/lib/store';

export function TaskBoard() {
  const tasks = useStore((state) => state.tasks);

  return (
    <div className="bg-[#211d19]/80 backdrop-blur-sm border border-[#3a3530] rounded-lg p-4">
      <h2 className="text-lg font-semibold text-[#f59e0b] mb-3 flex items-center gap-2">
        <span className="text-2xl">📋</span>
        Active Tasks
      </h2>

      <div className="space-y-2">
        {tasks.length === 0 ? (
          <div className="text-[#666] text-sm text-center py-4">
            No active tasks
          </div>
        ) : (
          tasks.map((task) => (
            <div
              key={task.id}
              className="p-2 bg-[#1a1714]/50 rounded text-sm border-l-2 border-[#f59e0b] hover:bg-[#211d19] transition-colors"
            >
              <div className="font-medium text-[#ddd]">{task.title}</div>
              <div className="text-xs text-[#888] mt-1">
                {task.assignee} · {task.status}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
