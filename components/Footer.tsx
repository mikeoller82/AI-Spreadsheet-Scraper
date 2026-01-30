import React from 'react';
import { Job } from '../types';
import { Loader2, CheckCircle2, AlertCircle, Pause, Play, XCircle } from 'lucide-react';

interface FooterProps {
  job: Job | null;
  onStopJob: () => void;
  rowCount: number;
}

export const Footer: React.FC<FooterProps> = ({ job, onStopJob, rowCount }) => {
  return (
    <div className="h-10 bg-white border-t border-zinc-200 flex items-center justify-between px-4 text-xs select-none shadow-[0_-1px_2px_rgba(0,0,0,0.02)]">
      <div className="flex items-center gap-4">
        <span className="text-zinc-500">Rows: <span className="text-zinc-900 font-medium">{rowCount}</span></span>
        <span className="text-zinc-500">Ready</span>
      </div>

      {job && (
        <div className="flex items-center gap-4 animate-in slide-in-from-bottom-2">
            <div className="flex items-center gap-2">
                {job.status === 'running' ? (
                    <Loader2 size={12} className="animate-spin text-blue-500" />
                ) : job.status === 'completed' ? (
                    <CheckCircle2 size={12} className="text-green-500" />
                ) : (
                    <AlertCircle size={12} className="text-red-500" />
                )}
                
                <span className="text-zinc-900 font-medium">
                    {job.type === 'ai_batch' ? 'AI Batch Run' : 'Processing...'}
                </span>
                
                <span className="text-zinc-500">
                    {job.completed}/{job.total}
                </span>
            </div>

            {/* Progress Bar */}
            <div className="w-32 h-1.5 bg-zinc-200 rounded-full overflow-hidden">
                <div 
                    className={`h-full transition-all duration-300 ${job.status === 'completed' ? 'bg-green-500' : 'bg-blue-500'}`}
                    style={{ width: `${(job.completed / Math.max(job.total, 1)) * 100}%` }}
                />
            </div>

            {job.status === 'running' && (
                <button onClick={onStopJob} className="p-1 hover:bg-zinc-100 rounded text-zinc-400 hover:text-red-500">
                    <XCircle size={14} />
                </button>
            )}
        </div>
      )}
    </div>
  );
};