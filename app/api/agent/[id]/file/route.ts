import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { findAgentById } from '@/lib/agent-registry';

const OPENCLAW_ROOT = path.join(process.env.HOME || '/home/legato', '.openclaw');

// Resolve a `path` query param to an absolute filesystem path.
// Returns null if the agent is unknown or the path escapes the allowed base.
function resolvePath(agentId: string, filePath: string): string | null {
  const agent = findAgentById(agentId);
  if (!agent) return null;

  // Paths starting with "_agent_/" resolve under ~/.openclaw/agents/{agentDir}/
  const AGENT_PREFIX = '_agent_/';
  let base: string;
  let rel: string;

  if (filePath.startsWith(AGENT_PREFIX)) {
    base = path.join(OPENCLAW_ROOT, 'agents', agent.agentDir);
    rel  = filePath.slice(AGENT_PREFIX.length);
  } else {
    base = agent.workspacePath;
    rel  = filePath;
  }

  // Guard against path traversal
  const resolved = path.resolve(base, rel);
  if (!resolved.startsWith(base + path.sep) && resolved !== base) return null;

  return resolved;
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id }   = await params;
  const filePath = new URL(req.url).searchParams.get('path') ?? '';
  const resolved = resolvePath(id, filePath);

  if (!resolved) {
    return NextResponse.json({ error: 'Invalid path' }, { status: 400 });
  }

  try {
    const content = fs.existsSync(resolved) ? fs.readFileSync(resolved, 'utf-8') : '';
    return NextResponse.json({ content });
  } catch {
    return NextResponse.json({ error: 'Read failed' }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id }   = await params;
  const filePath = new URL(req.url).searchParams.get('path') ?? '';
  const resolved = resolvePath(id, filePath);

  if (!resolved) {
    return NextResponse.json({ error: 'Invalid path' }, { status: 400 });
  }

  try {
    const { content } = await req.json() as { content: string };
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    fs.writeFileSync(resolved, content, 'utf-8');
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Write failed' }, { status: 500 });
  }
}
