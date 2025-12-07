import React, { useState, useEffect } from 'react';
import { CloudDocument, User } from '../types';
import { getCloudDocuments, uploadCloudDocument, deleteCloudDocument } from '../services/mockFirebase';
import { Cloud, Search, UploadCloud, Trash2, FileText, Download, Lock, ShieldCheck, Filter, Loader2, File, X, Check } from 'lucide-react';

interface DocumentCloudProps {
  user: User;
}

export const DocumentCloud: React.FC<DocumentCloudProps> = ({ user }) => {
  const [documents, setDocuments] = useState<CloudDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  
  // Upload State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadCategory, setUploadCategory] = useState<CloudDocument['category']>('OTHER');
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    setIsLoading(true);
    const docs = await getCloudDocuments();
    setDocuments(docs);
    setIsLoading(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setShowUploadModal(true);
      e.target.value = ''; // Reset input to allow re-selection of same file
    }
  };

  const handleConfirmUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setIsUploading(true);
    try {
      await uploadCloudDocument(selectedFile, user.id, user.name, uploadCategory); 
      await loadDocuments();
      setShowUploadModal(false);
      setSelectedFile(null);
      setUploadCategory('OTHER');
    } catch (err) {
      alert("Upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to permanently delete this document from the secure cloud?")) {
      await deleteCloudDocument(id, user.id);
      setDocuments(prev => prev.filter(d => d.id !== id));
    }
  };

  const filteredDocs = documents.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          doc.uploadedByName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'ALL' || doc.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const getCategoryColor = (cat: string) => {
    switch(cat) {
      case 'POLICY': return 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800';
      case 'REPORT': return 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800';
      case 'CONTRACT': return 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800';
      case 'LEGAL': return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800';
      default: return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600';
    }
  };

  return (
    <div className="space-y-6">
       {/* Header */}
       <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-xl p-8 text-white shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10">
             <Cloud size={180} />
          </div>
          <div className="relative z-10">
             <div className="flex items-center mb-2">
                <ShieldCheck className="mr-3 text-cyan-400" size={32} />
                <h2 className="text-3xl font-bold">Secure Document Cloud</h2>
             </div>
             <p className="text-blue-200 max-w-xl">
               Centralized, immutable storage for all government files. Prevent data loss and ensure continuity across ministries.
             </p>
             
             <div className="mt-6 flex space-x-4">
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3 border border-white/20 flex items-center">
                   <div title="Secured"><Lock size={20} className="mr-3 text-green-400"/></div>
                   <div>
                      <div className="text-xs text-blue-300">Encryption</div>
                      <div className="font-bold">AES-256 Enabled</div>
                   </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3 border border-white/20 flex items-center">
                   <FileText size={20} className="mr-3 text-amber-400"/>
                   <div>
                      <div className="text-xs text-blue-300">Total Files</div>
                      <div className="font-bold">{documents.length} Records</div>
                   </div>
                </div>
             </div>
          </div>
       </div>

       {/* Toolbar */}
       <div className="flex flex-col md:flex-row justify-between gap-4 items-center bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="relative w-full md:w-96">
             <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search size={18} className="text-slate-400" />
             </div>
             <input 
               type="text" 
               placeholder="Search files..."
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
               className="pl-10 block w-full rounded-lg border-slate-300 dark:border-slate-600 border py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-700 dark:text-white dark:placeholder-slate-400"
             />
          </div>
          
          <div className="flex gap-3 w-full md:w-auto">
             <select 
               value={categoryFilter}
               onChange={(e) => setCategoryFilter(e.target.value)}
               className="bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-white text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5 outline-none"
             >
                <option value="ALL">All Categories</option>
                <option value="POLICY">Policy</option>
                <option value="REPORT">Reports</option>
                <option value="CONTRACT">Contracts</option>
                <option value="LEGAL">Legal</option>
                <option value="OTHER">Other</option>
             </select>

             <div className="relative">
                <input 
                  type="file" 
                  id="cloudUpload" 
                  className="hidden" 
                  onChange={handleFileSelect}
                  disabled={isUploading}
                />
                <label 
                  htmlFor="cloudUpload"
                  className={`flex items-center justify-center px-5 py-2.5 rounded-lg font-medium text-sm text-white shadow-sm transition-all cursor-pointer ${
                    isUploading ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                   <UploadCloud size={18} className="mr-2" />
                   Upload File
                </label>
             </div>
          </div>
       </div>

       {/* File List */}
       <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
          {isLoading ? (
             <div className="p-12 text-center"><Loader2 className="animate-spin mx-auto text-blue-600 dark:text-blue-400" size={32}/></div>
          ) : (
             <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                   <thead className="bg-slate-50 dark:bg-slate-900">
                      <tr>
                         <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Document Name</th>
                         <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Category</th>
                         <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Size</th>
                         <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Uploaded By</th>
                         <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Date</th>
                         <th className="px-6 py-4 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Actions</th>
                      </tr>
                   </thead>
                   <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-100 dark:divide-slate-700">
                      {filteredDocs.length > 0 ? (
                         filteredDocs.map(doc => (
                            <tr key={doc.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                               <td className="px-6 py-4 whitespace-nowrap">
                                  <div className="flex items-center">
                                     <div className="bg-blue-50 dark:bg-blue-900/30 p-2 rounded-lg mr-3 text-blue-600 dark:text-blue-400">
                                        <File size={20} />
                                     </div>
                                     <span className="font-medium text-slate-900 dark:text-white">{doc.name}</span>
                                     {doc.isSecured && (
                                       <div title="Secured" className="ml-2">
                                          <Lock size={12} className="text-green-500" />
                                       </div>
                                     )}
                                  </div>
                               </td>
                               <td className="px-6 py-4 whitespace-nowrap">
                                  <span className={`px-2 py-1 text-[10px] font-bold rounded border ${getCategoryColor(doc.category)}`}>
                                     {doc.category}
                                  </span>
                               </td>
                               <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">{doc.size}</td>
                               <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-700 dark:text-slate-300">
                                  <div className="flex flex-col">
                                     <span className="font-medium">{doc.uploadedByName}</span>
                                     <span className="text-xs text-slate-400 dark:text-slate-500">ID: {doc.uploadedBy}</span>
                                  </div>
                               </td>
                               <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
                                  {new Date(doc.timestamp).toLocaleDateString()}
                               </td>
                               <td className="px-6 py-4 whitespace-nowrap text-right">
                                  <div className="flex justify-end space-x-2">
                                     <a 
                                       href={doc.url} 
                                       download 
                                       className="p-2 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full transition-colors"
                                       title="Download"
                                     >
                                        <Download size={18} />
                                     </a>
                                     <button 
                                       onClick={() => handleDelete(doc.id)}
                                       className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                                       title="Delete"
                                     >
                                        <Trash2 size={18} />
                                     </button>
                                  </div>
                               </td>
                            </tr>
                         ))
                      ) : (
                         <tr>
                            <td colSpan={6} className="px-6 py-12 text-center text-slate-400 dark:text-slate-500 italic">
                               No documents found in the secure cloud.
                            </td>
                         </tr>
                      )}
                   </tbody>
                </table>
             </div>
          )}
       </div>

       {/* Upload Modal */}
       {showUploadModal && (
         <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
           <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl w-full max-w-md animate-in zoom-in-95 duration-200 overflow-hidden">
             <div className="bg-slate-50 dark:bg-slate-800 px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
               <h3 className="font-bold text-lg text-slate-800 dark:text-white flex items-center">
                 <UploadCloud className="mr-2" size={20} /> Upload Document
               </h3>
               <button onClick={() => { setShowUploadModal(false); setSelectedFile(null); }} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                 <X size={20} />
               </button>
             </div>
             
             <form onSubmit={handleConfirmUpload} className="p-6 space-y-4">
               <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-100 dark:border-blue-800 flex items-center">
                 <div className="bg-white dark:bg-slate-800 p-2 rounded-md border border-blue-100 dark:border-blue-900 mr-3">
                   <FileText size={24} className="text-blue-600 dark:text-blue-400" />
                 </div>
                 <div className="overflow-hidden">
                   <p className="font-medium text-blue-900 dark:text-blue-200 truncate">{selectedFile?.name}</p>
                   <p className="text-xs text-blue-700 dark:text-blue-400">{(selectedFile?.size || 0 / 1024).toFixed(1)} KB</p>
                 </div>
               </div>

               <div>
                 <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Document Category</label>
                 <select 
                   required
                   value={uploadCategory}
                   onChange={(e) => setUploadCategory(e.target.value as any)}
                   className="w-full border border-slate-300 dark:border-slate-600 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-700 dark:text-white"
                 >
                   <option value="OTHER">Other</option>
                   <option value="POLICY">Policy</option>
                   <option value="REPORT">Report</option>
                   <option value="CONTRACT">Contract</option>
                   <option value="LEGAL">Legal</option>
                 </select>
               </div>

               <div className="flex justify-end space-x-3 mt-4 pt-2">
                 <button 
                   type="button" 
                   onClick={() => { setShowUploadModal(false); setSelectedFile(null); }}
                   className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg font-medium text-sm"
                 >
                   Cancel
                 </button>
                 <button 
                   type="submit"
                   disabled={isUploading}
                   className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm flex items-center shadow-sm disabled:bg-blue-400"
                 >
                   {isUploading ? <Loader2 className="animate-spin mr-2" size={16} /> : <Check className="mr-2" size={16} />}
                   Confirm Upload
                 </button>
               </div>
             </form>
           </div>
         </div>
       )}
    </div>
  );
};