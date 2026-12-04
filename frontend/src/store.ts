import { create } from 'zustand';

export interface User {
  id: string;
  email?: string;
  display_name?: string;
  avatar_url?: string;
  provider: string;
}

export interface Task {
  id: string;
  listId: string;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  dueDate?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface List {
  id: string;
  title: string;
  userId: string;
  _count?: { tasks: number };
}

export interface Notification {
  id: string;
  notification_type: 'overdue' | 'due_soon';
  tasks: Array<{ id: string; title: string; due_date: string; list_name: string }>;
  timestamp: string;
  read?: boolean;
}

interface AppStore {
  user: User | null;
  token: string | null;
  lists: List[];
  selectedListId: string | null;
  tasks: Task[];
  notifications: Notification[];
  loading: boolean;
  wsConnected: boolean;

  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  setLists: (lists: List[]) => void;
  setSelectedListId: (id: string | null) => void;
  setTasks: (tasks: Task[]) => void;
  addNotification: (notif: Notification) => void;
  markNotificationRead: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setWsConnected: (connected: boolean) => void;
}

export const useAppStore = create<AppStore>((set) => ({
  user: null,
  token: localStorage.getItem('token'),
  lists: [],
  selectedListId: null,
  tasks: [],
  notifications: [],
  loading: false,
  wsConnected: false,

  setUser: (user) => set({ user }),
  setToken: (token) => {
    if (token) localStorage.setItem('token', token);
    else localStorage.removeItem('token');
    set({ token });
  },
  setLists: (lists) => set({ lists }),
  setSelectedListId: (selectedListId) => set({ selectedListId }),
  setTasks: (tasks) => set({ tasks }),
  addNotification: (notif) =>
    set((state) => ({ notifications: [notif, ...state.notifications] })),
  markNotificationRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    })),
  setLoading: (loading) => set({ loading }),
  setWsConnected: (wsConnected) => set({ wsConnected }),
}));
