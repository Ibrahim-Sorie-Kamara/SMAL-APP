
import React, { useState, useEffect, useRef } from 'react';
import { View, User, RoleDefinition, Notification } from '../types';
import { getNotifications, markNotificationRead } from '../services/mockFirebase';
import { 
  LayoutDashboard, 
  CalendarDays, 
  CheckSquare, 
  Users, 
  Settings, 
  LogOut,
  Menu,
  Bell,
  X,
  Shield,
  BookOpen,
  Wifi,
  WifiOff,
  Siren,
  ListTodo,
  Cloud,
  FileAudio,
  Mic,
  MicOff
} from 'lucide-react';

interface LayoutProps {
  currentView: View;
  user: User;
  userRoleDefinition?: RoleDefinition;
  isCrisisMode: boolean;
  isOffline: boolean;
  onNavigate: (view: View) => void;
  onLogout: () => void;
  onToggleOffline: () => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ 
  currentView, user, userRoleDefinition, isCrisisMode, isOffline, 
  onNavigate, onLogout, onToggleOffline, children 
}) => {
  const [isSidebarOpen, setSidebarOpen] = useState(window.innerWidth > 1024);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);
  
  // Notification State
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Voice Command State
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 1024;
      setIsMobile(mobile);
      if (!mobile) setSidebarOpen(true);
      if (mobile) setSidebarOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    // Poll for notifications
    const fetchNotes = async () => {
      const notes = await getNotifications(user.id);
      setNotifications(notes);
      setUnreadCount(notes.filter(n => !n.isRead).length);
    };
    fetchNotes();
    const interval = setInterval(fetchNotes, 5000); 
    return () => clearInterval(interval);
  }, [user.id]);

  // Voice Command Logic
  const toggleVoiceCommand = () => {
    if (isListening) {
      if (recognitionRef.current) recognitionRef.current.stop();
      setIsListening(false);
    } else {
      startListening();
    }
  };

  const startListening = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert("Voice navigation is not supported in this browser.");
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false; // Stop after one command
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript.toLowerCase();
      console.log("Voice command:", transcript);
      processVoiceCommand(transcript);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const processVoiceCommand = (command: string) => {
    if (command.includes('dashboard') || command.includes('home')) {
      handleNavClick('DASHBOARD');
    } else if (command.includes('meeting') || command.includes('calendar')) {
      handleNavClick('MEETINGS');
    } else if (command.includes('action') || command.includes('item')) {
      handleNavClick('ACTION_ITEMS');
    } else if (command.includes('to do') || command.includes('task') || command.includes('planner')) {
      handleNavClick('TODO');
    } else if (command.includes('document') || command.includes('cloud') || command.includes('file')) {
      handleNavClick('DOCUMENT_CLOUD');
    } else if (command.includes('transcri') || command.includes('audio') || command.includes('record')) {
      handleNavClick('AI_TRANSCRIBER');
    } else if (command.includes('attend') || command.includes('people') || command.includes('user')) {
      handleNavClick('ATTENDANCE');
    } else if (command.includes('knowledge') || command.includes('search') || command.includes('base')) {
      handleNavClick('KNOWLEDGE_BASE');
    } else if (command.includes('admin') || command.includes('console')) {
      handleNavClick('ADMIN');
    } else if (command.includes('setting') || command.includes('profile')) {
      handleNavClick('SETTINGS');
    } else if (command.includes('notification') || command.includes('alert')) {
      onNavigate('NOTIFICATIONS');
    } else if (command.includes('crisis') || command.includes('emergency')) {
      // Only navigate if allowed, handled by Layout/App logic usually, but here we trigger the view
      onNavigate('CRISIS_CENTER'); 
    } else if (command.includes('log out') || command.includes('sign out')) {
      onLogout();
    }
  };

  const handleNavClick = (view: View) => {
    onNavigate(view);
    if (isMobile) {
      setSidebarOpen(false);
    }
  };

  const hasPermission = (perm: string) => {
    return userRoleDefinition?.permissions.includes(perm as any) || false;
  };

  const handleNotificationClick = async (note: Notification) => {
    if (!note.isRead) {
      await markNotificationRead(note.id);
      setNotifications(notifications.map(n => n.id === note.id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    }
    // Navigate to full view
    onNavigate('NOTIFICATIONS');
    setShowNotifications(false);
  };

  const NavItem = ({ view, icon: Icon, label, alert }: { view: View; icon: any; label: string; alert?: boolean }) => (
    <button
      onClick={() => handleNavClick(view)}
      className={`w-full flex items-center space-x-3 px-4 py-3.5 rounded-2xl transition-all duration-300 group relative ${
        currentView === view 
          ? 'bg-blue-600 text-white shadow-[0_0_25px_rgba(37,99,235,0.6)]' 
          : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-white/40 dark:hover:bg-white/5'
      } ${alert ? 'animate-pulse text-red-100 bg-red-900/60' : ''}`}
    >
      {/* Icon with glow on hover/active */}
      <Icon 
        size={22} 
        className={`flex-shrink-0 transition-transform duration-300 ${
          currentView === view ? 'scale-110 drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]' : 'group-hover:scale-110 group-hover:text-blue-500 dark:group-hover:text-blue-400'
        }`} 
      />
      
      <span className={`font-medium text-sm whitespace-nowrap transition-colors ${!isSidebarOpen && !isMobile && 'hidden'}`}>
        {label}
      </span>
      
      {/* Glowing Dot Indicator for Active State */}
      {currentView === view && (
        <div className="ml-auto w-2 h-2 rounded-full bg-cyan-300 shadow-[0_0_12px_rgba(103,232,249,0.9)] animate-pulse"></div>
      )}
    </button>
  );

  return (
    <div className="flex h-screen supports-[height:100dvh]:h-[100dvh] overflow-hidden relative">
      {/* Mobile Backdrop for Drawer */}
      {isMobile && isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 z-40 backdrop-blur-md animate-in fade-in duration-300"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar - Enhanced Glassmorphism */}
      <aside 
        className={`
          fixed md:relative z-[60] h-full flex flex-col transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]
          ${isCrisisMode ? 'bg-red-950/95' : 'bg-slate-50/90 dark:bg-slate-900/90 backdrop-blur-2xl border-r border-white/30 dark:border-white/5 shadow-[5px_0_40px_rgba(0,0,0,0.1)]'}
          ${isSidebarOpen ? 'translate-x-0 w-72' : '-translate-x-full md:translate-x-0 md:w-24'}
          ${isMobile ? 'inset-y-0 left-0 rounded-r-3xl' : ''}
        `}
      >
        <div className="p-6 flex items-center justify-between h-24 flex-shrink-0">
          <div className={`flex items-center space-x-3 ${!isSidebarOpen && !isMobile && 'justify-center w-full'}`}>
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold flex-shrink-0 shadow-[0_0_25px_rgba(37,99,235,0.5)] overflow-hidden ${isCrisisMode ? 'bg-red-600' : 'bg-white'}`}>
              {isCrisisMode ? <Siren size={26} className="text-white animate-pulse" /> : <img src="https://files.catbox.moe/a27w5a.jpeg" alt="Logo" className="w-full h-full object-cover" />}
            </div>
            {(isSidebarOpen || isMobile) && <span className="text-xl font-bold tracking-tight text-slate-800 dark:text-white glow-text">SMAL</span>}
          </div>
          {isMobile && (
            <button onClick={() => setSidebarOpen(false)} className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full text-slate-500 dark:text-slate-300 transition-colors">
              <X size={20} />
            </button>
          )}
        </div>

        <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto no-scrollbar">
          {isCrisisMode && (
             <NavItem view="CRISIS_CENTER" icon={Siren} label="CRISIS CENTER" alert />
          )}
          <NavItem view="DASHBOARD" icon={LayoutDashboard} label="Dashboard" />
          <NavItem view="MEETINGS" icon={CalendarDays} label="Meetings" />
          <NavItem view="ACTION_ITEMS" icon={CheckSquare} label="Action Items" />
          <NavItem view="TODO" icon={ListTodo} label="To-Do List" />
          <NavItem view="DOCUMENT_CLOUD" icon={Cloud} label="Document Cloud" />
          <NavItem view="AI_TRANSCRIBER" icon={FileAudio} label="AI Transcriber" />
          <NavItem view="ATTENDANCE" icon={Users} label="Attendance" />
          <NavItem view="KNOWLEDGE_BASE" icon={BookOpen} label="Knowledge Base" />
          <NavItem view="NOTIFICATIONS" icon={Bell} label="Notifications" />
          
          {(hasPermission('MANAGE_USERS') || hasPermission('MANAGE_ROOMS') || hasPermission('MANAGE_ROLES')) && (
            <div className="pt-6">
              <div className={`px-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 ${!isSidebarOpen && !isMobile && 'hidden'}`}>
                Administration
              </div>
              <NavItem view="ADMIN" icon={Shield} label="Admin Console" />
            </div>
          )}

          <div className={`pt-6 mt-6 border-t border-slate-200 dark:border-white/10`}>
             <NavItem view="SETTINGS" icon={Settings} label="Settings" />
          </div>
        </nav>

        <div className="p-6 safe-bottom">
          <div className={`flex items-center p-3 rounded-2xl bg-white/80 dark:bg-black/40 backdrop-blur-md border border-white/60 dark:border-white/10 ${!isSidebarOpen && !isMobile ? 'justify-center' : 'space-x-3'} cursor-pointer hover:bg-white dark:hover:bg-black/60 transition-all shadow-sm group`} onClick={() => onNavigate('SETTINGS')}>
            <div className="relative group/avatar">
              <img src={user.avatar} alt="User" className={`w-10 h-10 rounded-full border-2 flex-shrink-0 object-cover shadow-lg transition-transform group-hover/avatar:scale-105 ${isCrisisMode ? 'border-red-500' : 'border-blue-500'}`} />
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-slate-900 shadow-md"></div>
            </div>
            {(isSidebarOpen || isMobile) && (
              <div className="overflow-hidden">
                <p className="text-sm font-bold truncate text-slate-800 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-300 transition-colors">{user.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{userRoleDefinition?.name || 'Staff'}</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden w-full relative z-0">
        
        {/* ENHANCED MOBILE BOTTOM NAVIGATION - LIQUID GLASS */}
        {isMobile && !isCrisisMode && (
          <div className="fixed bottom-0 left-0 right-0 z-50 pb-safe pointer-events-none">
             {/* Liquid Glass Container */}
             <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl border-t border-white/40 dark:border-white/10 px-4 py-2 flex justify-between items-end h-[80px] shadow-[0_-10px_40px_rgba(0,0,0,0.15)] pointer-events-auto rounded-t-3xl mx-2 mb-2">
                
                <button 
                  onClick={() => handleNavClick('DASHBOARD')} 
                  className={`flex-1 flex flex-col items-center justify-center pb-2 pt-1 transition-all duration-300 ${
                    currentView === 'DASHBOARD' ? 'text-blue-600 dark:text-blue-400 -translate-y-2' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                  }`}
                >
                   <div className={`p-2 rounded-2xl transition-all ${currentView === 'DASHBOARD' ? 'bg-blue-100 dark:bg-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.5)]' : ''}`}>
                      <LayoutDashboard size={24} strokeWidth={currentView === 'DASHBOARD' ? 2.5 : 2} />
                   </div>
                   <span className={`text-[10px] font-bold mt-1 ${currentView === 'DASHBOARD' ? 'opacity-100' : 'opacity-0'}`}>Home</span>
                </button>

                <button 
                  onClick={() => handleNavClick('MEETINGS')} 
                  className={`flex-1 flex flex-col items-center justify-center pb-2 pt-1 transition-all duration-300 ${
                    currentView === 'MEETINGS' ? 'text-blue-600 dark:text-blue-400 -translate-y-2' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                  }`}
                >
                   <div className={`p-2 rounded-2xl transition-all ${currentView === 'MEETINGS' ? 'bg-blue-100 dark:bg-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.5)]' : ''}`}>
                      <CalendarDays size={24} strokeWidth={currentView === 'MEETINGS' ? 2.5 : 2} />
                   </div>
                   <span className={`text-[10px] font-bold mt-1 ${currentView === 'MEETINGS' ? 'opacity-100' : 'opacity-0'}`}>Meet</span>
                </button>

                {/* Floating FAB with Liquid Glow */}
                <div className="relative -top-8 mx-2 group">
                   <button 
                     onClick={() => handleNavClick('ACTION_ITEMS')} 
                     className="bg-gradient-to-br from-blue-600 to-indigo-600 text-white w-16 h-16 rounded-[20px] shadow-[0_10px_25px_rgba(37,99,235,0.5)] flex items-center justify-center transform transition-all duration-300 active:scale-90 group-hover:shadow-[0_15px_35px_rgba(37,99,235,0.7)] group-hover:-translate-y-2 border-2 border-white/20"
                   >
                      <CheckSquare size={28} strokeWidth={2.5} />
                   </button>
                </div>

                <button 
                  onClick={() => handleNavClick('TODO')} 
                  className={`flex-1 flex flex-col items-center justify-center pb-2 pt-1 transition-all duration-300 ${
                    currentView === 'TODO' ? 'text-blue-600 dark:text-blue-400 -translate-y-2' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                  }`}
                >
                   <div className={`p-2 rounded-2xl transition-all ${currentView === 'TODO' ? 'bg-blue-100 dark:bg-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.5)]' : ''}`}>
                     <ListTodo size={24} strokeWidth={currentView === 'TODO' ? 2.5 : 2} />
                   </div>
                   <span className={`text-[10px] font-bold mt-1 ${currentView === 'TODO' ? 'opacity-100' : 'opacity-0'}`}>Tasks</span>
                </button>

                <button 
                  onClick={() => setSidebarOpen(true)} 
                  className="flex-1 flex flex-col items-center justify-center pb-2 pt-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 active:text-blue-500 transition-colors"
                >
                   <div className="p-2 rounded-2xl">
                      <Menu size={24} />
                   </div>
                   <span className="text-[10px] font-bold mt-1 opacity-0">Menu</span>
                </button>
             </div>
          </div>
        )}

        {/* Header - Transparent Glass */}
        <header className="glass-panel h-20 md:h-24 border-b border-white/40 dark:border-white/5 flex items-center justify-between px-6 shadow-sm z-30 relative flex-shrink-0 rounded-b-3xl mx-0 md:mx-6 mt-0 md:mt-4 transition-all duration-500 backdrop-blur-2xl">
          <div className="flex items-center">
            {!isMobile && (
              <button 
                onClick={() => setSidebarOpen(!isSidebarOpen)} 
                className="mr-4 p-2.5 hover:bg-slate-100 dark:hover:bg-white/10 rounded-2xl text-slate-600 dark:text-slate-200 focus:outline-none transition-colors"
              >
                <Menu size={22} />
              </button>
            )}
            <h1 className="text-xl md:text-3xl font-bold text-slate-800 dark:text-white truncate max-w-[200px] md:max-w-none tracking-tight glow-text drop-shadow-sm">
              {currentView === 'ADMIN' ? 'Admin Console' : 
               currentView === 'CRISIS_CENTER' ? 'Crisis Center' :
               currentView === 'KNOWLEDGE_BASE' ? 'Intelligence' :
               currentView === 'NOTIFICATIONS' ? 'Notifications' :
               currentView === 'TODO' ? 'Daily Tasks' :
               currentView === 'DOCUMENT_CLOUD' ? 'Document Cloud' :
               currentView === 'AI_TRANSCRIBER' ? 'AI Transcriber' :
               currentView.replace('_', ' ')}
            </h1>
          </div>
          
          <div className="flex items-center space-x-3">
             {/* Voice Command Button */}
             <button
                onClick={toggleVoiceCommand}
                className={`p-2.5 rounded-full border transition-all hover:scale-105 active:scale-95 flex items-center justify-center ${
                  isListening 
                    ? 'bg-red-500 text-white border-red-400 shadow-[0_0_15px_rgba(239,68,68,0.5)] animate-pulse' 
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-600'
                }`}
                title="Voice Navigation"
             >
                {isListening ? <Mic size={20} /> : <MicOff size={20} />}
             </button>

             <button 
               onClick={onToggleOffline}
               className={`flex items-center px-4 py-2 rounded-full text-xs font-bold border backdrop-blur-md shadow-sm transition-all hover:scale-105 active:scale-95 ${
                 isOffline 
                   ? 'bg-amber-100/80 text-amber-700 border-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.3)]' 
                   : 'bg-green-100/80 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800 shadow-[0_0_15px_rgba(34,197,94,0.3)]'
               }`}
             >
                {isOffline ? <WifiOff size={16} className="md:mr-2"/> : <Wifi size={16} className="md:mr-2"/>}
                <span className="hidden md:inline">{isOffline ? 'Offline' : 'Online'}</span>
             </button>

             <span className="hidden lg:inline-block text-[10px] font-bold tracking-widest bg-slate-100/60 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 px-4 py-2 rounded-xl border border-slate-200/50 dark:border-slate-700/50 backdrop-blur-sm">
               CONFIDENTIAL
             </span>
             
             {/* Notification Bell */}
             <div className="relative hidden md:block">
                <button 
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-3 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-blue-600 rounded-2xl relative transition-all active:scale-95"
                >
                  <Bell size={22} className={unreadCount > 0 ? 'animate-bounce-slight' : ''} />
                  {unreadCount > 0 && (
                    <span className="absolute top-2 right-2 w-3 h-3 bg-blue-500 rounded-full border-2 border-white dark:border-slate-900 animate-pulse shadow-[0_0_10px_rgba(59,130,246,0.8)]"></span>
                  )}
                </button>
                
                {/* Notification Dropdown */}
                {showNotifications && (
                  <div className="absolute right-0 mt-4 w-96 glass-panel rounded-3xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-4 duration-300 ring-1 ring-black/5 shadow-2xl">
                    <div className="bg-white/60 dark:bg-slate-900/60 backdrop-blur-xl px-6 py-4 border-b border-slate-200/50 dark:border-white/10 flex justify-between items-center">
                       <h3 className="font-bold text-slate-800 dark:text-white">Notifications</h3>
                       <button onClick={() => setShowNotifications(false)} className="p-1 hover:bg-black/5 dark:hover:bg-white/10 rounded-full"><X size={18} className="text-slate-500 dark:text-slate-300"/></button>
                    </div>
                    {/* ... (Notification list logic) ... */}
                    <div className="bg-slate-50/60 dark:bg-slate-800/60 p-3 text-center border-t border-slate-200/50 dark:border-white/10 backdrop-blur-xl">
                       <button 
                         onClick={() => { onNavigate('NOTIFICATIONS'); setShowNotifications(false); }}
                         className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-800 w-full py-2 hover:bg-blue-50/50 dark:hover:bg-white/5 rounded-xl transition-colors"
                       >
                         VIEW ALL ACTIVITY
                       </button>
                    </div>
                  </div>
                )}
             </div>

            <button 
              onClick={onLogout}
              className="text-sm text-slate-600 dark:text-slate-300 font-bold hover:text-red-600 dark:hover:text-red-400 flex items-center space-x-2 p-3 hover:bg-red-50/60 dark:hover:bg-red-900/20 rounded-2xl transition-colors"
            >
               <LogOut size={20} />
               <span className="hidden md:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* View Content Wrapper */}
        <div 
          onClick={() => { if(showNotifications) setShowNotifications(false); }}
          className={`flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-8 relative scroll-smooth ${isMobile ? 'pb-28' : ''}`}
        >
          {children}
        </div>
      </main>
    </div>
  );
};
