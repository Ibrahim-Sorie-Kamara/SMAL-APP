import React, { useState, useEffect } from 'react';
import { Meeting, MeetingMinutes, ActionItem, User, AttendanceRecord, Attachment, ApprovalStep, ComplianceIssue, MeetingStatus, ExecutiveBrief } from '../types';
import { generateMeetingMinutes, transcribeAudio, checkPolicyCompliance, generateExecutiveBrief, generateRedactedContent } from '../services/geminiService';
import { checkInUser, getAttendance, getUsers, updateMeeting, queueOfflineAttendance, uploadFile, distributeMinutes, approveMeetingStep } from '../services/mockFirebase';
import { QrCode, Mic, FileText, CheckSquare, Loader2, Save, Share2, ArrowLeft, CheckCircle, Lock, History, Wifi, Smartphone, ScanFace, MapPin, WifiOff, List, Award, AlertTriangle, Target, Gavel, FolderOpen, UploadCloud, CalendarPlus, Download, File, FileAudio, DollarSign, PenTool, ShieldAlert, Fingerprint, Zap, FileOutput, Eye, EyeOff, Wand2, Users } from 'lucide-react';
import { CURRENT_USER } from '../constants';

interface MeetingDetailProps {
  meeting: Meeting;
  canEdit: boolean;
  onBack: () => void;
  onUpdateMeeting: (m: Meeting) => void;
  onAddAction: (a: ActionItem) => void;
  isOffline: boolean;
}

const TabButton = ({ active, onClick, icon: Icon, label }: any) => (
  <button
    onClick={onClick}
    className={`flex items-center space-x-2 px-4 py-3 rounded-2xl transition-all text-sm md:text-base whitespace-nowrap font-bold ${
      active 
        ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 shadow-sm' 
        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-white/5'
    }`}
  >
    <Icon size={18} className="flex-shrink-0" />
    <span>{label}</span>
  </button>
);

export const MeetingDetail: React.FC<MeetingDetailProps> = ({ meeting, canEdit, onBack, onUpdateMeeting, onAddAction, isOffline }) => {
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'ATTENDANCE' | 'MINUTES' | 'DOCS' | 'APPROVALS' | 'HISTORY'>('OVERVIEW');
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState(meeting.transcript || '');
  const [isGenerating, setIsGenerating] = useState(false);
  const [minutes, setMinutes] = useState<MeetingMinutes | undefined>(meeting.minutes);
  const [attendees, setAttendees] = useState<AttendanceRecord[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>(meeting.attachments || []);
  const [isUploading, setIsUploading] = useState(false);
  const [isDistributing, setIsDistributing] = useState(false);
  
  // Audio Upload State
  const [isTranscribingFile, setIsTranscribingFile] = useState(false);

  // Multi-Mode Scan State
  const [scanMethod, setScanMethod] = useState<'QR' | 'NFC' | 'FACE' | 'GEO'>('QR');
  const [scanStatus, setScanStatus] = useState<'IDLE' | 'SCANNING' | 'SUCCESS'>('IDLE');
  
  const [simulatedTime, setSimulatedTime] = useState(0);

  // Cost Ticker State
  const [currentCost, setCurrentCost] = useState(meeting.currentCost || 0);
  const [burnRatePerSecond, setBurnRatePerSecond] = useState(0);

  // Approval State
  const [approvalChain, setApprovalChain] = useState<ApprovalStep[]>(meeting.approvalChain || []);
  const [isSigning, setIsSigning] = useState(false);

  // Compliance State
  const [complianceIssues, setComplianceIssues] = useState<ComplianceIssue[]>(meeting.complianceIssues || []);
  const [isCheckingCompliance, setIsCheckingCompliance] = useState(false);

  // Executive Briefing State
  const [showBriefModal, setShowBriefModal] = useState(false);
  const [executiveBrief, setExecutiveBrief] = useState<ExecutiveBrief | undefined>(meeting.executiveBrief);
  const [isBriefingLoading, setIsBriefingLoading] = useState(false);

  // FOIA Redaction State
  const [showRedactionTool, setShowRedactionTool] = useState(false);
  const [redactedText, setRedactedText] = useState(meeting.publicRedactedMinutes || '');
  const [isRedacting, setIsRedacting] = useState(false);

  useEffect(() => {
    const fetchRefData = async () => {
       const users = await getUsers();
       setAllUsers(users);
       const attendeeUsers = users.filter(u => meeting.attendees.includes(u.id));
       const totalHourly = attendeeUsers.reduce((sum, u) => sum + (u.hourlyRate || 0), 0);
       setBurnRatePerSecond(totalHourly / 3600);
    };
    fetchRefData();
    const fetchAttendance = async () => {
      const att = await getAttendance(meeting.id);
      setAttendees(att.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
    };
    fetchAttendance();
    const interval = setInterval(() => { if (!isOffline) fetchAttendance(); }, 3000);
    return () => clearInterval(interval);
  }, [meeting.id, isOffline]);

  useEffect(() => {
    let interval: any;
    if (meeting.status === MeetingStatus.LIVE || isRecording) {
       interval = setInterval(() => { setCurrentCost(prev => prev + burnRatePerSecond); }, 1000);
    }
    return () => clearInterval(interval);
  }, [meeting.status, isRecording, burnRatePerSecond]);

  useEffect(() => {
    let interval: any;
    if (isRecording) {
      interval = setInterval(() => {
        setSimulatedTime((t) => t + 1);
        if (Math.random() > 0.7) {
            const phrases = [" The budget committee agrees.", " moving to next item.", " Risk identified in supply chain.", " Action item for Dr. Smith.", " We resolve to adopt the new policy."];
            setTranscript(prev => prev + phrases[Math.floor(Math.random() * phrases.length)]);
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const handleSimulateRecording = () => {
    setIsRecording(!isRecording);
    if (!isRecording && meeting.status !== MeetingStatus.LIVE) {
       onUpdateMeeting({ ...meeting, status: MeetingStatus.LIVE });
       updateMeeting(meeting.id, { status: MeetingStatus.LIVE }, CURRENT_USER.id);
    }
  };

  const handleAudioFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setIsTranscribingFile(true);
      try {
        const text = await transcribeAudio(e.target.files[0]);
        setTranscript(prev => prev + (prev ? "\n\n" : "") + text);
      } catch (err) { alert("Transcription failed."); } finally { setIsTranscribingFile(false); }
    }
  };

  const handleGenerateMinutes = async () => {
    if (!transcript) return;
    setIsGenerating(true);
    try {
      const generated = await generateMeetingMinutes(transcript);
      setMinutes(generated);
      const updated = { ...meeting, minutes: generated, transcript, currentCost };
      await updateMeeting(meeting.id, updated, CURRENT_USER.id); 
      onUpdateMeeting(updated);
      generated.actionItems.forEach((ai, idx) => {
        onAddAction({ id: `gen_${Date.now()}_${idx}`, meetingId: meeting.id, description: ai.description, assigneeId: ai.assigneeId === 'Unassigned' ? 'u1' : 'u2', deadline: ai.deadline === 'TBD' ? '2023-12-31' : ai.deadline, priority: ai.priority as any, status: 'NEW' });
      });
    } catch (e) { alert("AI Generation Simulated Error."); } finally { setIsGenerating(false); }
  };

  const handleComplianceCheck = async () => {
     if (!minutes?.decisions) return;
     setIsCheckingCompliance(true);
     const issues = await checkPolicyCompliance(minutes.decisions);
     setComplianceIssues(issues);
     await updateMeeting(meeting.id, { complianceIssues: issues }, CURRENT_USER.id);
     setIsCheckingCompliance(false);
  };

  const handleGenerateBrief = async () => {
    setShowBriefModal(true);
    if (!executiveBrief) {
      setIsBriefingLoading(true);
      const brief = await generateExecutiveBrief(meeting.agenda);
      setExecutiveBrief(brief);
      setIsBriefingLoading(false);
      await updateMeeting(meeting.id, { executiveBrief: brief }, CURRENT_USER.id);
      onUpdateMeeting({ ...meeting, executiveBrief: brief });
    }
  };

  const handleRedactMinutes = async () => {
     if (!minutes) return;
     setShowRedactionTool(true);
     if (!redactedText) {
        setIsRedacting(true);
        const contentToRedact = `SUMMARY: ${minutes.summary}\n\nDECISIONS: ${minutes.decisions.join('; ')}\n\nACTIONS: ${minutes.actionItems.map(a => a.description).join('; ')}`;
        const redacted = await generateRedactedContent(contentToRedact);
        setRedactedText(redacted);
        setIsRedacting(false);
     }
  };

  const handleSaveRedacted = async () => {
     await updateMeeting(meeting.id, { publicRedactedMinutes: redactedText }, CURRENT_USER.id);
     onUpdateMeeting({ ...meeting, publicRedactedMinutes: redactedText });
     setShowRedactionTool(false);
     alert("Public version saved successfully.");
  };

  const handleDigitalSign = async (stepId: string) => {
    setIsSigning(true);
    await approveMeetingStep(meeting.id, stepId, CURRENT_USER.id);
    const newChain = approvalChain.map(s => s.stepId === stepId ? { ...s, status: 'APPROVED' as const, signedBy: CURRENT_USER.id, timestamp: new Date().toISOString() } : s);
    setApprovalChain(newChain);
    setIsSigning(false);
  };

  const handleSimulateCheckIn = async (method: 'QR' | 'NFC' | 'FACE' | 'GEO') => {
    if (scanStatus !== 'IDLE') return;
    setScanStatus('SCANNING');
    setScanMethod(method);
    await new Promise(resolve => setTimeout(resolve, 1500));
    const randomUser = allUsers[Math.floor(Math.random() * allUsers.length)];
    const resolvedMethod = method === 'GEO' ? 'GEOFENCE' : method === 'FACE' ? 'FACE_ID' : method;
    const newRecord: AttendanceRecord = { id: `at_${Date.now()}`, meetingId: meeting.id, userId: randomUser.id, timestamp: new Date().toISOString(), method: resolvedMethod as AttendanceRecord['method'], status: 'PRESENT', syncStatus: isOffline ? 'PENDING' : 'SYNCED' };
    if (isOffline) { queueOfflineAttendance(newRecord); } else { await checkInUser(newRecord); }
    setAttendees(prev => [newRecord, ...prev]);
    setScanStatus('SUCCESS');
    setTimeout(() => setScanStatus('IDLE'), 2000);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setIsUploading(true);
      try {
        const file = e.target.files[0];
        const newAttachment = await uploadFile(file, CURRENT_USER.id);
        const updatedAttachments = [newAttachment, ...attachments];
        setAttachments(updatedAttachments);
        await updateMeeting(meeting.id, { attachments: updatedAttachments }, CURRENT_USER.id);
        onUpdateMeeting({ ...meeting, attachments: updatedAttachments });
      } catch (err) { alert("Upload failed."); } finally { setIsUploading(false); }
    }
  };

  const handleDistribute = async () => {
    if (!confirm("Are you sure you want to distribute these minutes to all attendees? This will send notifications.")) return;
    setIsDistributing(true);
    await distributeMinutes(meeting.id, CURRENT_USER.id);
    onUpdateMeeting({ ...meeting, minutesPublished: true });
    setIsDistributing(false);
    alert("Minutes distributed successfully.");
  };

  const handleAddToCalendar = () => {
    const icsContent = `
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//SMAL//Meeting//EN
BEGIN:VEVENT
UID:${meeting.id}@smal.gov
DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z
DTSTART:${meeting.date.replace(/-/g, '')}T${meeting.startTime.replace(/:/g, '')}00
DTEND:${meeting.date.replace(/-/g, '')}T${meeting.endTime.replace(/:/g, '')}00
SUMMARY:${meeting.title}
LOCATION:${meeting.location}
DESCRIPTION:Organized by ${meeting.organizerId}
END:VEVENT
END:VCALENDAR`.trim();
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `meeting_${meeting.id}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-3xl shadow-xl border border-white/50 dark:border-white/10 min-h-[600px] flex flex-col relative overflow-hidden transition-all">
      {/* Header with Cost Ticker */}
      <div className="bg-slate-900 dark:bg-black/40 text-white p-6 rounded-t-3xl flex flex-col md:flex-row justify-between md:items-center shadow-lg gap-4 relative z-10">
         <div>
             <h2 className="text-2xl font-bold flex items-center flex-wrap gap-3">
               {meeting.title}
               <span className={`px-3 py-1 rounded-full text-xs font-bold border uppercase tracking-wider ${meeting.status === MeetingStatus.LIVE ? 'bg-red-600 text-white animate-pulse border-red-500 shadow-[0_0_15px_rgba(220,38,38,0.6)]' : 'bg-blue-600 text-white border-blue-500 shadow-[0_0_15px_rgba(37,99,235,0.6)]'}`}>
                 {meeting.status}
               </span>
               <button 
                  onClick={handleGenerateBrief}
                  className="ml-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white px-4 py-1.5 rounded-full text-xs font-bold flex items-center transition-all shadow-lg hover:shadow-indigo-500/40 active:scale-95 border border-white/20"
               >
                  <Zap size={14} className="mr-1 fill-yellow-300 text-yellow-300" /> Brief Me
               </button>
             </h2>
             <p className="text-slate-300 text-sm mt-2 flex items-center font-medium"><MapPin size={16} className="mr-2 text-blue-400"/> {meeting.location} • {meeting.date}</p>
         </div>
         <div className="flex items-center space-x-5 bg-white/10 p-3 rounded-2xl border border-white/10 backdrop-blur-sm">
             <div className="text-right">
                 <div className="text-[10px] text-slate-300 uppercase tracking-widest font-bold mb-1">Taxpayer Cost</div>
                 <div className="text-2xl font-mono text-green-400 font-bold flex items-center justify-end glow-text">
                    <DollarSign size={20} />
                    {currentCost.toFixed(2)}
                 </div>
             </div>
             <button 
               onClick={handleAddToCalendar}
               className="bg-white/20 p-3 rounded-xl hover:bg-white/30 transition-colors active:scale-95"
               title="Add to Calendar"
             >
               <CalendarPlus size={22} className="text-white"/>
             </button>
         </div>
      </div>

      {/* Toolbar */}
      <div className="px-6 border-b border-slate-200/50 dark:border-white/10 flex flex-col md:flex-row items-center justify-between bg-slate-50/50 dark:bg-slate-900/50 gap-4 py-3 backdrop-blur-sm">
        <button onClick={onBack} className="flex items-center text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 px-3 py-2 rounded-xl hover:bg-slate-200/50 dark:hover:bg-white/10 transition-colors">
          <ArrowLeft size={18} className="mr-2" /> Back
        </button>
        <div className="flex space-x-1 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 no-scrollbar">
          <TabButton active={activeTab === 'OVERVIEW'} onClick={() => setActiveTab('OVERVIEW')} icon={QrCode} label="Check-In" />
          <TabButton active={activeTab === 'MINUTES'} onClick={() => setActiveTab('MINUTES')} icon={FileText} label="Minutes" />
          <TabButton active={activeTab === 'APPROVALS'} onClick={() => setActiveTab('APPROVALS')} icon={PenTool} label="Approvals" />
          <TabButton active={activeTab === 'DOCS'} onClick={() => setActiveTab('DOCS')} icon={FolderOpen} label={`Docs (${attachments.length})`} />
          <TabButton active={activeTab === 'HISTORY'} onClick={() => setActiveTab('HISTORY')} icon={History} label="History" />
          <TabButton active={activeTab === 'ATTENDANCE'} onClick={() => setActiveTab('ATTENDANCE')} icon={CheckSquare} label={`Attendees (${attendees.length})`} />
        </div>
      </div>

      <div className="p-6 md:p-10 flex-1 bg-slate-50/30 dark:bg-transparent">
        
        {/* TAB: OVERVIEW */}
        {activeTab === 'OVERVIEW' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col items-center justify-center p-10 bg-white/60 dark:bg-slate-900/60 rounded-3xl border-2 border-dashed border-slate-300 dark:border-slate-700 relative shadow-sm">
              <div className="bg-white p-4 rounded-2xl shadow-xl">
                 <img src={meeting.qrCodeUrl} alt="Meeting QR" className="w-56 h-56 mix-blend-multiply dark:mix-blend-normal" />
              </div>
              <p className="mt-6 text-slate-600 dark:text-slate-300 font-bold text-lg">Secure Entry Protocol</p>
              <div className="absolute top-6 right-6 animate-pulse" title={isOffline ? "Offline Mode" : "System Online"}>
                 {isOffline ? <WifiOff size={24} className="text-amber-500" /> : <Wifi size={24} className="text-green-500" />}
              </div>
            </div>
            
            <div className="space-y-6">
              <h3 className="font-bold text-xl text-slate-800 dark:text-white flex items-center justify-between">
                  Multi-Mode Verification
                  {isOffline && <span className="text-xs bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-400 px-3 py-1 rounded-full flex items-center border border-amber-200 dark:border-amber-800 font-bold"><WifiOff size={12} className="mr-2"/> Offline Queue</span>}
              </h3>
              <div className="grid grid-cols-2 gap-5">
                  <button onClick={() => handleSimulateCheckIn('QR')} className="p-6 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-2xl hover:bg-blue-50 dark:hover:bg-slate-700/50 flex flex-col items-center text-center transition-all hover:scale-105 shadow-sm group">
                      <QrCode size={32} className="mb-3 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform"/>
                      <span className="text-sm font-bold text-slate-700 dark:text-slate-200">Scan QR</span>
                  </button>
                  <button onClick={() => handleSimulateCheckIn('NFC')} className="p-6 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-2xl hover:bg-indigo-50 dark:hover:bg-slate-700/50 flex flex-col items-center text-center transition-all hover:scale-105 shadow-sm group">
                      <Smartphone size={32} className="mb-3 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform"/>
                      <span className="text-sm font-bold text-slate-700 dark:text-slate-200">NFC Tap</span>
                  </button>
                  <button onClick={() => handleSimulateCheckIn('FACE')} className="p-6 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-2xl hover:bg-amber-50 dark:hover:bg-slate-700/50 flex flex-col items-center text-center transition-all hover:scale-105 shadow-sm group">
                      <ScanFace size={32} className="mb-3 text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform"/>
                      <span className="text-sm font-bold text-slate-700 dark:text-slate-200">Biometric</span>
                  </button>
                  <button onClick={() => handleSimulateCheckIn('GEO')} className="p-6 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-2xl hover:bg-green-50 dark:hover:bg-slate-700/50 flex flex-col items-center text-center transition-all hover:scale-105 shadow-sm group">
                      <MapPin size={32} className="mb-3 text-green-600 dark:text-green-400 group-hover:scale-110 transition-transform"/>
                      <span className="text-sm font-bold text-slate-700 dark:text-slate-200">Geofence</span>
                  </button>
              </div>

              {scanStatus !== 'IDLE' && (
                  <div className={`p-5 rounded-2xl flex items-center justify-center font-bold text-white transition-all shadow-lg ${scanStatus === 'SUCCESS' ? (isOffline ? 'bg-amber-500' : 'bg-green-500') : 'bg-blue-600'}`}>
                      {scanStatus === 'SCANNING' ? <Loader2 className="animate-spin mr-3" size={24}/> : <CheckCircle className="mr-3" size={24}/>}
                      <span className="text-lg">{scanStatus === 'SCANNING' ? 'Verifying Identity...' : (isOffline ? 'Saved to Offline Queue' : 'Access Granted')}</span>
                  </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: MINUTES */}
        {activeTab === 'MINUTES' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full animate-in fade-in slide-in-from-bottom-4">
            <div className="flex flex-col h-full">
               <div className="flex justify-between items-center mb-3">
                 <h3 className="font-bold text-lg text-slate-800 dark:text-slate-200">Transcript Stream</h3>
                 {isRecording && <span className="text-red-600 text-xs font-mono font-bold animate-pulse flex items-center"><div className="w-2 h-2 bg-red-600 rounded-full mr-2"></div> LIVE • {Math.floor(simulatedTime/60)}:{String(simulatedTime%60).padStart(2,'0')}</span>}
               </div>
               
               <div className="flex gap-3 mb-4">
                 <button 
                   onClick={handleSimulateRecording} 
                   className={`flex-1 py-3 px-4 rounded-xl font-bold flex items-center justify-center text-sm transition-all shadow-sm active:scale-95 ${isRecording ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 ring-2 ring-red-500/20' : 'bg-slate-800 text-white hover:bg-slate-700'}`}
                 >
                    <Mic size={18} className="mr-2" /> {isRecording ? 'Stop Stream' : 'Live Audio'}
                 </button>
                 <div className="flex-1 relative">
                   <input 
                      type="file" 
                      accept="audio/*" 
                      onChange={handleAudioFileUpload} 
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      disabled={isTranscribingFile}
                    />
                    <button 
                      className="w-full h-full py-3 px-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-blue-600 dark:text-blue-400 rounded-xl font-bold flex items-center justify-center text-sm hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors shadow-sm"
                      disabled={isTranscribingFile}
                    >
                      {isTranscribingFile ? <Loader2 className="animate-spin mr-2" size={18} /> : <FileAudio size={18} className="mr-2" />}
                      {isTranscribingFile ? 'Transcribing...' : 'Upload Audio'}
                    </button>
                 </div>
               </div>

               <textarea
                 value={transcript}
                 onChange={(e) => setTranscript(e.target.value)}
                 className="flex-1 w-full p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm font-mono leading-relaxed resize-none min-h-[350px] mb-4 dark:text-slate-300 shadow-inner focus:ring-2 focus:ring-blue-500/50 outline-none"
                 placeholder="Transcript text will appear here..."
               />
               
               <button onClick={handleGenerateMinutes} disabled={isGenerating} className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl font-bold flex items-center justify-center hover:shadow-lg hover:shadow-blue-500/30 transition-all disabled:opacity-70 active:scale-95">
                  {isGenerating ? <Loader2 className="animate-spin mr-2" /> : <><Wand2 className="mr-2" size={20}/> Generate AI Minutes</>}
               </button>
            </div>
            
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl p-8 overflow-auto max-h-[700px] shadow-sm">
               <div className="flex justify-between items-center mb-6">
                 <h3 className="font-bold text-slate-800 dark:text-slate-200 flex items-center text-lg"><Save size={20} className="mr-2 text-blue-600 dark:text-blue-400"/> Generated Minutes</h3>
                 <div className="flex gap-2">
                   {minutes && canEdit && (
                     <>
                        <button 
                          onClick={handleRedactMinutes}
                          className="text-xs px-3 py-2 rounded-xl flex items-center transition-colors bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold border border-slate-200 dark:border-slate-600"
                        >
                          <EyeOff size={14} className="mr-1.5"/> Redact
                        </button>
                        <button 
                          onClick={handleDistribute}
                          disabled={isDistributing || meeting.minutesPublished}
                          className={`text-xs px-3 py-2 rounded-xl flex items-center transition-colors font-bold ${
                            meeting.minutesPublished 
                              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 cursor-default border border-green-200 dark:border-green-800' 
                              : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                          }`}
                        >
                          {isDistributing ? <Loader2 size={14} className="animate-spin mr-1.5"/> : (meeting.minutesPublished ? <CheckCircle size={14} className="mr-1.5"/> : <Share2 size={14} className="mr-1.5"/>)}
                          {meeting.minutesPublished ? 'Published' : 'Distribute'}
                        </button>
                     </>
                   )}
                 </div>
               </div>
               
               {minutes ? (
                   <div className="space-y-6">
                       <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-200/50 dark:border-slate-700">
                           <h4 className="font-bold text-xs uppercase text-slate-500 dark:text-slate-400 mb-3 flex items-center tracking-wider"><Target size={14} className="mr-2"/> Executive Summary</h4>
                           <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-medium">{minutes.summary}</p>
                       </div>

                       <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-200/50 dark:border-slate-700">
                            <div className="flex justify-between items-center mb-3">
                                <h4 className="font-bold text-xs uppercase text-green-600 dark:text-green-400 flex items-center tracking-wider"><CheckCircle size={14} className="mr-2"/> Decisions</h4>
                                <button onClick={handleComplianceCheck} disabled={isCheckingCompliance} className="text-[10px] bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 px-3 py-1.5 rounded-lg border dark:border-slate-600 flex items-center font-bold shadow-sm transition-colors">
                                    {isCheckingCompliance ? <Loader2 size={10} className="animate-spin mr-1.5"/> : <ShieldAlert size={10} className="mr-1.5"/>} Check Policy
                                </button>
                            </div>
                            <ul className="space-y-3">
                                {minutes.decisions && minutes.decisions.length > 0 ? (
                                    minutes.decisions.map((d, i) => <li key={i} className="text-sm text-slate-700 dark:text-slate-300 flex items-start p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-100 dark:border-slate-700"><span className="mr-3 text-green-500 font-bold">✓</span> {d}</li>)
                                ) : <li className="text-xs text-slate-400 italic">No decisions recorded.</li>}
                            </ul>
                            
                            {/* Compliance Guardrails */}
                            {complianceIssues.length > 0 && (
                                <div className="mt-4 pt-4 border-t border-red-100 dark:border-red-900/50">
                                    <h5 className="text-xs font-bold text-red-600 dark:text-red-400 mb-3 flex items-center uppercase tracking-wider"><AlertTriangle size={12} className="mr-2"/> Policy Violations Detected</h5>
                                    <div className="space-y-2">
                                        {complianceIssues.map(issue => (
                                            <div key={issue.id} className="bg-red-50 dark:bg-red-900/20 p-3 rounded-xl text-xs border border-red-100 dark:border-red-800 flex items-start">
                                                <AlertTriangle size={14} className="text-red-500 mr-2 mt-0.5 flex-shrink-0"/>
                                                <div>
                                                   <div className="font-bold text-red-800 dark:text-red-300">{issue.policyReference}</div>
                                                   <div className="text-red-600 dark:text-red-400 mt-1">{issue.description}</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                       </div>
                   </div>
               ) : <div className="flex flex-col items-center justify-center py-20 text-slate-400"><FileText size={48} className="mb-4 opacity-20"/><p className="italic">No minutes generated yet.</p></div>}
            </div>
          </div>
        )}
        
        {/* TAB: APPROVALS */}
        {activeTab === 'APPROVALS' && (
            <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4">
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 p-8 rounded-3xl flex items-start shadow-sm">
                    <div className="bg-blue-100 dark:bg-blue-800 p-3 rounded-2xl mr-5 text-blue-600 dark:text-blue-300"><Fingerprint size={32} /></div>
                    <div>
                        <h3 className="text-xl font-bold text-blue-900 dark:text-blue-100">Cryptographic Signature Chain</h3>
                        <p className="text-sm text-blue-700 dark:text-blue-300 mt-2 leading-relaxed">
                            This meeting requires a multi-stage digital approval. Signatures are hashed (SHA-256) and stored immutably in the audit log.
                        </p>
                    </div>
                </div>

                <div className="space-y-6 relative before:absolute before:left-[19px] before:top-5 before:bottom-5 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-700">
                    {approvalChain.length > 0 ? approvalChain.map((step, index) => {
                        const isCurrentStep = step.status === 'PENDING' && (index === 0 || approvalChain[index - 1].status === 'APPROVED');
                        const canSignDemo = isCurrentStep && (CURRENT_USER.role === 'ADMIN' || CURRENT_USER.role === step.roleRequired);

                        return (
                            <div key={step.stepId} className="relative pl-12">
                                <div className={`absolute left-0 top-0 w-10 h-10 rounded-full border-4 flex items-center justify-center bg-white dark:bg-slate-800 transition-colors z-10 ${step.status === 'APPROVED' ? 'border-green-500 text-green-500' : isCurrentStep ? 'border-blue-500 text-blue-500 animate-pulse' : 'border-slate-300 dark:border-slate-600 text-slate-300'}`}>
                                   {step.status === 'APPROVED' ? <CheckCircle size={18} fill="currentColor" className="text-white"/> : <div className="w-2.5 h-2.5 bg-current rounded-full"/>}
                                </div>
                                <div className={`p-6 rounded-3xl border shadow-sm transition-all ${step.status === 'APPROVED' ? 'bg-green-50/50 dark:bg-green-900/10 border-green-200 dark:border-green-900' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h4 className="font-bold text-slate-900 dark:text-white text-lg">{step.label}</h4>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-widest font-bold mt-1">Required: {step.roleRequired}</p>
                                        </div>
                                        {step.status === 'APPROVED' ? (
                                            <div className="text-right">
                                                <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-3 py-1 rounded-full text-xs font-bold flex items-center mb-1 border border-green-200 dark:border-green-800 shadow-sm">
                                                    <CheckCircle size={12} className="mr-1.5"/> Signed
                                                </span>
                                                <div className="text-[10px] text-green-800 dark:text-green-300 font-mono mt-1">
                                                    {new Date(step.timestamp!).toLocaleString()}
                                                </div>
                                            </div>
                                        ) : (
                                            <span className="bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-3 py-1 rounded-full text-xs font-bold border border-slate-200 dark:border-slate-600">Pending</span>
                                        )}
                                    </div>

                                    {step.status === 'APPROVED' && (
                                        <div className="mt-4 pt-4 border-t border-green-200/50 dark:border-green-800/50 text-xs text-green-800 dark:text-green-300">
                                            <p className="font-medium">Signed by: <strong>{step.signedByName}</strong> (ID: {step.signedBy})</p>
                                            <div className="flex items-center mt-2 bg-white/50 dark:bg-black/20 p-2 rounded-lg font-mono text-[10px] text-green-700 dark:text-green-400 border border-green-100 dark:border-green-900/50">
                                               <Lock size={10} className="mr-2 flex-shrink-0"/>
                                               <span className="truncate" title={step.signatureHash}>Hash: {step.signatureHash}</span>
                                            </div>
                                        </div>
                                    )}

                                    {canSignDemo && (
                                        <div className="mt-5">
                                            <button 
                                                onClick={() => handleDigitalSign(step.stepId)}
                                                disabled={isSigning}
                                                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl text-sm font-bold flex items-center transition-all shadow-lg hover:shadow-blue-500/30 active:scale-95"
                                            >
                                                {isSigning ? <Loader2 className="animate-spin mr-2" size={18}/> : <PenTool className="mr-2" size={18}/>}
                                                Sign Digitally
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    }) : (
                        <div className="text-center p-8 text-slate-500">No approval workflow.</div>
                    )}
                </div>
            </div>
        )}

        {/* TAB: DOCS */}
        {activeTab === 'DOCS' && (
          <div className="animate-in fade-in slide-in-from-bottom-4">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center">
                 <FolderOpen className="mr-2 text-blue-600 dark:text-blue-400"/> Meeting Documents
              </h3>
              {canEdit && (
                <div className="relative">
                  <input type="file" id="mtgUpload" className="hidden" onChange={handleFileUpload} disabled={isUploading} />
                  <label htmlFor="mtgUpload" className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center cursor-pointer transition-colors shadow-lg hover:shadow-blue-500/30 active:scale-95">
                     {isUploading ? <Loader2 className="animate-spin mr-2" size={16}/> : <UploadCloud className="mr-2" size={16}/>}
                     Upload Document
                  </label>
                </div>
              )}
            </div>
            
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
               {attachments.length > 0 ? (
                 <div className="overflow-x-auto">
                   <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                     <thead className="bg-slate-50 dark:bg-slate-900/50">
                       <tr>
                         <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">File Details</th>
                         <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Type</th>
                         <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Uploaded By</th>
                         <th className="px-6 py-4 text-right text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Action</th>
                       </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                       {attachments.map((att) => (
                         <tr key={att.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                            <td className="px-6 py-4">
                               <div className="flex items-center">
                                  <div className="bg-blue-50 dark:bg-blue-900/20 p-2 rounded-lg mr-3 text-blue-600 dark:text-blue-400">
                                     <File size={20} />
                                  </div>
                                  <div>
                                     <p className="text-sm font-bold text-slate-900 dark:text-white">{att.name}</p>
                                     <p className="text-xs text-slate-400">{new Date(att.timestamp).toLocaleDateString()}</p>
                                  </div>
                               </div>
                            </td>
                            <td className="px-6 py-4">
                               <span className="px-2 py-1 bg-slate-100 dark:bg-slate-700 rounded text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                                  {att.type.split('/')[1] || 'FILE'}
                               </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">
                              {allUsers.find(u => u.id === att.uploadedBy)?.name || att.uploadedBy}
                            </td>
                            <td className="px-6 py-4 text-right">
                               <a 
                                 href={att.url} 
                                 download 
                                 className="inline-flex items-center justify-center px-3 py-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg text-sm font-medium transition-colors"
                               >
                                  <Download size={16} className="mr-1.5"/> Download
                               </a>
                            </td>
                         </tr>
                       ))}
                     </tbody>
                   </table>
                 </div>
               ) : (
                 <div className="p-16 text-center text-slate-400 dark:text-slate-500 flex flex-col items-center">
                    <FolderOpen size={48} className="mb-4 opacity-20"/>
                    <p className="text-lg font-medium">No documents attached.</p>
                    <p className="text-sm opacity-70">Upload reports, presentations, or briefs here.</p>
                 </div>
               )}
            </div>
          </div>
        )}

        {/* TAB: HISTORY */}
        {activeTab === 'HISTORY' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 max-w-4xl mx-auto">
             <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-8">
                <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-8 flex items-center">
                   <History className="mr-3 text-slate-500"/> Audit Trail & Version History
                </h3>
                
                <div className="relative border-l-2 border-slate-200 dark:border-slate-700 ml-4 space-y-10 pb-2">
                   {/* Current State */}
                   <div className="relative pl-10">
                      <div className="absolute -left-[9px] top-1 w-5 h-5 rounded-full bg-blue-600 ring-4 ring-white dark:ring-slate-800 shadow-sm"></div>
                      <div className="bg-slate-50 dark:bg-slate-700/30 p-4 rounded-xl border border-slate-100 dark:border-slate-700/50">
                          <p className="text-sm font-bold text-slate-900 dark:text-white">Current State</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-2">
                             Status: <span className={`font-bold ${meeting.status === 'LIVE' ? 'text-red-500' : 'text-slate-700 dark:text-slate-300'}`}>{meeting.status}</span>
                          </p>
                          <div className="text-[10px] font-mono text-slate-400 flex items-center">
                             <Lock size={10} className="mr-1"/> HASH: {Math.random().toString(36).substring(7)}... (Live)
                          </div>
                      </div>
                   </div>

                   {/* History Items */}
                   {meeting.minuteHistory && meeting.minuteHistory.length > 0 ? (
                      meeting.minuteHistory.map((version) => (
                        <div key={version.versionId} className="relative pl-10">
                           <div className="absolute -left-[9px] top-1 w-5 h-5 rounded-full bg-slate-300 dark:bg-slate-600 ring-4 ring-white dark:ring-slate-800"></div>
                           <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-2">
                              <div>
                                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{version.changeNote || 'Minutes Updated'}</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                   Modified by <span className="font-medium text-slate-700 dark:text-slate-300">{allUsers.find(u => u.id === version.editorId)?.name || version.editorId}</span>
                                </p>
                              </div>
                              <span className="text-xs font-mono text-slate-400 bg-slate-100 dark:bg-slate-900 px-2 py-1 rounded">{new Date(version.timestamp).toLocaleString()}</span>
                           </div>
                        </div>
                      ))
                   ) : (
                     <div className="relative pl-10">
                        <div className="absolute -left-[9px] top-1 w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 ring-4 ring-white dark:ring-slate-800"></div>
                        <p className="text-sm text-slate-500 italic">No historical changes recorded.</p>
                     </div>
                   )}
                   
                   {/* Creation */}
                   <div className="relative pl-10">
                      <div className="absolute -left-[9px] top-1 w-5 h-5 rounded-full bg-green-500 ring-4 ring-white dark:ring-slate-800 shadow-sm"></div>
                      <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">Meeting Created</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                             Organized by {allUsers.find(u => u.id === meeting.organizerId)?.name || 'System'}.
                          </p>
                          <p className="text-xs text-slate-400 mt-2 font-mono">{new Date(meeting.date + 'T' + meeting.startTime).toLocaleString()}</p>
                      </div>
                   </div>
                </div>
             </div>
          </div>
        )}

        {/* TAB: ATTENDANCE */}
        {activeTab === 'ATTENDANCE' && (
          <div className="animate-in fade-in slide-in-from-bottom-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
               {/* Stats Card */}
               <div className="md:col-span-1 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-3xl p-8 text-white shadow-xl flex flex-col justify-center relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                     <Users size={120} />
                  </div>
                  <div className="relative z-10">
                      <h3 className="font-bold text-lg flex items-center mb-6"><Users className="mr-2"/> Attendance</h3>
                      <div className="text-5xl font-bold mb-2">{attendees.length}<span className="text-2xl opacity-60">/{meeting.attendees.length}</span></div>
                      <p className="text-blue-200 text-sm font-medium mb-6">Participants Present</p>
                      
                      <div className="w-full bg-black/20 rounded-full h-3 mb-2 overflow-hidden">
                         <div className="bg-green-400 h-full rounded-full transition-all duration-1000 ease-out" style={{ width: `${(attendees.length / (meeting.attendees.length || 1)) * 100}%` }}></div>
                      </div>
                      <p className="text-[10px] text-blue-200 opacity-80 mt-1">Real-time check-in percentage</p>
                  </div>
               </div>

               {/* Attendee List */}
               <div className="md:col-span-2 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col">
                  <div className="p-6 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 flex justify-between items-center">
                     <h4 className="font-bold text-slate-800 dark:text-white">Invited Participants</h4>
                     <button className="text-xs text-blue-600 dark:text-blue-400 font-bold hover:underline">Export List</button>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-700/50 overflow-y-auto max-h-[500px]">
                     {meeting.attendees.map(userId => {
                        const user = allUsers.find(u => u.id === userId);
                        const record = attendees.find(a => a.userId === userId);
                        const isPresent = !!record;
                        
                        return (
                           <div key={userId} className="p-5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                              <div className="flex items-center">
                                 <div className="relative mr-4">
                                    <img src={user?.avatar || `https://ui-avatars.com/api/?name=${userId}`} alt="Avatar" className="w-12 h-12 rounded-full object-cover border-2 border-slate-100 dark:border-slate-600 shadow-sm"/>
                                    <div className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-800 ${isPresent ? 'bg-green-500' : 'bg-slate-300 dark:bg-slate-600'}`}></div>
                                 </div>
                                 <div>
                                    <p className="font-bold text-sm text-slate-900 dark:text-white">{user?.name || 'Unknown User'}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{user?.role} • {user?.department}</p>
                                 </div>
                              </div>
                              
                              <div>
                                 {isPresent ? (
                                    <div className="text-right">
                                       <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 border border-green-200 dark:border-green-800 shadow-sm">
                                          <CheckCircle size={12} className="mr-1.5"/> {record.status}
                                       </span>
                                       <p className="text-[10px] text-slate-400 mt-1.5 font-mono">
                                          {new Date(record.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} via {record.method}
                                       </p>
                                    </div>
                                 ) : (
                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400 border border-slate-200 dark:border-slate-600">
                                       Pending
                                    </span>
                                 )}
                              </div>
                           </div>
                        );
                     })}
                  </div>
               </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};