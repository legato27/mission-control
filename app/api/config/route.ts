// app/api/config/route.ts
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

// Mapping from agent id to workspace root
const WORKSPACE_ROOTS: Record<string, string> = {
  kai: '/home/legato/.openclaw/workspace/',
  neo: '/home/legato/.openclaw/workspace-neo/',
  sage: '/home/legato/.openclaw/workspace-sage/',
};

const CONFIG_FILES = [
  'SOUL.md',
  'AGENTS.md',
  'HEARTBEAT.md',
  'TOOLS.md',
  'TEAM.md',
  'USER.md',
];

export async function GET(request: Request) {
  const url = new URL(request.url);
  const agentId = url.searchParams.get('agent');
  if (!agentId || !(agentId in WORKSPACE_ROOTS)) {
    return NextResponse.json({ error: 'Invalid or missing agent' }, { status: 400 });
  }
  const root = WORKSPACE_ROOTS[agentId];
  const result: Record<string, string> = {};
  for (const file of CONFIG_FILES) {
    const filePath = path.join(root, file);
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      result[file] = content;
    } catch (e) {
      // If file missing, return empty string
      result[file] = '';
    }
  }
  return NextResponse.json({ agent: agentId, files: result });
}

export async function POST(request: Request) {
  const { agent, files } = await request.json();
  if (!agent || !(agent in WORKSPACE_ROOTS)) {
    return NextResponse.json({ error: 'Invalid or missing agent' }, { status: 400 });
  }
  const root = WORKSPACE_ROOTS[agent];
  if (typeof files !== 'object') {
    return NextResponse.json({ error: 'Invalid files payload' }, { status: 400 });
  }
  for (const [file, content] of Object.entries(files as Record<string, string>)) {
    if (!CONFIG_FILES.includes(file)) continue; // ignore unknown files
    const filePath = path.join(root, file);
    try {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, content, 'utf-8');
    } catch (e) {
      console.error('Failed to write', filePath, e);
      return NextResponse.json({ error: `Failed to write ${file}` }, { status: 500 });
    }
  }
  return NextResponse.json({ success: true });
}
