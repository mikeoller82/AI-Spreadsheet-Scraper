import React from 'react';
import { LayoutGrid, Table2, Database, Settings, Github, FolderOpen, MessageSquareText } from 'lucide-react';

interface SidebarProps {
    onImportClick: () => void;
    onChatToggle: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onImportClick, onChatToggle }) => {
  return (
    <div className="w-16 border-r border-zinc-200 flex flex-col items-center py-4 gap-4 bg-white flex-shrink-0 z-50">
      <div className="p-2 bg-blue-600 rounded-xl shadow-lg shadow-blue-600/20 mb-4 cursor-pointer hover:scale-105 transition-transform">
        <LayoutGrid className="text-white" size={24} />
      </div>
      
      <div className="flex-1 w-full flex flex-col items-center gap-4">
        <div className="group relative flex items-center justify-center w-10 h-10">
             <div className="absolute left-0 w-1 h-6 bg-blue-600 rounded-r-full" />
             <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center cursor-pointer shadow-sm border border-blue-100">
                <Table2 size={20} />
             </div>
             <div className="absolute left-14 bg-zinc-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                Active Sheet
             </div>
        </div>

        <button 
            onClick={onChatToggle}
            className="group relative flex items-center justify-center w-10 h-10 text-zinc-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-all"
        >
            <MessageSquareText size={20} />
            <div className="absolute left-14 bg-zinc-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                AI Agent
             </div>
        </button>

        <button 
            onClick={onImportClick}
            className="group relative flex items-center justify-center w-10 h-10 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-all"
        >
            <FolderOpen size={20} />
            <div className="absolute left-14 bg-zinc-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                Import CSV
             </div>
        </button>

        <button className="group relative flex items-center justify-center w-10 h-10 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-all">
            <Database size={20} />
             <div className="absolute left-14 bg-zinc-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                Data Sources
             </div>
        </button>
      </div>

      <div className="w-full flex flex-col items-center gap-4 pb-2">
        <button className="text-zinc-400 hover:text-zinc-700 transition-colors">
             <Settings size={20} />
        </button>
        <a href="https://github.com/google-gemini/emergent-clone" target="_blank" className="text-zinc-400 hover:text-zinc-700 transition-colors">
          <Github size={20} />
        </a>
      </div>
    </div>
  );
};