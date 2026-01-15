import { Session, Message, StoredSessionData } from '../types';

const STORAGE_KEY_PREFIX = 'localcast_session_';
const DEVICE_ID_KEY = 'localcast_device_id';

// Helper to get or create a unique device ID
export const getDeviceId = (): string => {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = Math.random().toString(36).substring(2, 15);
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
};

// Simulate "Network" using BroadcastChannel for multi-tab sync
const channel = new BroadcastChannel('localcast_sync');

export const createSession = (name: string, password: string): Session => {
  const deviceId = getDeviceId();
  const session: Session = {
    id: Math.random().toString(36).substring(2, 9),
    name,
    password, // In a real app, hash this.
    createdAt: Date.now(),
    hostId: deviceId,
  };

  saveSessionData(session.id, {
    session,
    messages: [],
    lastUpdated: Date.now()
  });

  return session;
};

export const joinSession = (sessionId: string, passwordAttempt: string): { success: boolean; session?: Session; error?: string } => {
  const data = loadSessionData(sessionId);
  
  if (!data) {
    return { success: false, error: 'Session not found locally. (For this demo, open Create Session in another tab)' };
  }

  if (data.session.password !== passwordAttempt) {
    return { success: false, error: 'Incorrect password' };
  }

  return { success: true, session: data.session };
};

export const getStoredSessions = (): Session[] => {
  const sessions: Session[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(STORAGE_KEY_PREFIX)) {
      try {
        const data = JSON.parse(localStorage.getItem(key) || '') as StoredSessionData;
        sessions.push(data.session);
      } catch (e) {
        console.error("Failed to parse session", e);
      }
    }
  }
  return sessions.sort((a, b) => b.createdAt - a.createdAt);
};

export const saveSessionData = (sessionId: string, data: StoredSessionData) => {
  localStorage.setItem(`${STORAGE_KEY_PREFIX}${sessionId}`, JSON.stringify(data));
  channel.postMessage({ type: 'UPDATE', sessionId });
};

export const loadSessionData = (sessionId: string): StoredSessionData | null => {
  const json = localStorage.getItem(`${STORAGE_KEY_PREFIX}${sessionId}`);
  if (!json) return null;
  return JSON.parse(json);
};

export const broadcastMessage = (sessionId: string, content: string, isAiGenerated: boolean = false) => {
  const data = loadSessionData(sessionId);
  if (!data) return;

  const newMessage: Message = {
    id: Math.random().toString(36).substring(2, 9),
    content,
    timestamp: Date.now(),
    author: 'admin',
    isAiGenerated
  };

  data.messages.push(newMessage);
  data.lastUpdated = Date.now();
  saveSessionData(sessionId, data);
};

export const subscribeToSessionUpdates = (sessionId: string, callback: (data: StoredSessionData) => void) => {
  const handler = (event: MessageEvent) => {
    if (event.data.type === 'UPDATE' && event.data.sessionId === sessionId) {
      const freshData = loadSessionData(sessionId);
      if (freshData) callback(freshData);
    }
  };

  // Also listen to storage events (cross-tab standard)
  const storageHandler = (e: StorageEvent) => {
    if (e.key === `${STORAGE_KEY_PREFIX}${sessionId}`) {
       const freshData = loadSessionData(sessionId);
       if (freshData) callback(freshData);
    }
  }

  channel.addEventListener('message', handler);
  window.addEventListener('storage', storageHandler);

  return () => {
    channel.removeEventListener('message', handler);
    window.removeEventListener('storage', storageHandler);
  };
};