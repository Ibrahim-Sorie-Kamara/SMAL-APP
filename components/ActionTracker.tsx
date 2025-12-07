
import React from 'react';
import { ActionItem } from '../types';
import { sendActionReminder } from '../services/mockFirebase';
import { AlertCircle, Clock, CheckCircle, Paperclip, Bell } from 'lucide-react';

interface ActionTrackerProps {
  actions: ActionItem[];
}

export const ActionTracker: React.FC<ActionTrackerProps> = ({ actions }) => {
  const columns = [
    { id: 'NEW', label: 'To Do', color: 'bg-slate-100', border: 'border-slate-200' },
    { id: 'IN_PROGRESS', label: 'In Progress', color: 'bg-blue-50', border: 'border-blue-100' },
    { id: 'REVIEW', label: 'Review', color: 'bg-amber-50', border: 'border-amber-100' },
    { id: 'COMPLETED', label: 'Done', color: 'bg-green-50', border: 'border-green-100' }
  ];

  const handleRemind = async (e: React.MouseEvent, actionId: string) => {
    e.stopPropagation();
    await sendActionReminder(actionId, 'current_user_id'); // In real app, pass context
    alert("Reminder sent to assignee.");
  };

  return (
    <div className="flex h-full gap-4 md:gap-6 overflow-x-auto pb-6 snap-x snap-mandatory px-4 md:px-0 no-scrollbar">
      {columns.map(col => {
        const colActions = actions.filter(a => a.status === col.id);
        return (
          <div key={col.id} className="flex-none w-[85vw] md:w-80 bg-slate-50 rounded-xl border border-slate-200 flex flex-col max-h-[calc(100vh-180px)] snap-center shadow-sm">
            <div className={`p-4 font-semibold text-slate-700 border-b ${col.border} flex justify-between ${col.color} rounded-t-xl`}>
              <span>{col.label}</span>
              <span className="bg-white px-2 py-0.5 rounded text-xs border border-slate-200 shadow-sm">{colActions.length}</span>
            </div>
            <div className="p-3 space-y-3 overflow-y-auto flex-1">
              {colActions.length === 0 && (
                <div className="text-center py-8 text-slate-400 text-sm italic">No items</div>
              )}
              {colActions.map(action => (
                <div key={action.id} className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-shadow cursor-grab active:cursor-grabbing relative group">
                  <div className="flex justify-between items-start mb-2">
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                      action.priority === 'HIGH' ? 'bg-red-50 text-red-600 border border-red-100' : 
                      action.priority === 'MEDIUM' ? 'bg-amber-50 text-amber-600 border border-amber-100' : 
                      'bg-blue-50 text-blue-600 border border-blue-100'
                    }`}>
                      {action.priority}
                    </span>
                    <span className="text-[10px] text-slate-400 flex items-center bg-slate-50 px-1.5 py-0.5 rounded">
                      <Clock size={10} className="mr-1"/> {action.deadline}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-800 leading-snug mb-3">
                    {action.description}
                  </p>
                  
                  {action.attachments && action.attachments.length > 0 && (
                     <div className="mb-3 flex flex-wrap gap-2">
                        {action.attachments.map(att => (
                           <span key={att.id} className="text-[10px] bg-slate-100 border border-slate-200 px-2 py-1 rounded-md text-slate-600 flex items-center max-w-full truncate">
                              <Paperclip size={10} className="mr-1 flex-shrink-0"/> {att.name}
                           </span>
                        ))}
                     </div>
                  )}

                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
                     <div className="flex items-center text-xs text-slate-500">
                       <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold mr-2 text-slate-600 border border-white shadow-sm">
                         {action.assigneeId.slice(0,2).toUpperCase()}
                       </div>
                       {action.assigneeId === 'u1' ? 'Minister' : 'Director'}
                     </div>
                     
                     {action.status !== 'COMPLETED' && (
                       <button 
                         onClick={(e) => handleRemind(e, action.id)}
                         className="p-1.5 text-slate-300 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
                         title="Nudge Assignee"
                       >
                         <Bell size={14} />
                       </button>
                     )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  );
};
