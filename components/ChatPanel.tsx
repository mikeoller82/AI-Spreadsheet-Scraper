import React, { useState, useEffect, useRef } from 'react';
import { SheetData, Message, Column, Row } from '../types';
import { createChatSession } from '../services/geminiService';
import { Button } from './ui/Button';
import { X, Send, Bot, User, MapPin, Search, TableProperties, Loader2 } from 'lucide-react';

interface ChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  data: SheetData;
  setData: React.Dispatch<React.SetStateAction<SheetData>>;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({ isOpen, onClose, data, setData }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'system',
      text: "Hi! I'm your Data Agent. I can search the web, scrape Google Maps, and fill your spreadsheet with real-world data. Try 'Find 5 sushi places in Tokyo and add them'.",
      timestamp: Date.now()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const chatSessionRef = useRef<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && !chatSessionRef.current) {
      chatSessionRef.current = createChatSession();
    }
  }, [isOpen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isProcessing) return;
    
    const userText = inputValue;
    setInputValue('');
    setIsProcessing(true);

    const userMsg: Message = { id: crypto.randomUUID(), role: 'user', text: userText, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);

    try {
      const chat = chatSessionRef.current;
      
      // Inject Schema Context so the model knows existing columns
      const currentSchema = data.columns.map(c => `${c.title} (${c.type})`).join(', ');
      const contextMessage = `
      Current Sheet Schema: [${currentSchema}]
      User Request: ${userText}
      `;

      // Wrap in object for ContentUnion requirement
      let result = await chat.sendMessage({ message: contextMessage });
      
      let functionCalls = result.functionCalls;

      while (functionCalls && functionCalls.length > 0) {
        const responseParts = [];

        for (const call of functionCalls) {
          setMessages(prev => [...prev, {
            id: crypto.randomUUID(),
            role: 'system',
            text: `Executing: ${call.name}...`,
            isTool: true,
            toolName: call.name,
            timestamp: Date.now()
          }]);

          let functionResult = {};

          if (call.name === 'create_columns') {
            const { columns } = call.args as any;
            handleCreateColumns(columns);
            functionResult = { result: `Created ${columns.length} columns.` };
          } else if (call.name === 'add_rows') {
            const { rows } = call.args as any;
            handleAddRows(rows);
            functionResult = { result: `Added ${rows.length} rows.` };
          } else {
             functionResult = { error: `Unknown function ${call.name}` };
          }

          responseParts.push({
            functionResponse: {
                name: call.name,
                response: functionResult,
                id: call.id
            }
          });
        }

        result = await chat.sendMessage({ message: responseParts });
        functionCalls = result.functionCalls;
      }

      const modelText = result.text;
      if (modelText) {
        setMessages(prev => [...prev, {
            id: crypto.randomUUID(),
            role: 'model',
            text: modelText,
            timestamp: Date.now()
        }]);
      }

    } catch (e: any) {
      console.error(e);
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: 'system',
        text: `Error: ${e.message}`,
        timestamp: Date.now()
      }]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCreateColumns = (newCols: any[]) => {
    setData(prev => {
      const existingTitles = new Set(prev.columns.map(c => c.title.toLowerCase()));
      const colsToAdd: Column[] = [];
      
      newCols.forEach(c => {
        if (!existingTitles.has(c.title.toLowerCase())) {
          colsToAdd.push({
            id: `col_${crypto.randomUUID()}`,
            title: c.title,
            type: (c.type === 'text' || c.type === 'number' || c.type === 'select') ? c.type : 'text',
            width: 200
          });
        }
      });

      if (colsToAdd.length === 0) return prev;

      const updatedRows = prev.rows.map(r => {
        const newCells = { ...r.cells };
        colsToAdd.forEach(c => {
          newCells[c.id] = { value: '', status: 'idle' };
        });
        return { ...r, cells: newCells };
      });

      return {
        ...prev,
        columns: [...prev.columns, ...colsToAdd],
        rows: updatedRows
      };
    });
  };

  const handleAddRows = (newRowsData: any[]) => {
    setData(prev => {
      const titleToId: Record<string, string> = {};
      prev.columns.forEach(c => titleToId[c.title.toLowerCase()] = c.id);

      const newRows: Row[] = newRowsData.map(rowObj => {
        const cells: Record<string, any> = {};
        
        // Initialize all cells
        prev.columns.forEach(c => {
           cells[c.id] = { value: '', status: 'idle' };
        });

        Object.entries(rowObj).forEach(([key, val]) => {
           // Case insensitive match
           const colId = titleToId[key.toLowerCase()];

           if (colId) {
             cells[colId] = { value: String(val), status: 'idle' };
           }
        });

        return {
          id: crypto.randomUUID(),
          source: 'api',
          selected: false,
          cells
        };
      });

      return {
        ...prev,
        rows: [...prev.rows, ...newRows]
      };
    });
  };

  if (!isOpen) return null;

  return (
    <div className="w-[400px] border-l border-zinc-200 bg-white flex flex-col shadow-2xl z-40 fixed right-0 top-16 bottom-0 animate-in slide-in-from-right duration-300">
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 bg-zinc-50/50">
        <div className="flex items-center gap-2 text-zinc-800 font-semibold">
          <Bot size={18} className="text-purple-600" />
          <span>Data Agent</span>
        </div>
        <button onClick={onClose} className="text-zinc-400 hover:text-zinc-800 transition-colors">
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin bg-zinc-50" ref={scrollRef}>
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div 
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm
                ${msg.role === 'user' 
                  ? 'bg-blue-600 text-white rounded-tr-sm' 
                  : msg.isTool 
                    ? 'bg-white border border-zinc-200 text-zinc-600 font-mono text-xs'
                    : 'bg-white text-zinc-800 border border-zinc-200 rounded-tl-sm'
                }
              `}
            >
              {msg.isTool && (
                 <div className="flex items-center gap-2 mb-1">
                    {msg.toolName === 'googleMaps' ? <MapPin size={10} className="text-red-500" /> : 
                     msg.toolName === 'googleSearch' ? <Search size={10} className="text-blue-500" /> :
                     <TableProperties size={10} className="text-green-500" />}
                    <span className="font-semibold uppercase tracking-wider text-[10px] text-zinc-500">{msg.toolName || 'Tool'}</span>
                 </div>
              )}
              <div className="whitespace-pre-wrap">{msg.text}</div>
            </div>
          </div>
        ))}
        {isProcessing && (
          <div className="flex justify-start">
             <div className="bg-white border border-zinc-200 rounded-2xl px-4 py-3 rounded-tl-sm flex items-center gap-2 shadow-sm">
                <Loader2 size={14} className="animate-spin text-purple-600" />
                <span className="text-xs text-zinc-500 font-medium">Thinking & processing...</span>
             </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-zinc-200 bg-white">
        <div className="relative">
          <input
            type="text"
            className="w-full bg-zinc-50 border border-zinc-200 rounded-xl pl-4 pr-12 py-3 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/20 transition-all shadow-sm"
            placeholder="Ask to find data..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            disabled={isProcessing}
          />
          <button 
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isProcessing}
            className="absolute right-2 top-2 p-1.5 bg-purple-600 text-white rounded-lg hover:bg-purple-500 disabled:opacity-50 disabled:bg-zinc-100 disabled:text-zinc-400 transition-colors shadow-sm"
          >
            <Send size={16} />
          </button>
        </div>
        <div className="mt-2 flex items-center gap-3 text-[10px] text-zinc-400 justify-center">
            <span className="flex items-center gap-1"><MapPin size={10}/> Maps</span>
            <span className="flex items-center gap-1"><Search size={10}/> Search</span>
            <span className="flex items-center gap-1"><TableProperties size={10}/> Sheets</span>
        </div>
      </div>
    </div>
  );
};