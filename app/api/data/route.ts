// API route to serve agent/task/session data
import { NextResponse } from 'next/server';
import { loadAgents, loadTasks, loadSessions } from '@/lib/data-loader';
import { getPlannedRoles } from '@/lib/agent-registry';

export async function GET() {
  try {
    const agents       = loadAgents();
    const tasks        = loadTasks();
    const sessions     = loadSessions();
    const plannedRoles = getPlannedRoles();

    return NextResponse.json({
      agents,
      tasks,
      sessions,
      plannedRoles,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error loading data:', error);
    return NextResponse.json(
      { error: 'Failed to load data' },
      { status: 500 }
    );
  }
}
