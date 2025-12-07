import React, { useState } from 'react';
import { UploadCloud, FileAudio, FileText, CheckCircle, Loader2, Play, Wand2, Download } from 'lucide-react';
import { transcribeAudio, generateMeetingMinutes } from '../services/geminiService';
import { MeetingMinutes } from '../types';

export const AiTranscriber = () => {
  const [file, setFile] = useState<File | null>(null);
  const [transcript, setTranscript] = useState('');
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [minutes, setMinutes] = useState<MeetingMinutes | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setTranscript('');
      setMinutes(null);
    }
  };

  const handleTranscribe = async () => {
    if (!file) return;
    setIsTranscribing(true);
    try {
      const text = await transcribeAudio(file);
      setTranscript(text);
    } catch (e) {
      alert("Transcription failed.");
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleAnalyze = async () => {
    if (!transcript) return;
    setIsAnalyzing(true);
    try {
      const result = await generateMeetingMinutes(transcript);
      setMinutes(result);
    } catch (e) {
      alert("Analysis failed.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-gradient-to-r from-indigo-900 to-blue-900 rounded-xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center mb-2">
            <Wand2 className="mr-3 text-cyan-300" size={32} />
            <h2 className="text-3xl font-bold">AI Audio Transcriber</h2>
          </div>
          <p className="text-blue-100 max-w-xl text-lg">
            Upload recordings of offline meetings, interviews, or dictations. 
            Gemini 2.5 Flash will transcribe audio and extract key minutes instantly.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload & Transcribe Section */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4 flex items-center">
              <FileAudio className="mr-2 text-blue-600 dark:text-blue-400"/> 1. Upload Audio
            </h3>
            
            <div className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl p-8 text-center hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors relative">
              <input 
                type="file" 
                accept="audio/*" 
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              {file ? (
                <div className="flex flex-col items-center text-blue-600 dark:text-blue-400">
                  <FileAudio size={48} className="mb-2"/>
                  <p className="font-bold">{file.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
              ) : (
                <div className="flex flex-col items-center text-slate-400 dark:text-slate-500">
                  <UploadCloud size={48} className="mb-2"/>
                  <p className="font-medium text-slate-600 dark:text-slate-300">Click or Drag audio file here</p>
                  <p className="text-xs mt-1">MP3, WAV, M4A supported</p>
                </div>
              )}
            </div>

            <button 
              onClick={handleTranscribe}
              disabled={!file || isTranscribing}
              className="w-full mt-4 bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:bg-blue-300 dark:disabled:bg-blue-900 flex justify-center items-center transition-colors shadow-sm"
            >
              {isTranscribing ? (
                <><Loader2 className="animate-spin mr-2"/> Transcribing...</>
              ) : (
                <><Play className="mr-2" size={18}/> Start Transcription</>
              )}
            </button>
          </div>

          {transcript && (
             <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col h-[400px]">
                <div className="flex justify-between items-center mb-4">
                   <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center">
                     <FileText className="mr-2 text-blue-600 dark:text-blue-400"/> 2. Review Transcript
                   </h3>
                   <button 
                     onClick={() => navigator.clipboard.writeText(transcript)}
                     className="text-xs text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
                   >
                     Copy Text
                   </button>
                </div>
                <textarea 
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  className="flex-1 w-full p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-mono leading-relaxed resize-none focus:ring-2 focus:ring-blue-500 outline-none dark:text-slate-300"
                />
                <button 
                  onClick={handleAnalyze}
                  disabled={isAnalyzing}
                  className="w-full mt-4 bg-indigo-600 text-white py-3 rounded-lg font-medium hover:bg-indigo-700 disabled:bg-indigo-300 dark:disabled:bg-indigo-900 flex justify-center items-center transition-colors shadow-sm"
                >
                   {isAnalyzing ? (
                     <><Loader2 className="animate-spin mr-2"/> Analyzing with AI...</>
                   ) : (
                     <><Wand2 className="mr-2" size={18}/> Generate Minutes & Actions</>
                   )}
                </button>
             </div>
          )}
        </div>

        {/* Results Section */}
        <div className="bg-slate-50 dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-inner min-h-[500px]">
           <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4 flex items-center">
             <CheckCircle className="mr-2 text-green-600 dark:text-green-400"/> 3. AI Summary
           </h3>
           
           {minutes ? (
             <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                   <h4 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Executive Summary</h4>
                   <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{minutes.summary}</p>
                </div>

                <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                   <h4 className="text-xs font-bold text-blue-500 dark:text-blue-400 uppercase tracking-wider mb-2">Decisions & Resolutions</h4>
                   <ul className="space-y-2">
                      {minutes.decisions.concat(minutes.resolutions).map((item, i) => (
                         <li key={i} className="flex items-start text-sm dark:text-slate-300">
                            <span className="mr-2 text-green-500 font-bold">✓</span> {item}
                         </li>
                      ))}
                   </ul>
                </div>

                <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                   <h4 className="text-xs font-bold text-red-500 dark:text-red-400 uppercase tracking-wider mb-2">Action Items</h4>
                   <ul className="space-y-3">
                      {minutes.actionItems.map((action, i) => (
                         <li key={i} className="flex items-start bg-slate-50 dark:bg-slate-900 p-3 rounded-lg text-sm border border-slate-100 dark:border-slate-700">
                            <div className="flex-1">
                               <p className="font-medium text-slate-800 dark:text-slate-200">{action.description}</p>
                               <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Assignee: {action.assigneeId} • Due: {action.deadline}</p>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded text-slate-600 dark:text-slate-300">
                               {action.priority}
                            </span>
                         </li>
                      ))}
                   </ul>
                </div>

                <button className="w-full py-3 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg font-medium flex items-center justify-center transition-colors">
                   <Download size={18} className="mr-2"/> Export as PDF Report
                </button>
             </div>
           ) : (
             <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 opacity-60">
                <FileText size={64} className="mb-4"/>
                <p className="text-center max-w-xs">Transcribe audio and run AI analysis to see structured minutes here.</p>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};