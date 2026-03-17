// Zustand state management
import { create } from 'zustand';
import type { Agent, Task, Message, Session, PlannedRole } from './types';

interface MissionControlState {
  agents: Agent[];
  tasks: Task[];
  messages: Message[];
  sessions: Session[];
  plannedRoles: PlannedRole[];

  setAgents: (agents: Agent[]) => void;
  updateAgent: (id: string, updates: Partial<Agent>) => void;
  setTasks: (tasks: Task[]) => void;
  addMessage: (message: Message) => void;
  setSessions: (sessions: Session[]) => void;
  setPlannedRoles: (roles: PlannedRole[]) => void;
}

export const useStore = create<MissionControlState>((set) => ({
  agents: [],
  tasks: [],
  messages: [],
  sessions: [],
  plannedRoles: [],

  setAgents:      (agents)      => set({ agents }),
  setTasks:       (tasks)       => set({ tasks }),
  setSessions:    (sessions)    => set({ sessions }),
  setPlannedRoles:(plannedRoles)=> set({ plannedRoles }),

  updateAgent: (id, updates) => set((state) => ({
    agents: state.agents.map(a => a.id === id ? { ...a, ...updates } : a),
  })),

  addMessage: (message) => set((state) => ({
    messages: [message, ...state.messages].slice(0, 100),
  })),
}));
