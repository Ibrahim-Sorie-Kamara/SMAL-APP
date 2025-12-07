import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { Meeting, ActionItem, AttendanceRecord } from '../types';
import { ArrowUpRight, Clock, CheckCircle2, AlertCircle, TrendingUp, AlertTriangle, DollarSign } from 'lucide-react';

interface DashboardProps {
  meetings: Meeting[];
  actions: ActionItem[];
  attendance: AttendanceRecord[];
}

const StatCard = ({ title, value, subtext, icon: Icon, color }: any) => (
  <div className="glass-panel p-6 rounded-3xl flex items-start justify-between min-w-[260px] md:min-w-0 snap-center interactive-glow group cursor-default shadow-lg">
    <div>
      <p className="text-slate-500 dark:text-slate-400 text-sm font-semibold uppercase tracking-wide">{title}</p>
      <h3 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mt-3 glow-text">{value}</h3>
      <p className={`text-xs mt-3 flex items-center font-bold ${color}`}>
        <ArrowUpRight size={14} className="mr-1" />
        {subtext}
      </p>
    </div>
    <div className={`p-4 rounded-2xl bg-white/60 dark:bg-white/5 backdrop-blur-md group-hover:scale-110 transition-transform shadow-inner border border-white/40 dark:border-white/5`}>
      <Icon size={28} className={color} />
    </div>
  </div>
);

export const Dashboard: React.FC<DashboardProps> = ({ meetings, actions, attendance }) => {
  
  const pendingActions = actions.filter(a => a.status !== 'COMPLETED').length;
  const totalMeetings = meetings.length;
  
  // Calculate fake stats
  const totalCost = meetings.reduce((sum, m) => sum + (m.currentCost || 0), 0);
  
  const attendanceData = [
    { name: 'Fin', present: 95, absent: 5 },
    { name: 'Hlt', present: 88, absent: 12 },
    { name: 'Edu', present: 92, absent: 8 },
    { name: 'Inf', present: 85, absent: 15 },
    { name: 'Tec', present: 98, absent: 2 },
  ];

  const actionStatusData = [
    { name: 'Completed', value: actions.filter(a => a.status === 'COMPLETED').length, color: '#22c55e' },
    { name: 'In Progress', value: actions.filter(a => a.status === 'IN_PROGRESS').length, color: '#3b82f6' },
    { name: 'New', value: actions.filter(a => a.status === 'NEW').length, color: '#f59e0b' },
    { name: 'Overdue', value: 2, color: '#ef4444' }, 
  ];

  const predictiveData = [
    { month: 'Jul', efficiency: 78 },
    { month: 'Aug', efficiency: 82 },
    { month: 'Sep', efficiency: 85 },
    { month: 'Oct', efficiency: 81 },
    { month: 'Nov', efficiency: 88 },
    { month: 'Dec', efficiency: 92 },
  ];

  return (
    <div className="space-y-8">
      {/* Mobile: Horizontal Scrollable Stats, Desktop: Grid */}
      <div className="flex md:grid md:grid-cols-2 lg:grid-cols-4 gap-6 overflow-x-auto pb-4 md:pb-0 -mx-4 px-4 md:mx-0 md:px-0 snap-x snap-mandatory no-scrollbar">
        <StatCard title="Fiscal Spend" value={`$${totalCost.toLocaleString()}`} subtext="Meetings YTD" icon={DollarSign} color="text-green-600 dark:text-green-400" />
        <StatCard title="Total Meetings" value={totalMeetings} subtext="+12% vs avg" icon={Clock} color="text-blue-600 dark:text-blue-400" />
        <StatCard title="Pending Actions" value={pendingActions} subtext="Critical Load" icon={AlertCircle} color="text-amber-600 dark:text-amber-400" />
        <StatCard title="AI Efficiency" value="8.4" subtext="Improving" icon={TrendingUp} color="text-cyan-600 dark:text-cyan-400" />
      </div>

      {/* AI Insights Banner */}
      <div className="relative overflow-hidden rounded-3xl p-0.5 interactive-glow shadow-xl">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-cyan-500 opacity-10 dark:opacity-30 animate-pulse-slow"></div>
        <div className="glass-panel bg-white/60 dark:bg-slate-900/60 rounded-[22px] p-6 flex items-start space-x-5 relative z-10">
          <div className="p-3 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-2xl flex-shrink-0 text-white shadow-lg shadow-blue-500/30"><TrendingUp size={28} /></div>
          <div>
            <h3 className="font-bold text-lg md:text-xl text-slate-800 dark:text-white">Predictive Intelligence</h3>
            <p className="text-slate-600 dark:text-slate-300 text-sm md:text-base mt-2 leading-relaxed">
              The <strong>Infrastructure Dept</strong> is projected to miss 3 deadlines. 
              <span className="block mt-1 opacity-80 text-xs uppercase font-bold text-blue-600 dark:text-blue-300 tracking-wider">Recommended: Schedule sync.</span>
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Department Performance */}
        <div className="glass-panel p-6 rounded-3xl interactive-glow">
          <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-6">Dept. Compliance</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.2)" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={12} stroke="#94a3b8" />
                <YAxis axisLine={false} tickLine={false} fontSize={12} stroke="#94a3b8" />
                <Tooltip 
                  cursor={{ fill: 'rgba(255,255,255,0.1)' }} 
                  contentStyle={{ backgroundColor: 'rgba(30, 41, 59, 0.8)', backdropFilter: 'blur(12px)', borderColor: 'rgba(255,255,255,0.1)', color: '#f8fafc', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0,0,0,0.3)' }}
                />
                <Bar dataKey="present" fill="url(#colorBar)" radius={[6, 6, 0, 0]} />
                <defs>
                  <linearGradient id="colorBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.9}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.5}/>
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Predictive Efficiency */}
        <div className="glass-panel p-6 rounded-3xl interactive-glow">
          <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-6">Efficiency Forecast</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={predictiveData}>
                 <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.2)" />
                 <XAxis dataKey="month" axisLine={false} tickLine={false} fontSize={12} stroke="#94a3b8" />
                 <YAxis axisLine={false} tickLine={false} fontSize={12} domain={[60, 100]} stroke="#94a3b8" />
                 <Tooltip contentStyle={{ backgroundColor: 'rgba(30, 41, 59, 0.8)', backdropFilter: 'blur(12px)', borderColor: 'rgba(255,255,255,0.1)', color: '#f8fafc', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0,0,0,0.3)' }} />
                 <Line type="monotone" dataKey="efficiency" stroke="#06b6d4" strokeWidth={4} dot={{ r: 5, fill: '#06b6d4', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 9, stroke: '#fff', strokeWidth: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         <div className="glass-panel p-6 rounded-3xl lg:col-span-1 interactive-glow">
             <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-6">Task Health</h3>
             <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={actionStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={6}
                    dataKey="value"
                    stroke="none"
                    cornerRadius={6}
                  >
                    {actionStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="rgba(255,255,255,0.1)" strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(30, 41, 59, 0.8)', backdropFilter: 'blur(12px)', borderColor: 'rgba(255,255,255,0.1)', color: '#f8fafc', borderRadius: '16px' }} />
                </PieChart>
              </ResponsiveContainer>
             </div>
             <div className="space-y-3 mt-4">
                {actionStatusData.map(item => (
                  <div key={item.name} className="flex justify-between text-sm">
                    <span className="flex items-center text-slate-600 dark:text-slate-300 font-medium">
                      <div className="w-3 h-3 rounded-full mr-3 shadow-[0_0_8px_currentColor]" style={{ backgroundColor: item.color, color: item.color }} />
                      {item.name}
                    </span>
                    <span className="font-bold text-slate-800 dark:text-white">{item.value}</span>
                  </div>
                ))}
             </div>
         </div>

         <div className="glass-panel rounded-3xl lg:col-span-2 overflow-hidden interactive-glow">
             <div className="px-8 py-5 border-b border-slate-200/50 dark:border-white/10 flex justify-between items-center bg-white/40 dark:bg-black/10">
                <h3 className="font-bold text-lg text-slate-800 dark:text-white">Bottleneck Alerts</h3>
                <span className="text-xs bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300 px-3 py-1.5 rounded-full font-bold border border-red-200 dark:border-red-500/30">2 Critical</span>
             </div>
             <div className="divide-y divide-slate-100 dark:divide-white/10">
                <div className="p-6 flex items-start space-x-5 hover:bg-white/30 dark:hover:bg-white/5 transition-colors">
                   <div className="bg-red-100 dark:bg-red-900/40 p-3 rounded-2xl text-red-600 dark:text-red-400 flex-shrink-0 shadow-[0_0_15px_rgba(239,68,68,0.3)]"><AlertTriangle size={24} /></div>
                   <div>
                      <h4 className="text-base font-bold text-slate-900 dark:text-white">Procurement Delayed</h4>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">4 Action Items pending &gt; 14 days. Project Alpha delayed by 3 weeks.</p>
                   </div>
                </div>
                <div className="p-6 flex items-start space-x-5 hover:bg-white/30 dark:hover:bg-white/5 transition-colors">
                   <div className="bg-amber-100 dark:bg-amber-900/40 p-3 rounded-2xl text-amber-600 dark:text-amber-400 flex-shrink-0 shadow-[0_0_15px_rgba(245,158,11,0.3)]"><Clock size={24} /></div>
                   <div>
                      <h4 className="text-base font-bold text-slate-900 dark:text-white">Meeting Overruns</h4>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">Staff Briefings consistently run 20 mins late.</p>
                   </div>
                </div>
             </div>
         </div>
      </div>
    </div>
  );
};