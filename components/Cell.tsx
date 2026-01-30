import React, { useState, useEffect, useRef } from 'react';
import { Loader2, AlertCircle, Clock } from 'lucide-react';
import { CellValue, ColumnType, RowSource } from '../types';

interface CellProps {
  id: string;
  value: CellValue;
  columnType: ColumnType;
  rowSource: RowSource;
  width: number;
  onChange: (value: string) => void;
  isFocused: boolean;
  onFocus: () => void;
}

export const Cell: React.FC<CellProps> = ({ 
  value, 
  columnType, 
  rowSource,
  width, 
  onChange, 
  isFocused,
  onFocus
}) => {
  const [localValue, setLocalValue] = useState(value.value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLocalValue(value.value);
  }, [value.value]);

  useEffect(() => {
    if (isFocused && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isFocused]);

  const handleBlur = () => {
    if (localValue !== value.value) {
      onChange(localValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      inputRef.current?.blur();
    }
  };

  const isReadOnly = columnType === 'ai' && (value.status === 'loading' || value.status === 'queued');
  const isFormula = value.formula?.startsWith('=');

  // --- Light Mode Color Coding ---
  // Text Colors
  const getTextColor = () => {
    if (value.status === 'queued') return 'text-zinc-400 italic';
    if (isFormula) return 'text-zinc-900 font-semibold'; // Calculated = Strong Black
    if (columnType === 'ai') return 'text-purple-700'; // AI Content = Purple
    if (rowSource === 'user') return 'text-blue-900'; // User Input = Dark Blue
    return 'text-zinc-700'; // Default/Scraped = Dark Gray
  };

  // Background Colors
  const getBackgroundColor = () => {
    const status = value.status || 'idle';
    if (status === 'error') return 'bg-red-50 border-red-200';
    if (status === 'loading') return 'bg-zinc-50'; // Neutral loading
    
    // Row Source Logic
    if (rowSource === 'scraped') return 'bg-blue-50/50'; // Light Blue Tint for Scraped
    if (rowSource === 'api') return 'bg-green-50/50'; // Light Green Tint for API
    
    // Column Type Logic (Overrides Row Source if specific type like AI)
    if (columnType === 'ai') return 'bg-purple-50/40'; // Very light purple for AI columns
    if (columnType === 'number' || columnType === 'currency') return 'bg-emerald-50/30';

    return 'bg-white'; // Default User/Text cells are clean white
  };

  const getBorderClass = () => {
     // Subtle separation
     return 'border-zinc-200';
  };

  return (
    <div 
      className={`relative h-10 border-r border-b flex items-center transition-colors
        ${getBackgroundColor()}
        ${getBorderClass()}
        ${isFocused ? 'ring-2 ring-inset ring-blue-500 z-10' : ''}
      `}
      style={{ width, minWidth: width }}
      onClick={onFocus}
    >
      {value.status === 'loading' && (
        <div className="absolute right-2 top-2.5 z-20">
          <Loader2 size={14} className="animate-spin text-blue-500" />
        </div>
      )}

      {value.status === 'queued' && (
        <div className="absolute right-2 top-2.5 z-20">
          <Clock size={14} className="text-zinc-400" />
        </div>
      )}
      
      {value.status === 'error' && (
        <div className="absolute right-2 top-2.5 group z-20">
          <AlertCircle size={14} className="text-red-500 cursor-help" />
          <div className="absolute right-0 top-6 w-48 p-2 bg-red-50 text-red-800 text-xs rounded shadow-xl hidden group-hover:block z-50 border border-red-200">
            {value.errorMessage}
          </div>
        </div>
      )}

      <input
        ref={inputRef}
        type="text"
        className={`cell-input px-3 text-sm placeholder-zinc-400 truncate bg-transparent
          ${getTextColor()}
        `}
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        readOnly={isReadOnly}
        placeholder={value.status === 'queued' ? 'Queued...' : isReadOnly ? 'Generating...' : ''}
      />
    </div>
  );
};