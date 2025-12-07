import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { MeetingList } from './components/MeetingList';
import { MeetingDetail } from './components/MeetingDetail';
import { ActionTracker } from './components/ActionTracker';
import { Login } from './components/Login';
import { ProfileSettings } from './components/ProfileSettings';
import { AdminConsole } from './components/AdminConsole';
import { AccessDenied } from './components/AccessDenied';
import { KnowledgeBase } from './components/KnowledgeBase';
import { CrisisMode } from './components/CrisisMode';
import { NotificationCenter } from './components/NotificationCenter';
import { ToDoList } from './components/ToDoList';
import { DocumentCloud } from './components/DocumentCloud';
import { AiTranscriber } from './components/AiTranscriber';
import { View, Meeting, ActionItem, User, MeetingRoom, RoleDefinition, Permission } from './types';
import { getMeetings, getActionItems, getAttendance, createMeeting, getUsers, updateUser, getUserById, createUser, getRooms, createRoom, updateRoom, deleteRoom, getRoles, createRole, updateRole, deleteRole, simulateIncomingNotification, syncOfflineQueue, updateActionItem, deleteActionItem } from './services/mockFirebase';
import { CURRENT_USER } from './constants';

const App = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<User>(CURRENT_USER);
  const [currentView, setCurrentView] = useState<View>('DASHBOARD');
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);
  
  // System State
  const [isCrisisMode, setIsCrisisMode] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // Global Data State
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [rooms, setRooms] = useState<MeetingRoom[]>([]);
  const [roles, setRoles] = useState<RoleDefinition[]>([]);
  const [loading, setLoading] = useState(false); 

  // Initialize Theme
  useEffect(() => {
    const savedTheme = localStorage.getItem('smal-theme') as 'light' | 'dark';
    if (savedTheme) {
      setTheme(savedTheme);
      if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
      }
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('smal-theme', newTheme);
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const loadData = async () => {
    setLoading(true);
    const refreshedUser = await getUserById(currentUser.id);
    if (refreshedUser) setCurrentUser(refreshedUser);

    const m = await getMeetings();
    const a = await getActionItems();
    const u = await getUsers();
    const r = await getRooms();
    const rl = await getRoles();
    const allAtt: any[] = [];
    for (const mtg of m) {
      const att = await getAttendance(mtg.id);
      allAtt.push(...att);
    }
    
    setMeetings(m);
    setActions(a);
    setAttendance(allAtt);
    setAllUsers(u);
    setRooms(r);
    setRoles(rl);
    setLoading(false);
  };

  useEffect(() => {
    // Automatic Network Detection
    const handleOnline = () => { setIsOffline(false); };
    const handleOffline = () => { setIsOffline(true); };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadData();
      
      // Simulate Real-time Notifications for Demo
      const timer = setInterval(() => {
        if (Math.random() > 0.6) { // 40% chance every check
           simulateIncomingNotification();
        }
      }, 15000); // Check every 15s
      
      return () => clearInterval(timer);
    }
  }, [isAuthenticated]);

  // Sync Offline Queue when connection is restored
  useEffect(() => {
    if (!isOffline && isAuthenticated) {
        syncOfflineQueue().then((count) => {
            if (count > 0) {
                console.log("Synced offline records");
                loadData(); // Refresh data to reflect synced items
            }
        });
    }
  }, [isOffline, isAuthenticated]);

  const handleNavigate = (view: View) => {
    setCurrentView(view);
    setSelectedMeeting(null);
  };

  const handleSelectMeeting = (meeting: Meeting) => {
    setSelectedMeeting(meeting);
    setCurrentView('MEETINGS');
  };

  const handleCreateMeeting = async (newMeeting: Meeting) => {
    await createMeeting(newMeeting);
    setMeetings([newMeeting, ...meetings]);
  };

  const handleUpdateMeeting = (updated: Meeting) => {
    setMeetings(meetings.map(m => m.id === updated.id ? updated : m));
    setSelectedMeeting(updated);
  };

  const handleAddAction = (action: ActionItem) => {
    setActions([action, ...actions]);
  };

  const handleProfileUpdate = async (updates: Partial<User>) => {
    const updatedUser = await updateUser(currentUser.id, updates);
    setCurrentUser(updatedUser);
  };

  // Admin Wrappers
  const handleAdminAddUser = async (newUser: User) => { await createUser(newUser); setAllUsers([...allUsers, newUser]); };
  const handleAdminUpdateUser = async (userId: string, updates: Partial<User>) => { const updated = await updateUser(userId, updates); setAllUsers(allUsers.map(u => u.id === userId ? updated : u)); if (currentUser.id === userId) setCurrentUser(updated); };
  const handleAdminAddRoom = async (newRoom: MeetingRoom) => { await createRoom(newRoom); setRooms([...rooms, newRoom]); };
  const handleAdminUpdateRoom = async (roomId: string, updates: Partial<MeetingRoom>) => { const updated = await updateRoom(roomId, updates); setRooms(rooms.map(r => r.id === roomId ? updated : r)); };
  const handleAdminDeleteRoom = async (roomId: string) => { await deleteRoom(roomId); setRooms(rooms.filter(r => r.id !== roomId)); };
  const handleAdminAddRole = async (newRole: RoleDefinition) => { await createRole(newRole); setRoles([...roles, newRole]); };
  const handleAdminUpdateRole = async (roleId: string, updates: Partial<RoleDefinition>) => { const updated = await updateRole(roleId, updates); setRoles(roles.map(r => r.id === roleId ? updated : r)); };
  const handleAdminDeleteRole = async (roleId: string) => { await deleteRole(roleId); setRoles(roles.filter(r => r.id !== roleId)); };
  const handleAdminUpdateAction = async (actionId: string, updates: Partial<ActionItem>) => { const updated = await updateActionItem(actionId, updates); setActions(actions.map(a => a.id === actionId ? updated : a)); };
  const handleAdminDeleteAction = async (actionId: string) => { await deleteActionItem(actionId); setActions(actions.filter(a => a.id !== actionId)); };

  const handleLogin = () => { setIsAuthenticated(true); };
  const handleLogout = () => { setIsAuthenticated(false); setCurrentView('DASHBOARD'); setSelectedMeeting(null); };

  if (!isAuthenticated) return <Login onLogin={handleLogin} />;
  
  if (loading) return (
    <div className="h-screen flex items-center justify-center relative overflow-hidden">
       {/* Background */}
       <div className="absolute inset-0 bg-gradient-to-br from-slate-100 to-blue-100 dark:from-slate-900 dark:to-blue-900 opacity-50 z-0"></div>
       <div className="glass-panel p-8 rounded-2xl flex flex-col items-center relative z-10 shadow-2xl">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
          <p className="text-slate-600 dark:text-slate-300 font-bold">Loading Secure Platform...</p>
       </div>
    </div>
  );

  const currentUserRoleDef = roles.find(r => r.id === currentUser.role);
  const permissions = currentUserRoleDef?.permissions || [];
  const hasPermission = (perm: Permission) => permissions.includes(perm);

  let isViewAllowed = true;
  if (currentView === 'ADMIN') isViewAllowed = hasPermission('MANAGE_USERS') || hasPermission('MANAGE_ROOMS') || hasPermission('MANAGE_ROLES') || hasPermission('VIEW_AUDIT_LOGS') || hasPermission('MANAGE_API');

  return (
    <Layout 
      currentView={currentView} 
      user={currentUser} 
      userRoleDefinition={currentUserRoleDef}
      isCrisisMode={isCrisisMode}
      isOffline={isOffline}
      onNavigate={handleNavigate} 
      onLogout={handleLogout}
      onToggleOffline={() => setIsOffline(!isOffline)}
    >
      {currentView === 'CRISIS_CENTER' ? (
        <CrisisMode onExit={() => { setIsCrisisMode(false); setCurrentView('DASHBOARD'); }} />
      ) : (
        <>
          {/* Global trigger for Crisis Mode (Simulated via a button usually, here we can expose it in Admin or just rely on Nav) */}
          {!isCrisisMode && hasPermission('TRIGGER_CRISIS') && (
            <div className="hidden">Trigger Logic</div> 
          )}

          {!isViewAllowed ? <AccessDenied /> : (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
              {currentView === 'DASHBOARD' && <Dashboard meetings={meetings} actions={actions} attendance={attendance} />}
              {currentView === 'MEETINGS' && !selectedMeeting && <MeetingList meetings={meetings} canManage={hasPermission('MANAGE_MEETINGS')} currentUser={currentUser} onSelectMeeting={handleSelectMeeting} onCreateMeeting={handleCreateMeeting} onUpdateMeeting={handleUpdateMeeting} />}
              {currentView === 'MEETINGS' && selectedMeeting && <MeetingDetail meeting={selectedMeeting} canEdit={hasPermission('EDIT_MINUTES')} onBack={() => setSelectedMeeting(null)} onUpdateMeeting={handleUpdateMeeting} onAddAction={handleAddAction} isOffline={isOffline} />}
              {currentView === 'ACTION_ITEMS' && <ActionTracker actions={actions} />}
              {currentView === 'TODO' && <ToDoList userId={currentUser.id} />}
              {currentView === 'DOCUMENT_CLOUD' && <DocumentCloud user={currentUser} />}
              {currentView === 'AI_TRANSCRIBER' && <AiTranscriber />}
              {currentView === 'ATTENDANCE' && <div className="glass-panel p-12 text-center rounded-2xl glow-box"><h3 className="text-xl font-bold dark:text-white">Global Attendance</h3><div className="text-4xl text-blue-600 dark:text-blue-400 mt-4 font-bold">{attendance.length}</div></div>}
              {currentView === 'KNOWLEDGE_BASE' && <KnowledgeBase />}
              {currentView === 'NOTIFICATIONS' && <NotificationCenter userId={currentUser.id} onNavigate={handleNavigate} />}
              {currentView === 'ADMIN' && <AdminConsole users={allUsers} rooms={rooms} roles={roles} actions={actions} onAddUser={handleAdminAddUser} onUpdateUser={handleAdminUpdateUser} onAddRoom={handleAdminAddRoom} onUpdateRoom={handleAdminUpdateRoom} onDeleteRoom={handleAdminDeleteRoom} onAddRole={handleAdminAddRole} onUpdateRole={handleAdminUpdateRole} onDeleteRole={handleAdminDeleteRole} onUpdateAction={handleAdminUpdateAction} onDeleteAction={handleAdminDeleteAction} />}
              {currentView === 'SETTINGS' && <ProfileSettings user={currentUser} onUpdateProfile={handleProfileUpdate} currentTheme={theme} onToggleTheme={toggleTheme} />}
            </div>
          )}
        </>
      )}
    </Layout>
  );
};

export default App;