import { create } from 'zustand';
import { QueuedMessage } from '../types';

interface OfflineQueueState {
  queue: QueuedMessage[];
  addToQueue: (message: Omit<QueuedMessage, 'id' | 'timestamp'>) => void;
  removeFromQueue: (id: string) => void;
  clearQueue: () => void;
  getQueue: () => QueuedMessage[];
}

const STORAGE_KEY = 'offline_message_queue';
const loadQueue = (): QueuedMessage[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

const saveQueue = (queue: QueuedMessage[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  } catch (error) {
    console.error('Failed to save queue:', error);
  }
};

export const useOfflineQueueStore = create<OfflineQueueState>((set, get) => ({
  queue: loadQueue(),

  addToQueue: (message) => {
    const queuedMessage: QueuedMessage = {
      ...message,
      id: `offline-${Date.now()}-${Math.random()}`,
      timestamp: Date.now(),
    };

    set((state) => {
      const newQueue = [...state.queue, queuedMessage];
      saveQueue(newQueue);
      return { queue: newQueue };
    });
  },

  removeFromQueue: (id) => {
    set((state) => {
      const newQueue = state.queue.filter((m) => m.id !== id);
      saveQueue(newQueue);
      return { queue: newQueue };
    });
  },

  clearQueue: () => {
    set({ queue: [] });
    localStorage.removeItem(STORAGE_KEY);
  },

  getQueue: () => get().queue,
}));

