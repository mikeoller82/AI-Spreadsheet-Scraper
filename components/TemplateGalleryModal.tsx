import React from 'react';
import { Modal } from './ui/Modal';
import { LayoutTemplate, ArrowRight } from 'lucide-react';
import { PRESETS } from '../constants';

interface TemplateGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTemplate: (preset: typeof PRESETS[0]) => void;
}

export const TemplateGalleryModal: React.FC<TemplateGalleryModalProps> = ({ isOpen, onClose, onSelectTemplate }) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="AI Template Gallery">
      <div className="grid grid-cols-1 gap-3 max-h-[60vh] overflow-y-auto p-1 scrollbar-thin">
        {PRESETS.map(preset => (
          <button
            key={preset.id}
            onClick={() => onSelectTemplate(preset)}
            className="flex flex-col text-left p-4 rounded-xl border border-zinc-800 bg-zinc-900/50 hover:bg-zinc-800 hover:border-blue-500/50 transition-all group relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
            
            <div className="flex items-center justify-between mb-2 w-full relative z-10">
                <span className="font-semibold text-zinc-200 group-hover:text-blue-400">{preset.name}</span>
                <LayoutTemplate size={16} className="text-zinc-600 group-hover:text-blue-500" />
            </div>
            
            <p className="text-sm text-zinc-400 mb-4 flex-1 relative z-10 leading-relaxed">
                {preset.description}
            </p>
            
            <div className="mt-auto flex items-center text-xs font-medium text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity relative z-10">
                Use Template <ArrowRight size={12} className="ml-1" />
            </div>
          </button>
        ))}
      </div>
    </Modal>
  );
};