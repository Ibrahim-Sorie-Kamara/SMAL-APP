import React, { useState } from 'react';
import { User } from '../types';
import { Save, Loader2, User as UserIcon, Building, Link as LinkIcon, AlertCircle, CheckCircle, Camera, Upload, Moon, Sun } from 'lucide-react';
import { uploadFile } from '../services/mockFirebase';

interface ProfileSettingsProps {
  user: User;
  onUpdateProfile: (updates: Partial<User>) => Promise<void>;
  currentTheme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const ProfileSettings: React.FC<ProfileSettingsProps> = ({ user, onUpdateProfile, currentTheme, onToggleTheme }) => {
  const [name, setName] = useState(user.name);
  const [department, setDepartment] = useState(user.department);
  const [avatar, setAvatar] = useState(user.avatar);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage(null);

    try {
      await onUpdateProfile({ name, department, avatar });
      setMessage({ type: 'success', text: 'Profile updated successfully.' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to update profile. Please try again.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setIsUploading(true);
      try {
        const file = e.target.files[0];
        const uploaded = await uploadFile(file, user.id);
        setAvatar(uploaded.url);
      } catch (err) {
        setMessage({ type: 'error', text: 'Failed to upload image.' });
      } finally {
        setIsUploading(false);
      }
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      
      {/* Theme Card */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-[0_0_15px_rgba(0,0,0,0.05)] dark:shadow-[0_0_15px_rgba(0,0,0,0.3)] border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="p-6 flex justify-between items-center">
           <div>
             <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center">
               {currentTheme === 'dark' ? <Moon size={20} className="mr-2 text-indigo-400"/> : <Sun size={20} className="mr-2 text-amber-500"/>}
               Appearance
             </h3>
             <p className="text-sm text-slate-500 dark:text-slate-400">Toggle between Light and Dark mode.</p>
           </div>
           
           <button 
             onClick={onToggleTheme}
             className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${currentTheme === 'dark' ? 'bg-blue-600' : 'bg-slate-200'}`}
           >
             <span className={`inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition-transform ${currentTheme === 'dark' ? 'translate-x-7' : 'translate-x-1'}`} />
           </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-[0_0_15px_rgba(0,0,0,0.05)] dark:shadow-[0_0_15px_rgba(0,0,0,0.3)] border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
          <h2 className="text-xl font-bold text-slate-800 dark:text-white">Profile Management</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Update your official government profile details.</p>
        </div>
        
        <div className="p-6">
          {message && (
            <div className={`mb-6 p-4 rounded-lg flex items-center ${
              message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800' : 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800'
            }`}>
              {message.type === 'success' ? <CheckCircle size={18} className="mr-2" /> : <AlertCircle size={18} className="mr-2" />}
              {message.text}
            </div>
          )}

          <div className="flex flex-col md:flex-row gap-8 mb-8 items-center md:items-start">
             <div className="flex flex-col items-center space-y-3 relative">
                <div className="relative group">
                  <img 
                    src={avatar} 
                    alt="Avatar Preview" 
                    className="w-32 h-32 rounded-full border-4 border-slate-100 dark:border-slate-700 shadow-md object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).src = 'https://ui-avatars.com/api/?name=User&background=random' }}
                  />
                  {/* Overlay for upload */}
                  <label 
                    htmlFor="avatar-upload" 
                    className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity text-white font-medium"
                  >
                     {isUploading ? <Loader2 className="animate-spin" /> : <Camera size={24} />}
                  </label>
                  <input 
                    id="avatar-upload" 
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={handleImageUpload}
                    disabled={isUploading}
                  />
                </div>
                
                <div className="flex flex-col items-center">
                   <label 
                     htmlFor="avatar-upload"
                     className="text-xs text-blue-600 dark:text-blue-400 font-bold hover:underline cursor-pointer flex items-center"
                   >
                     <Upload size={12} className="mr-1" /> Change Picture
                   </label>
                   <span className="text-[10px] text-slate-400 mt-1">JPG, PNG (Max 5MB)</span>
                </div>
             </div>
             
             <div className="flex-1 w-full">
               <form onSubmit={handleSubmit} className="space-y-5">
                 <div>
                   <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                   <div className="relative">
                     <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                       <UserIcon size={18} className="text-slate-400" />
                     </div>
                     <input
                       type="text"
                       value={name}
                       onChange={(e) => setName(e.target.value)}
                       required
                       className="pl-10 block w-full rounded-lg border-slate-300 dark:border-slate-600 border p-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all dark:bg-slate-700 dark:text-white"
                     />
                   </div>
                 </div>

                 <div>
                   <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Department</label>
                   <div className="relative">
                     <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                       <Building size={18} className="text-slate-400" />
                     </div>
                     <input
                       type="text"
                       value={department}
                       onChange={(e) => setDepartment(e.target.value)}
                       required
                       className="pl-10 block w-full rounded-lg border-slate-300 dark:border-slate-600 border p-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all dark:bg-slate-700 dark:text-white"
                     />
                   </div>
                 </div>

                 <div>
                   <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Avatar URL (Optional)</label>
                   <div className="relative">
                     <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                       <LinkIcon size={18} className="text-slate-400" />
                     </div>
                     <input
                       type="url"
                       value={avatar}
                       onChange={(e) => setAvatar(e.target.value)}
                       className="pl-10 block w-full rounded-lg border-slate-300 dark:border-slate-600 border p-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all font-mono text-sm dark:bg-slate-700 dark:text-white"
                       placeholder="https://example.com/image.jpg"
                     />
                   </div>
                   <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">Upload a file or paste a direct image link.</p>
                 </div>

                 <div className="pt-4 border-t border-slate-100 dark:border-slate-700 flex justify-end">
                   <button
                     type="submit"
                     disabled={isSaving || isUploading}
                     className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg shadow-sm flex items-center transition-colors disabled:bg-blue-300"
                   >
                     {isSaving ? (
                       <>
                         <Loader2 size={18} className="animate-spin mr-2" />
                         Saving Changes...
                       </>
                     ) : (
                       <>
                         <Save size={18} className="mr-2" />
                         Save Profile
                       </>
                     )}
                   </button>
                 </div>
               </form>
             </div>
          </div>

          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-100 dark:border-blue-800">
             <h4 className="text-sm font-semibold text-blue-800 dark:text-blue-300 mb-1">Security Note</h4>
             <p className="text-xs text-blue-700 dark:text-blue-400">
               Changes to your profile are logged in the immutable audit trail (Firestore). 
               Significant changes may require re-authentication.
             </p>
          </div>
        </div>
      </div>
    </div>
  );
};