import React from 'react';
import { Settings, Sparkles, Type, Trash2, Hash, List } from 'lucide-react';
import { Column } from '../types';

interface ColumnHeaderProps {
  column: Column;
  onEdit: (col: Column) => void;
  onDelete: (colId: string) => void;
}

export const ColumnHeader: React.FC<ColumnHeaderProps> = ({ column, onEdit, onDelete }) => {
  // Border top color indicating type
  const typeColors = {
    text: 'border-t-blue-500',
    ai: 'border-t-purple-500',
    number: 'border-t-emerald-500',
    select: 'border-t-orange-500',
    url: 'border-t-cyan-500',
    currency: 'border-t-emerald-600',
    date: 'border-t-zinc-500'
  };

  const iconColors = {
    text: 'text-blue-500',
    ai: 'text-purple-500',
    number: 'text-emerald-500',
    select: 'text-orange-500',
    url: 'text-cyan-500',
    currency: 'text-emerald-600',
    date: 'text-zinc-500'
  };

  const getIcon = () => {
    switch(column.type) {
        case 'ai': return <Sparkles size={14} className={iconColors.ai} />;
        case 'number': return <Hash size={14} className={iconColors.number} />;
        case 'select': return <List size={14} className={iconColors.select} />;
        default: return <Type size={14} className={iconColors.text} />;
    }
  };

  return (
    <div 
      className={`flex items-center justify-between px-3 py-2 h-full bg-zinc-50 border-r border-zinc-200 border-t-2 transition-colors select-none group hover:bg-zinc-100
        ${typeColors[column.type] || 'border-t-zinc-300'}
      `}
      style={{ width: column.width, minWidth: column.width }}
    >
      <div className="flex items-center gap-2 overflow-hidden">
        <div className="flex-shrink-0">
            {getIcon()}
        </div>
        <span className="text-sm font-semibold text-zinc-700 truncate">{column.title}</span>
      </div>
      
      <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
        <button 
          onClick={() => onEdit(column)} 
          className="p-1 text-zinc-400 hover:text-zinc-700 rounded hover:bg-zinc-200"
          title="Column Settings"
        >
          <Settings size={14} />
        </button>
        <button 
          onClick={(e) => { e.stopPropagation(); onDelete(column.id); }} 
          className="p-1 text-zinc-400 hover:text-red-500 rounded hover:bg-red-50"
          title="Delete Column"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
};