// Core data types for Mission Control

export interface Agent {
  id: string;
  name: string;
  emoji: string;
  role: string;
  status: 'active' | 'idle' | 'offline';
  model?: string;
  duties?: string[];
  lastActive?: string;
  tokenUsage?: number;
  sessionCount?: number;
  position?: [number, number, number];
}

export interface PlannedRole {
  emoji: string;
  title: string;
  desc: string;
}

export interface Task {
  id: string;
  title: string;
  assignee: string;
  status: 'in-progress' | 'planned' | 'completed' | 'blocked';
  createdAt: Date;
  updatedAt?: Date;
}

export interface Message {
  id: string;
  timestamp: Date;
  from: string;
  to?: string;
  type: 'message' | 'task' | 'system';
  content: string;
}

export interface Session {
  id: string;
  agent: string;
  channel: string;
  displayName?: string;
  messageCount: number;
  lastActivity: Date;
  key?: string;
}
