import React, { useState } from 'react';
import { SheetData, Column, Row } from '../types';
import { ColumnHeader } from './ColumnHeader';
import { Cell } from './Cell';
import { Plus } from 'lucide-react';

interface SpreadsheetProps {
  data: SheetData;
  setData: React.Dispatch<React.SetStateAction<SheetData>>;
  onEditColumn: (col: Column) => void;
  onDeleteColumn: (colId: string) => void;
  selectedRowIds: Set<string>;
  onToggleRowSelection: (rowId: string, multi: boolean) => void;
  onToggleAllSelection: () => void;
  onCellValueChange: (rowId: string, colId: string, value: string) => void;
}

export const Spreadsheet: React.FC<SpreadsheetProps> = ({ 
  data, 
  setData, 
  onEditColumn,
  onDeleteColumn,
  selectedRowIds,
  onToggleRowSelection,
  onToggleAllSelection,
  onCellValueChange
}) => {
  const [focusedCell, setFocusedCell] = useState<{rowId: string, colId: string} | null>(null);

  const addRow = () => {
    const newId = crypto.randomUUID();
    const newRow: Row = {
      id: newId,
      source: 'user',
      selected: false,
      cells: {}
    };
    data.columns.forEach(col => {
      newRow.cells[col.id] = { value: '', status: 'idle' };
    });
    setData(prev => ({ ...prev, rows: [...prev.rows, newRow] }));
  };

  const allSelected = data.rows.length > 0 && selectedRowIds.size === data.rows.length;

  return (
    <div className="flex-1 overflow-auto bg-zinc-100 relative scrollbar-thin">
      <div className="inline-block min-w-full">
        {/* Header Row */}
        <div className="sticky top-0 z-20 flex bg-zinc-50 border-b border-zinc-200 shadow-sm">
          {/* Select All Checkbox */}
          <div className="w-10 flex-shrink-0 border-r border-zinc-200 bg-zinc-50 border-b z-30 flex items-center justify-center">
             <input 
                type="checkbox" 
                className="rounded border-zinc-300 bg-white text-blue-600 focus:ring-blue-500"
                checked={allSelected}
                onChange={onToggleAllSelection}
             />
          </div>
          {/* Index Header */}
          <div className="w-10 flex-shrink-0 border-r border-zinc-200 bg-zinc-50 border-b z-30 flex items-center justify-center text-xs text-zinc-500 font-mono font-medium">
            #
          </div>
          {data.columns.map(col => (
            <ColumnHeader 
              key={col.id} 
              column={col} 
              onEdit={onEditColumn}
              onDelete={onDeleteColumn}
            />
          ))}
          <div className="w-20 flex-shrink-0 border-b border-zinc-200 bg-zinc-50" />
        </div>

        {/* Rows */}
        <div className="pb-20 bg-white">
            {data.rows.map((row, index) => {
              const isSelected = selectedRowIds.has(row.id);
              return (
                <div 
                  key={row.id} 
                  className={`flex group transition-colors ${isSelected ? 'bg-blue-50' : 'hover:bg-zinc-50'}`}
                >
                    {/* Checkbox */}
                    <div className="w-10 flex-shrink-0 sticky left-0 z-10 bg-white border-r border-b border-zinc-200 flex items-center justify-center group-hover:bg-zinc-50 transition-colors">
                        <input 
                            type="checkbox" 
                            checked={isSelected}
                            onChange={(e) => onToggleRowSelection(row.id, false)} 
                            className="opacity-0 group-hover:opacity-100 checked:opacity-100 transition-opacity rounded border-zinc-300 bg-white text-blue-600 focus:ring-offset-0 focus:ring-1 focus:ring-blue-500"
                        />
                    </div>
                    {/* Index */}
                    <div className="w-10 flex-shrink-0 bg-zinc-50 border-r border-b border-zinc-200 flex items-center justify-center text-xs text-zinc-500 font-mono select-none">
                        {index + 1}
                    </div>

                    {/* Cells */}
                    {data.columns.map(col => (
                    <Cell 
                        key={`${row.id}-${col.id}`}
                        id={`${row.id}-${col.id}`}
                        value={row.cells[col.id] || { value: '', status: 'idle' }}
                        columnType={col.type}
                        rowSource={row.source}
                        width={col.width}
                        onChange={(val) => onCellValueChange(row.id, col.id, val)}
                        isFocused={focusedCell?.rowId === row.id && focusedCell?.colId === col.id}
                        onFocus={() => setFocusedCell({ rowId: row.id, colId: col.id })}
                    />
                    ))}
                </div>
              );
            })}

            {/* Add Row Button */}
            <div 
            onClick={addRow}
            className="flex items-center gap-2 px-4 py-3 text-zinc-500 hover:text-zinc-800 cursor-pointer border-b border-zinc-100 hover:bg-zinc-50 transition-colors"
            >
            <Plus size={16} />
            <span className="text-sm font-medium">New Row</span>
            </div>
        </div>
      </div>
    </div>
  );
};