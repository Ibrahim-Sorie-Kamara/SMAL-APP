
import React, { useState, useEffect } from 'react';
import { Meeting, MeetingStatus, User } from '../types';
import { updateMeeting, deleteMeeting, getUsers } from '../services/mockFirebase';
import { generateMeetingAgenda } from '../services/geminiService';
import { Plus, Calendar, MapPin, Users, ChevronRight, Ban, XCircle, Trash2, Wand2, Loader2, Edit2, Clock, Check, Search, UserPlus } from 'lucide-react';

interface MeetingListProps {
  meetings: Meeting[];
  canManage: boolean;
  currentUser: User;
  onSelectMeeting: (meeting: Meeting) => void;
  onCreateMeeting: (meeting: Meeting) => void;
  onUpdateMeeting: (meeting: Meeting) => void;
}

export const MeetingList: React.FC<MeetingListProps> = ({ meetings, canManage, currentUser, onSelectMeeting, onCreateMeeting, onUpdateMeeting }) => {
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'CREATE' | 'EDIT'>('CREATE');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'ALL' | 'MY'>('ALL');
  
  // User Data for Invites
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [userSearchTerm, setUserSearchTerm] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    date: new Date().toISOString().split('T')[0],
    startTime: '09:00',
    endTime: '10:00',
    location: 'Conference Room 1',
    agenda: [] as string[],
    attendees: [] as string[]
  });
  
  // Agenda State
  const [newAgendaItem, setNewAgendaItem] = useState('');
  
  // AI State
  const [showAi, setShowAi] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  useEffect(() => {
    // Load users for the invite list
    getUsers().then(setAvailableUsers);
  }, []);

  // Filter Logic
  const displayedMeetings = meetings.filter(meeting => {
    if (filterMode === 'MY') {
      return meeting.organizerId === currentUser.id || meeting.attendees.includes(currentUser.id);
    }
    return true;
  });

  // Initialize Modal
  const handleOpenCreate = () => {
    setModalMode('CREATE');
    setEditingId(null);
    setFormData({
      title: '',
      date: new Date().toISOString().split('T')[0],
      startTime: '09:00',
      endTime: '10:00',
      location: 'Conference Room 1',
      agenda: [],
      attendees: [currentUser.id] // Auto-select creator
    });
    setAiPrompt('');
    setUserSearchTerm('');
    setShowModal(true);
  };

  const handleOpenEdit = (e: React.MouseEvent, meeting: Meeting) => {
    e.stopPropagation();
    setModalMode('EDIT');
    setEditingId(meeting.id);
    setFormData({
      title: meeting.title,
      date: meeting.date,
      startTime: meeting.startTime,
      endTime: meeting.endTime,
      location: meeting.location,
      agenda: meeting.agenda || [],
      attendees: meeting.attendees || []
    });
    setAiPrompt('');
    setUserSearchTerm('');
    setShowModal(true);
  };

  const toggleAttendee = (userId: string) => {
    setFormData(prev => {
      const exists = prev.attendees.includes(userId);
      if (exists) {
        return { ...prev, attendees: prev.attendees.filter(id => id !== userId) };
      } else {
        return { ...prev, attendees: [...prev.attendees, userId] };
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Ensure creator is always in attendees
    const finalAttendees = Array.from(new Set([...formData.attendees, currentUser.id]));

    if (modalMode === 'CREATE') {
      const newMeeting: Meeting = {
        id: `m${Date.now()}`,
        title: formData.title,
        date: formData.date,
        startTime: formData.startTime,
        endTime: formData.endTime,
        location: formData.location,
        status: MeetingStatus.SCHEDULED,
        organizerId: currentUser.id,
        qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=SMAL-m${Date.now()}`,
        agenda: formData.agenda,
        attendees: finalAttendees
      };
      onCreateMeeting(newMeeting);
    } else if (modalMode === 'EDIT' && editingId) {
      const updatedData = {
        title: formData.title,
        date: formData.date,
        startTime: formData.startTime,
        endTime: formData.endTime,
        location: formData.location,
        agenda: formData.agenda,
        attendees: finalAttendees
      };
      await updateMeeting(editingId, updatedData, currentUser.id);
      
      const originalMeeting = meetings.find(m => m.id === editingId);
      if (originalMeeting) {
        onUpdateMeeting({ ...originalMeeting, ...updatedData });
      }
    }
    
    resetForm();
  };

  const resetForm = () => {
    setShowModal(false);
    setShowAi(false);
    setAiPrompt('');
  };

  const handleCancelMeeting = async (e: React.MouseEvent, meeting: Meeting) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to cancel "${meeting.title}"? This action cannot be undone.`)) {
      const updatedMeeting = { ...meeting, status: MeetingStatus.CANCELLED };
      await updateMeeting(meeting.id, { status: MeetingStatus.CANCELLED }, currentUser.id);
      onUpdateMeeting(updatedMeeting);
    }
  };

  const handleDeleteMeeting = async (e: React.MouseEvent, meeting: Meeting) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to PERMANENTLY delete "${meeting.title}"?`)) {
      await deleteMeeting(meeting.id, currentUser.id);
       window.location.reload(); 
    }
  };

  // Agenda Handlers
  const addAgendaItem = () => {
    if (newAgendaItem.trim()) {
      setFormData(prev => ({ ...prev, agenda: [...prev.agenda, newAgendaItem.trim()] }));
      setNewAgendaItem('');
    }
  };

  const removeAgendaItem = (index: number) => {
    setFormData(prev => ({ ...prev, agenda: prev.agenda.filter((_, i) => i !== index) }));
  };

  const handleAiGenerate = async () => {
    if (!aiPrompt.trim()) return;
    setIsAiLoading(true);
    try {
      // Pass existing agenda so AI can append/refine
      const suggestedAgenda = await generateMeetingAgenda(aiPrompt, formData.agenda);
      setFormData(prev => ({ ...prev, agenda: suggestedAgenda }));
    } catch (e) {
      alert("Failed to generate agenda. Please try again.");
    } finally {
      setIsAiLoading(false);
    }
  };

  const getStatusColor = (status: MeetingStatus) => {
    switch (status) {
      case MeetingStatus.LIVE: return 'bg-red-500/20 text-red-600 dark:text-red-400 border-red-500/30 animate-pulse';
      case MeetingStatus.SCHEDULED: return 'bg-blue-500/20 text-blue-600 dark:text-blue-400 border-blue-500/30';
      case MeetingStatus.COMPLETED: return 'bg-green-500/20 text-green-600 dark:text-green-400 border-green-500/30';
      case MeetingStatus.CANCELLED: return 'bg-slate-500/20 text-slate-500 border-slate-500/30 line-through';
      default: return 'bg-slate-500/10 text-slate-500 border-slate-500/20';
    }
  };

  // Filter users for the invite list
  const filteredUsers = availableUsers.filter(u => 
    u.name.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
    u.department.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
    u.role.toLowerCase().includes(userSearchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white glow-text">Meetings</h2>
          <p className="text-slate-500 dark:text-slate-400 font-medium">Manage schedules and join live sessions.</p>
        </div>
        
        <div className="flex gap-4 w-full md:w-auto">
          {/* Filter Toggle */}
          <div className="flex bg-white/50 dark:bg-black/20 p-1.5 rounded-2xl backdrop-blur-md border border-white/20 dark:border-white/5">
             <button 
               onClick={() => setFilterMode('ALL')} 
               className={`px-5 py-2 text-xs font-bold rounded-xl transition-all ${filterMode === 'ALL' ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-md' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'}`}
             >
               All
             </button>
             <button 
               onClick={() => setFilterMode('MY')} 
               className={`px-5 py-2 text-xs font-bold rounded-xl transition-all ${filterMode === 'MY' ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-md' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'}`}
             >
               My Meetings
             </button>
          </div>

          {canManage && (
            <button 
              onClick={handleOpenCreate}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-2xl flex items-center shadow-[0_0_20px_rgba(59,130,246,0.5)] hover:shadow-[0_0_30px_rgba(59,130,246,0.7)] transition-all active:scale-95 text-sm font-bold border border-white/10"
            >
              <Plus size={18} className="mr-2" />
              Schedule
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-1">
        {displayedMeetings.map((meeting) => {
          const isCancelled = meeting.status === MeetingStatus.CANCELLED;
          return (
            <div 
              key={meeting.id} 
              onClick={() => onSelectMeeting(meeting)}
              className={`glass-panel p-8 rounded-3xl transition-all cursor-pointer group relative flex flex-col md:flex-row interactive-glow hover:shadow-xl ${
                isCancelled 
                  ? 'opacity-60 grayscale' 
                  : ''
              }`}
            >
              <div className="flex-1 mb-4 md:mb-0">
                <div className="flex items-center space-x-3 mb-3">
                  <span className={`px-3 py-1 rounded-full text-[10px] md:text-xs font-bold border ${getStatusColor(meeting.status)}`}>
                    {meeting.status}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center font-bold">
                    <Calendar size={14} className="mr-1.5" />
                    {meeting.date}
                  </span>
                </div>
                <h3 className={`text-xl font-bold transition-colors ${
                  isCancelled ? 'text-slate-500' : 'text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400'
                }`}>
                  {meeting.title}
                </h3>
                <div className="flex flex-col md:flex-row md:items-center mt-4 gap-3 md:gap-8 text-sm text-slate-600 dark:text-slate-400 font-medium">
                  <span className="flex items-center">
                    <Clock size={16} className="mr-2 text-slate-400" />
                    {meeting.startTime} - {meeting.endTime}
                  </span>
                  <span className="flex items-center">
                    <MapPin size={16} className="mr-2 text-slate-400" />
                    {meeting.location}
                  </span>
                  <span className="flex items-center">
                    <Users size={16} className="mr-2 text-slate-400" />
                    {meeting.attendees.length} invited
                  </span>
                </div>
              </div>
              
              <div className="flex items-center justify-end md:justify-start space-x-3">
                {canManage && (
                  <>
                     <button
                        onClick={(e) => handleOpenEdit(e, meeting)}
                        className="p-3 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-700/50 rounded-2xl transition-colors z-10"
                        title="Edit Meeting"
                      >
                        <Edit2 size={20} />
                      </button>
                      
                      {meeting.status === MeetingStatus.SCHEDULED && (
                        <button
                          onClick={(e) => handleCancelMeeting(e, meeting)}
                          className="p-3 text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-slate-700/50 rounded-2xl transition-colors z-10"
                          title="Cancel Meeting"
                        >
                          <Ban size={20} />
                        </button>
                      )}

                      <button
                        onClick={(e) => handleDeleteMeeting(e, meeting)}
                        className="p-3 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-slate-700/50 rounded-2xl transition-colors z-10"
                        title="Delete Permanently"
                      >
                        <Trash2 size={20} />
                      </button>
                  </>
                )}
                <div className="bg-white/50 dark:bg-white/5 p-3 rounded-2xl group-hover:bg-blue-500 group-hover:text-white transition-colors duration-300 shadow-sm">
                   <ChevronRight className="text-slate-400 dark:text-slate-500 group-hover:text-white" size={20} />
                </div>
              </div>
            </div>
          );
        })}
        {displayedMeetings.length === 0 && (
          <div className="text-center py-16 glass-panel rounded-3xl border-dashed border-2 border-slate-300/50 dark:border-slate-700/50">
            <p className="text-slate-500 dark:text-slate-400 font-medium text-lg">No meetings found.</p>
            {filterMode === 'MY' && <p className="text-sm text-slate-400 mt-2">Try switching to 'All' or schedule a new one.</p>}
          </div>
        )}
      </div>

      {/* Unified Create/Edit Modal - GLASS STYLE */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-md">
          <div className="glass-panel bg-white/95 dark:bg-slate-900/95 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-300 border border-white/20">
            <div className="px-8 py-6 border-b border-slate-200/50 dark:border-white/10 flex justify-between items-center flex-shrink-0">
              <h3 className="text-2xl font-bold text-slate-800 dark:text-white glow-text">
                {modalMode === 'CREATE' ? 'Schedule New Meeting' : 'Edit Meeting Details'}
              </h3>
              <button onClick={resetForm} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 rounded-full p-2 transition-colors"><XCircle size={28}/></button>
            </div>
            
            <div className="overflow-y-auto p-8 flex-1">
              <form id="meetingForm" onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide">Meeting Title</label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    className="w-full px-5 py-3 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all bg-slate-50 dark:bg-black/20 dark:text-white font-medium"
                    placeholder="e.g. Cabinet Briefing"
                  />
                </div>

                <div className="grid grid-cols-2 gap-5">
                   <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide">Date</label>
                      <input 
                        type="date" 
                        required
                        value={formData.date}
                        onChange={(e) => setFormData({...formData, date: e.target.value})}
                        className="w-full px-5 py-3 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm bg-slate-50 dark:bg-black/20 dark:text-white font-medium" 
                      />
                   </div>
                   <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide">Location</label>
                      <input 
                        type="text" 
                        required
                        value={formData.location}
                        onChange={(e) => setFormData({...formData, location: e.target.value})}
                        className="w-full px-5 py-3 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm bg-slate-50 dark:bg-black/20 dark:text-white font-medium" 
                        placeholder="Room Name"
                      />
                   </div>
                </div>

                <div className="grid grid-cols-2 gap-5">
                   <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide">Start Time</label>
                      <input 
                        type="time" 
                        required
                        value={formData.startTime}
                        onChange={(e) => setFormData({...formData, startTime: e.target.value})}
                        className="w-full px-5 py-3 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm bg-slate-50 dark:bg-black/20 dark:text-white font-medium" 
                      />
                   </div>
                   <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide">End Time</label>
                      <input 
                        type="time" 
                        required
                        value={formData.endTime}
                        onChange={(e) => setFormData({...formData, endTime: e.target.value})}
                        className="w-full px-5 py-3 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm bg-slate-50 dark:bg-black/20 dark:text-white font-medium" 
                      />
                   </div>
                </div>

                {/* Invite Participants Section */}
                <div className="pt-2">
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide flex items-center justify-between">
                     <span>Invite Participants</span>
                     <span className="text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-full">{formData.attendees.length} Selected</span>
                  </label>
                  
                  <div className="bg-slate-50 dark:bg-black/20 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-inner">
                     <div className="p-3 border-b border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-white/5 sticky top-0 backdrop-blur-sm z-10">
                        <div className="relative">
                          <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
                          <input 
                             type="text" 
                             placeholder="Search users to invite..." 
                             value={userSearchTerm}
                             onChange={(e) => setUserSearchTerm(e.target.value)}
                             className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-600 focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                     </div>
                     <div className="max-h-[160px] overflow-y-auto">
                        {filteredUsers.map(user => {
                           const isSelected = formData.attendees.includes(user.id);
                           const isMe = user.id === currentUser.id;
                           return (
                             <div 
                               key={user.id} 
                               onClick={() => !isMe && toggleAttendee(user.id)}
                               className={`flex items-center justify-between p-3 hover:bg-white dark:hover:bg-slate-700/50 cursor-pointer border-b border-slate-100 dark:border-slate-800 last:border-0 transition-colors ${isSelected ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''}`}
                             >
                                <div className="flex items-center">
                                   <div className="relative">
                                      <img src={user.avatar} alt="Avatar" className="w-8 h-8 rounded-full object-cover mr-3 border border-slate-200 dark:border-slate-600"/>
                                      {isSelected && <div className="absolute -bottom-1 -right-1 bg-green-500 rounded-full p-0.5 border-2 border-white dark:border-slate-800"><Check size={8} className="text-white"/></div>}
                                   </div>
                                   <div>
                                      <p className={`text-sm font-medium ${isSelected ? 'text-blue-700 dark:text-blue-300' : 'text-slate-700 dark:text-slate-200'}`}>
                                        {user.name} {isMe && "(You)"}
                                      </p>
                                      <p className="text-xs text-slate-500 dark:text-slate-400">{user.role} • {user.department}</p>
                                   </div>
                                </div>
                                <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${isSelected ? 'bg-blue-600 border-blue-600' : 'border-slate-300 dark:border-slate-600'}`}>
                                   {isSelected && <Check size={12} className="text-white" />}
                                </div>
                             </div>
                           );
                        })}
                        {filteredUsers.length === 0 && (
                          <div className="p-4 text-center text-slate-400 text-sm italic">No users found.</div>
                        )}
                     </div>
                  </div>
                </div>

                {/* Agenda Builder Section */}
                <div className="pt-2 border-t border-slate-200/50 dark:border-white/10">
                  <div className="flex justify-between items-center mb-4">
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">Agenda Items</label>
                    <button 
                      type="button"
                      onClick={() => setShowAi(!showAi)}
                      className={`text-xs font-bold px-4 py-2 rounded-full flex items-center transition-all shadow-sm ${showAi ? 'bg-indigo-600 text-white ring-4 ring-indigo-500/20 shadow-indigo-500/30' : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-900/40 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'}`}
                    >
                      <Wand2 size={14} className="mr-2" />
                      {showAi ? 'Close Assistant' : 'AI Assistant'}
                    </button>
                  </div>

                  {/* AI Assistant Panel */}
                  {showAi && (
                    <div className="bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-indigo-900/30 dark:to-blue-900/30 p-5 rounded-2xl border border-indigo-200 dark:border-indigo-700 mb-5 animate-in fade-in slide-in-from-top-2 shadow-inner">
                      <div className="flex items-start mb-3">
                         <div className="bg-indigo-200 dark:bg-indigo-800 p-2 rounded-xl mr-3 text-indigo-700 dark:text-indigo-200"><Wand2 size={18}/></div>
                         <div>
                            <h4 className="text-sm font-bold text-indigo-900 dark:text-indigo-100">AI Agenda Builder</h4>
                            <p className="text-xs text-indigo-700 dark:text-indigo-300 mt-0.5">
                              Describe the goal (e.g. "Review budget cuts"). The AI will generate structured items.
                            </p>
                         </div>
                      </div>
                      <div className="relative">
                        <textarea 
                          value={aiPrompt}
                          onChange={(e) => setAiPrompt(e.target.value)}
                          placeholder="What is this meeting about?"
                          className="w-full p-4 text-sm border border-indigo-200 dark:border-indigo-700 rounded-xl focus:ring-4 focus:ring-indigo-500/20 outline-none mb-2 bg-white dark:bg-black/30 dark:text-white resize-none shadow-sm"
                          rows={2}
                        />
                        <button 
                          type="button"
                          onClick={handleAiGenerate}
                          disabled={isAiLoading || !aiPrompt}
                          className="absolute right-3 bottom-5 p-2 bg-indigo-600 text-white rounded-lg disabled:bg-indigo-400 hover:bg-indigo-700 transition-colors shadow-md"
                          title="Generate"
                        >
                           {isAiLoading ? <Loader2 size={18} className="animate-spin"/> : <ChevronRight size={18}/>}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Agenda List */}
                  <div className="bg-slate-50 dark:bg-black/20 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-inner">
                     {formData.agenda.length > 0 ? (
                       <ul className="divide-y divide-slate-200 dark:divide-white/5">
                         {formData.agenda.map((item, index) => (
                           <li key={index} className="px-5 py-3 flex justify-between items-center text-sm group bg-white dark:bg-transparent hover:bg-blue-50/50 dark:hover:bg-white/5 transition-colors">
                             <div className="flex items-start">
                               <span className="text-slate-400 mr-3 font-mono text-xs mt-0.5">{index + 1}.</span>
                               <span className="text-slate-700 dark:text-slate-200 font-medium">{item}</span>
                             </div>
                             <button 
                               type="button"
                               onClick={() => removeAgendaItem(index)}
                               className="text-slate-300 hover:text-red-500 transition-colors ml-2 p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20"
                             >
                               <Trash2 size={16} />
                             </button>
                           </li>
                         ))}
                       </ul>
                     ) : (
                       <div className="p-8 text-center text-slate-400 text-sm font-medium italic">
                         No agenda items yet. Add manually or use AI.
                       </div>
                     )}
                     
                     {/* Manual Add Input */}
                     <div className="p-3 border-t border-slate-200 dark:border-white/10 flex gap-3 bg-slate-100 dark:bg-white/5">
                        <input
                          type="text"
                          value={newAgendaItem}
                          onChange={(e) => setNewAgendaItem(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addAgendaItem())}
                          placeholder="Type item and press Enter..."
                          className="flex-1 px-4 py-2.5 text-sm border border-slate-200 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-800 dark:text-white shadow-sm"
                        />
                        <button 
                          type="button" 
                          onClick={addAgendaItem}
                          className="p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 rounded-xl hover:bg-blue-50 hover:text-blue-600 transition-colors shadow-sm"
                        >
                          <Plus size={20} />
                        </button>
                     </div>
                  </div>
                </div>

              </form>
            </div>

            <div className="bg-slate-50 dark:bg-black/20 px-8 py-5 border-t border-slate-200 dark:border-white/10 flex justify-end space-x-4 flex-shrink-0">
              <button 
                type="button" 
                onClick={resetForm}
                className="px-6 py-3 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10 rounded-xl font-bold text-sm transition-colors"
              >
                Cancel
              </button>
              <button 
                type="submit"
                form="meetingForm"
                className="px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl font-bold text-sm flex items-center shadow-lg hover:shadow-blue-500/40 transition-all transform active:scale-95"
              >
                <Check size={18} className="mr-2" />
                {modalMode === 'CREATE' ? 'Schedule Meeting' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
