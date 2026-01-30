import React, { useState, useEffect } from 'react';
import { Column, SheetData } from '../types';
import { Button } from './ui/Button';
import { Sparkles, Type, X, Wand2, ArrowRightLeft, CaseUpper, Trash, Filter, LayoutTemplate } from 'lucide-react';
import { PRESETS } from '../constants';

interface RightPanelProps {
  isOpen: boolean;
  onClose: () => void;
  activeColumn: Column | null;
  onSaveColumn: (col: Column) => void;
  allColumns: Column[];
  onApplyTransform: (transformType: string, targetColId: string) => void;
  selectedCount: number;
  onDeleteColumn: (colId: string) => void;
}

export const RightPanel: React.FC<RightPanelProps> = ({
  isOpen,
  onClose,
  activeColumn,
  onSaveColumn,
  allColumns,
  onApplyTransform,
  selectedCount,
  onDeleteColumn
}) => {
  const [mode, setMode] = useState<'properties' | 'transforms'>('properties');
  
  // Local state for column editing
  const [colTitle, setColTitle] = useState('');
  const [colType, setColType] = useState<Column['type']>('text');
  const [colPrompt, setColPrompt] = useState('');
  const [colSysPrompt, setColSysPrompt] = useState('');

  useEffect(() => {
    if (activeColumn) {
      setColTitle(activeColumn.title);
      setColType(activeColumn.type);
      setColPrompt(activeColumn.userPromptTemplate || '');
      setColSysPrompt(activeColumn.systemPrompt || '');
      setMode('properties');
    } else {
      setColTitle('');
      setColType('text');
      setColPrompt('');
      setColSysPrompt('');
      setMode('properties');
    }
  }, [activeColumn, isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    if (!colTitle.trim()) return;
    const newCol: Column = {
      id: activeColumn?.id || crypto.randomUUID(),
      title: colTitle,
      type: colType,
      width: activeColumn?.width || 250,
      userPromptTemplate: colType === 'ai' ? colPrompt : undefined,
      systemPrompt: colType === 'ai' ? colSysPrompt : undefined,
    };
    onSaveColumn(newCol);
    onClose();
  };

  const insertVariable = (varName: string) => {
    setColPrompt(prev => `${prev}{{${varName}}}`);
  };

  const applyPreset = (preset: typeof PRESETS[0]) => {
      setColSysPrompt(preset.system);
      setColPrompt(preset.user);
  };

  // Theme helper based on current colType state
  const getThemeColor = () => {
      if (colType === 'ai') return 'purple';
      if (colType === 'text') return 'blue';
      return 'zinc';
  };
  const theme = getThemeColor();

  return (
    <div className="w-96 border-l border-zinc-200 bg-white flex flex-col shadow-2xl z-40 transition-all duration-300 fixed right-0 top-0 bottom-0">
      {/* Header */}
      <div className="h-16 border-b border-zinc-200 flex items-center justify-between px-6 bg-zinc-50/50">
        <div className="flex gap-4 text-sm font-medium">
          <button 
            onClick={() => setMode('properties')}
            className={`pb-5 pt-5 border-b-2 transition-colors ${mode === 'properties' ? `border-${theme}-500 text-${theme}-600` : 'border-transparent text-zinc-500 hover:text-zinc-800'}`}
          >
            Properties
          </button>
          <button 
            onClick={() => setMode('transforms')}
            className={`pb-5 pt-5 border-b-2 transition-colors ${mode === 'transforms' ? 'border-blue-500 text-blue-600' : 'border-transparent text-zinc-500 hover:text-zinc-800'}`}
          >
            Transforms
          </button>
        </div>
        <button onClick={onClose} className="text-zinc-400 hover:text-zinc-800">
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
        {mode === 'properties' ? (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-zinc-900">
              {activeColumn ? 'Edit Column' : 'New Column'}
            </h3>
            
            <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Name</label>
            <input
                type="text"
                value={colTitle}
                onChange={(e) => setColTitle(e.target.value)}
                placeholder="Column Name"
                className={`w-full bg-white border border-zinc-300 rounded-lg p-2.5 text-zinc-900 focus:ring-2 focus:ring-${theme}-500/20 focus:border-${theme}-500 outline-none transition-all shadow-sm`}
            />
            </div>

            <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Type</label>
            <div className="grid grid-cols-2 gap-2">
                <button
                onClick={() => setColType('text')}
                className={`flex items-center gap-2 p-2.5 rounded-lg border text-sm transition-all shadow-sm ${colType === 'text' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'bg-white border-zinc-300 text-zinc-600 hover:bg-zinc-50'}`}
                >
                <Type size={14} /> Text
                </button>
                <button
                onClick={() => setColType('ai')}
                className={`flex items-center gap-2 p-2.5 rounded-lg border text-sm transition-all shadow-sm ${colType === 'ai' ? 'bg-purple-50 border-purple-500 text-purple-700' : 'bg-white border-zinc-300 text-zinc-600 hover:bg-zinc-50'}`}
                >
                <Sparkles size={14} /> AI
                </button>
            </div>
            </div>

            {colType === 'ai' && (
            <div className="space-y-4 pt-4 border-t border-zinc-200 animate-in fade-in">
                {/* Templates Section */}
                <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
                        <LayoutTemplate size={12} /> Templates
                    </label>
                    <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto scrollbar-thin pr-1 border border-zinc-200 rounded-lg bg-zinc-50 p-1">
                        {PRESETS.map(preset => (
                            <button
                                key={preset.id}
                                onClick={() => applyPreset(preset)}
                                className="text-left p-2.5 rounded border border-transparent hover:border-zinc-300 hover:bg-white transition-all group shadow-sm hover:shadow-md"
                            >
                                <div className="flex items-center justify-between mb-0.5">
                                    <span className="text-xs font-semibold text-zinc-700 group-hover:text-purple-600 transition-colors">{preset.name}</span>
                                </div>
                                <div className="text-[10px] text-zinc-500 line-clamp-1">{preset.description}</div>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">System Instructions</label>
                    <textarea
                        value={colSysPrompt}
                        onChange={(e) => setColSysPrompt(e.target.value)}
                        className="w-full h-20 bg-white border border-zinc-300 rounded-lg p-2.5 text-xs text-zinc-700 font-mono resize-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none placeholder-zinc-400 shadow-sm"
                        placeholder="e.g. You are a helpful assistant..."
                    />
                </div>

                <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider flex justify-between">
                        Prompt Template
                        <span className="text-zinc-500 normal-case font-normal">Use {"{{Column}}"}</span>
                    </label>
                    <textarea
                        value={colPrompt}
                        onChange={(e) => setColPrompt(e.target.value)}
                        className="w-full h-32 bg-white border border-zinc-300 rounded-lg p-2.5 text-sm text-zinc-900 font-mono resize-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none placeholder-zinc-400 shadow-sm"
                        placeholder="e.g. Write a description for {{Product}}..."
                    />
                    <div className="flex flex-wrap gap-1.5 mt-2">
                        {allColumns.filter(c => c.id !== activeColumn?.id).map(c => (
                            <button
                                key={c.id}
                                onClick={() => insertVariable(c.title)}
                                className="px-2 py-1 text-xs bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded border border-zinc-200 transition-colors"
                            >
                                {c.title}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
            )}

            <div className="pt-4 space-y-3">
                <Button 
                    className={`w-full ${theme === 'purple' ? 'bg-purple-600 hover:bg-purple-700' : 'bg-blue-600 hover:bg-blue-700'}`} 
                    onClick={handleSave}
                >
                    {activeColumn ? 'Save Changes' : 'Create Column'}
                </Button>

                {activeColumn && (
                   <Button 
                      variant="danger"
                      className="w-full"
                      icon={<Trash size={14} />}
                      onClick={() => onDeleteColumn(activeColumn.id)}
                   >
                      Delete Column
                   </Button>
                )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-zinc-900">Batch Operations</h3>
            <p className="text-sm text-zinc-500">
                Applying to <span className="text-zinc-900 font-bold">{selectedCount > 0 ? selectedCount : '0'}</span> selected rows.
            </p>

            <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Target Column</label>
                <select 
                    className="w-full bg-white border border-zinc-300 rounded-lg p-2.5 text-zinc-900 outline-none focus:ring-2 focus:ring-blue-500/20"
                    onChange={(e) => { /* Only relevant if we need to store target separately, but we pass it in Apply */ }}
                    id="transform-target-col"
                >
                    {allColumns.filter(c => c.type === 'text').map(c => (
                        <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                </select>
            </div>

            <div className="grid grid-cols-1 gap-3">
                <button 
                    onClick={() => {
                        const colId = (document.getElementById('transform-target-col') as HTMLSelectElement).value;
                        onApplyTransform('uppercase', colId);
                    }}
                    disabled={selectedCount === 0}
                    className="flex items-center gap-3 p-3 bg-white hover:bg-zinc-50 border border-zinc-200 rounded-lg text-left transition-colors disabled:opacity-50 shadow-sm"
                >
                    <CaseUpper size={18} className="text-blue-500"/>
                    <div>
                        <div className="text-sm font-medium text-zinc-900">Uppercase</div>
                        <div className="text-xs text-zinc-500">Convert text to ALL CAPS</div>
                    </div>
                </button>

                <button 
                     onClick={() => {
                        const colId = (document.getElementById('transform-target-col') as HTMLSelectElement).value;
                        onApplyTransform('lowercase', colId);
                    }}
                    disabled={selectedCount === 0}
                    className="flex items-center gap-3 p-3 bg-white hover:bg-zinc-50 border border-zinc-200 rounded-lg text-left transition-colors disabled:opacity-50 shadow-sm"
                >
                    <span className="text-blue-500 font-bold text-lg px-0.5">a</span>
                    <div>
                        <div className="text-sm font-medium text-zinc-900">Lowercase</div>
                        <div className="text-xs text-zinc-500">Convert text to lowercase</div>
                    </div>
                </button>

                <button 
                     onClick={() => {
                        const colId = (document.getElementById('transform-target-col') as HTMLSelectElement).value;
                        onApplyTransform('trim', colId);
                    }}
                    disabled={selectedCount === 0}
                    className="flex items-center gap-3 p-3 bg-white hover:bg-zinc-50 border border-zinc-200 rounded-lg text-left transition-colors disabled:opacity-50 shadow-sm"
                >
                    <ArrowRightLeft size={18} className="text-green-500"/>
                    <div>
                        <div className="text-sm font-medium text-zinc-900">Trim Whitespace</div>
                        <div className="text-xs text-zinc-500">Remove start/end spaces</div>
                    </div>
                </button>

                <div className="h-px bg-zinc-200 my-2" />

                <button 
                    onClick={() => onApplyTransform('dedupe', '')}
                    className="flex items-center gap-3 p-3 bg-red-50 hover:bg-red-100 border border-red-100 rounded-lg text-left transition-colors"
                >
                    <Trash size={18} className="text-red-500"/>
                    <div>
                        <div className="text-sm font-medium text-red-700">Remove Duplicates</div>
                        <div className="text-xs text-red-500/70">Delete identical rows</div>
                    </div>
                </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};