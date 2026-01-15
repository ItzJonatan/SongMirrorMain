import React, { useState, useEffect, useRef } from 'react';
import { Button } from './components/Button';
import { Input } from './components/Input';
import { 
  createSession, 
  joinSession, 
  getStoredSessions, 
  loadSessionData, 
  broadcastMessage, 
  subscribeToSessionUpdates,
  getDeviceId
} from './services/sessionService';
import { enhanceMessage, suggestIceBreaker } from './services/geminiService';
import { Session, Message, ViewState, StoredSessionData } from './types';

// Icons
const Icons = {
  Plus: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>,
  Wifi: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" /></svg>,
  Send: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>,
  Sparkles: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 3.214L13 21l-2.286-6.857L5 12l5.714-3.214L13 3z" /></svg>,
  Back: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>,
  Lock: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
};

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>(ViewState.HOME);
  const [currentSession, setCurrentSession] = useState<Session | null>(null);
  const [sessionMessages, setSessionMessages] = useState<Message[]>([]);
  
  // Create Form State
  const [createName, setCreateName] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  
  // Join Form State
  const [joinId, setJoinId] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [joinError, setJoinError] = useState('');

  // Messaging State
  const [inputMessage, setInputMessage] = useState('');
  const [isEnhancing, setIsEnhancing] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load history on mount
  useEffect(() => {
    // Check if we have a session ID in localStorage that was active?
    // For simplicity, we start at HOME.
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [sessionMessages]);

  // Session Subscription
  useEffect(() => {
    if (view === ViewState.SESSION && currentSession) {
      // Initial load
      const initialData = loadSessionData(currentSession.id);
      if (initialData) {
        setSessionMessages(initialData.messages);
      }

      // Subscribe
      const unsubscribe = subscribeToSessionUpdates(currentSession.id, (data: StoredSessionData) => {
        setSessionMessages(data.messages);
      });

      return () => unsubscribe();
    }
  }, [view, currentSession]);

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!createName || !createPassword) return;
    
    const newSession = createSession(createName, createPassword);
    setCurrentSession(newSession);
    setSessionMessages([]);
    setView(ViewState.SESSION);
    
    // Reset form
    setCreateName('');
    setCreatePassword('');
  };

  const handleJoinSession = (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError('');
    
    const result = joinSession(joinId, joinPassword);
    if (result.success && result.session) {
      setCurrentSession(result.session);
      setView(ViewState.SESSION);
      setJoinId('');
      setJoinPassword('');
    } else {
      setJoinError(result.error || 'Failed to join');
    }
  };

  const handleSendMessage = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputMessage.trim() || !currentSession) return;
    
    // Only Admin (Host) can send in this requirement: "Admin can then share texts on it and everyone connected will be able to see it"
    // However, usually these apps allow chat. The prompt says "Admin can then share texts". I will treat it as a Broadcast channel.
    // I will disable input for non-admins to strictly follow prompt "Admin can then share texts... everyone connected will be able to see it".
    
    broadcastMessage(currentSession.id, inputMessage);
    setInputMessage('');
  };

  const handleAiEnhance = async () => {
    if (!inputMessage.trim()) {
      // If empty, maybe suggest an icebreaker
      setIsEnhancing(true);
      const suggestion = await suggestIceBreaker();
      setInputMessage(suggestion);
      setIsEnhancing(false);
      return;
    }

    setIsEnhancing(true);
    const enhanced = await enhanceMessage(inputMessage);
    setInputMessage(enhanced);
    setIsEnhancing(false);
  };

  const renderHome = () => {
    const recentSessions = getStoredSessions();

    return (
      <div className="flex flex-col h-full max-w-md mx-auto p-6 animate-fade-in">
        <header className="mb-10 mt-8 text-center">
          <div className="w-16 h-16 bg-brand-600 rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-lg shadow-brand-500/30">
            <Icons.Wifi />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">LocalCast</h1>
          <p className="text-slate-400 mt-2">Secure local text broadcasting</p>
        </header>

        <div className="space-y-4">
          <Button onClick={() => setView(ViewState.CREATE)} className="w-full py-4 text-lg" icon={<Icons.Plus />}>
            Create New Session
          </Button>
          
          <Button onClick={() => setView(ViewState.JOIN)} variant="secondary" className="w-full py-4 text-lg" icon={<Icons.Lock />}>
            Join Existing Session
          </Button>
        </div>

        {recentSessions.length > 0 && (
          <div className="mt-12">
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Recent Sessions</h2>
            <div className="space-y-3">
              {recentSessions.map(session => (
                <div 
                  key={session.id}
                  onClick={() => {
                    setJoinId(session.id);
                    setView(ViewState.JOIN);
                  }}
                  className="bg-dark-800 p-4 rounded-xl border border-dark-800 hover:border-slate-600 cursor-pointer transition-all active:scale-98"
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-semibold text-white">{session.name}</span>
                    <span className="text-xs text-slate-500">{new Date(session.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="text-xs text-slate-500 font-mono">ID: {session.id}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderCreate = () => (
    <div className="flex flex-col h-full max-w-md mx-auto p-6 animate-slide-up">
      <Button variant="ghost" onClick={() => setView(ViewState.HOME)} className="self-start mb-6 -ml-4" icon={<Icons.Back />}>
        Back
      </Button>
      <h2 className="text-2xl font-bold mb-6">Create Session</h2>
      <form onSubmit={handleCreateSession} className="space-y-6">
        <Input 
          label="Session Name" 
          placeholder="e.g. Daily Standup" 
          value={createName}
          onChange={(e) => setCreateName(e.target.value)}
          required
        />
        <Input 
          label="Password" 
          type="password"
          placeholder="Set a secure password" 
          value={createPassword}
          onChange={(e) => setCreatePassword(e.target.value)}
          required
        />
        <Button type="submit" className="w-full mt-4">Start Broadcast</Button>
      </form>
      <p className="mt-6 text-xs text-slate-500 text-center px-4">
        Users on the same device/browser can join using the Session ID and Password. 
        (For demo purposes, open a new tab to simulate another user).
      </p>
    </div>
  );

  const renderJoin = () => (
    <div className="flex flex-col h-full max-w-md mx-auto p-6 animate-slide-up">
      <Button variant="ghost" onClick={() => setView(ViewState.HOME)} className="self-start mb-6 -ml-4" icon={<Icons.Back />}>
        Back
      </Button>
      <h2 className="text-2xl font-bold mb-6">Join Session</h2>
      <form onSubmit={handleJoinSession} className="space-y-6">
        <Input 
          label="Session ID" 
          placeholder="Enter Session ID" 
          value={joinId}
          onChange={(e) => setJoinId(e.target.value)}
          required
        />
        <Input 
          label="Password" 
          type="password"
          placeholder="Session Password" 
          value={joinPassword}
          onChange={(e) => setJoinPassword(e.target.value)}
          required
        />
        {joinError && (
          <div className="p-3 bg-red-900/20 border border-red-800 rounded-lg text-red-400 text-sm">
            {joinError}
          </div>
        )}
        <Button type="submit" className="w-full mt-4">Connect</Button>
      </form>
    </div>
  );

  const renderSession = () => {
    if (!currentSession) return null;
    const deviceId = getDeviceId();
    const isAdmin = currentSession.hostId === deviceId;

    return (
      <div className="flex flex-col h-full bg-dark-900">
        {/* Header */}
        <header className="flex items-center justify-between p-4 bg-dark-950 border-b border-slate-800 shadow-md z-10">
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={() => setView(ViewState.HOME)} className="!p-2">
              <Icons.Back />
            </Button>
            <div>
              <h2 className="font-bold text-lg leading-tight">{currentSession.name}</h2>
              <div className="text-xs text-slate-400 font-mono flex items-center gap-2">
                ID: {currentSession.id}
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              </div>
            </div>
          </div>
          {isAdmin && (
             <span className="px-2 py-1 bg-brand-900/50 border border-brand-800 text-brand-300 text-xs rounded-full font-bold">HOST</span>
          )}
        </header>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {sessionMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-600 opacity-50">
              <Icons.Wifi />
              <p className="mt-4 text-sm">Waiting for broadcasts...</p>
            </div>
          ) : (
            sessionMessages.map((msg) => (
              <div key={msg.id} className="animate-slide-up">
                <div className={`p-4 rounded-2xl max-w-3xl mx-auto shadow-md ${msg.isAiGenerated ? 'bg-gradient-to-br from-indigo-900/40 to-dark-800 border border-indigo-500/30' : 'bg-dark-800 border border-slate-800'}`}>
                  <p className="text-slate-200 whitespace-pre-wrap leading-relaxed text-lg">{msg.content}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-xs text-slate-500">{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    {msg.isAiGenerated && (
                      <span className="flex items-center gap-1 text-[10px] text-indigo-400 font-semibold uppercase tracking-wider">
                        <Icons.Sparkles /> AI Enhanced
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area (Sticky) */}
        {isAdmin ? (
          <div className="p-4 bg-dark-950 border-t border-slate-800 pb-8 lg:pb-4">
             <form onSubmit={handleSendMessage} className="max-w-3xl mx-auto relative">
               <div className="relative flex gap-2">
                <textarea
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Type an announcement..."
                  className="w-full bg-dark-800 border border-slate-700 text-white rounded-2xl pl-4 pr-12 py-4 focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none h-16 shadow-inner scrollbar-hide"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                />
                <div className="absolute right-2 bottom-2 flex gap-2">
                  <button
                    type="button"
                    onClick={handleAiEnhance}
                    disabled={isEnhancing}
                    className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-colors disabled:opacity-50"
                    title="AI Enhance"
                  >
                    {isEnhancing ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Icons.Sparkles />}
                  </button>
                  <button
                    type="submit"
                    disabled={!inputMessage.trim()}
                    className="p-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl transition-colors disabled:opacity-50"
                  >
                    <Icons.Send />
                  </button>
                </div>
               </div>
               <p className="text-xs text-slate-500 mt-2 text-center">
                 Broadcasting as Host • Changes saved locally
               </p>
             </form>
          </div>
        ) : (
          <div className="p-4 bg-dark-950 border-t border-slate-800 text-center pb-8 lg:pb-4">
            <p className="text-sm text-slate-400">Read-only mode. Only the host can broadcast.</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="h-full bg-dark-950 text-slate-200 font-sans">
      {view === ViewState.HOME && renderHome()}
      {view === ViewState.CREATE && renderCreate()}
      {view === ViewState.JOIN && renderJoin()}
      {view === ViewState.SESSION && renderSession()}
    </div>
  );
};

export default App;