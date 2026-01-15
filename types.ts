export interface Message {
  id: string;
  content: string;
  timestamp: number;
  author: 'admin' | 'system';
  isAiGenerated?: boolean;
}

export interface Session {
  id: string;
  name: string;
  password?: string; // Optional for storage on viewer devices (security practice: don't store plain text if possible, but for this demo we might keep it simple or not store it at all)
  createdAt: number;
  hostId: string; // To identify admin device
}

export interface StoredSessionData {
  session: Session;
  messages: Message[];
  lastUpdated: number;
}

export enum ViewState {
  HOME = 'HOME',
  CREATE = 'CREATE',
  JOIN = 'JOIN',
  SESSION = 'SESSION'
}

export interface UserDevice {
  deviceId: string;
}