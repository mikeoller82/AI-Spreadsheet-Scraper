import { Row, Column } from '../types';

export const evaluateFormula = (
  formula: string, 
  allRows: Row[], 
  allColumns: Column[], 
  currentRowId: string
): string => {
  if (!formula.startsWith('=')) return formula;

  const expression = formula.substring(1).toUpperCase();
  
  // Helper to get cell value by reference like "A1" or "B2"
  // We assume columns are implicitly A, B, C... based on index for simplicity
  // Or we can use Column Title matching if we had a robust parser.
  // For this MVP, we will try to match simple column references if we had column letters.
  // Instead, let's implement basic math on current row values using Column Titles like {{Price}} * {{Qty}}
  // or simple aggregation if it's a summary row.
  
  try {
    let parsedExp = expression;

    // Replace {{ColumnName}} with values from the current row
    allColumns.forEach(col => {
      const cellVal = allRows.find(r => r.id === currentRowId)?.cells[col.id]?.value || '0';
      // simple replacement of numeric values
      const safeVal = isNaN(parseFloat(cellVal.replace(/[^0-9.-]+/g, ''))) ? 0 : parseFloat(cellVal.replace(/[^0-9.-]+/g, ''));
      parsedExp = parsedExp.split(`{{${col.title.toUpperCase()}}}`).join(safeVal.toString());
    });

    // Handle basic functions
    if (parsedExp.startsWith('SUM(')) {
        // Very basic mock for SUM logic if we were referencing ranges
        return '#RANGE_TODO'; 
    }

    // Safety check: only allow math chars
    if (!/^[0-9.+\-*/\s()]+$/.test(parsedExp)) {
       return '#ERR';
    }

    // eslint-disable-next-line no-new-func
    const result = new Function(`return ${parsedExp}`)();
    return isNaN(result) ? '#N/A' : String(Math.round(result * 100) / 100);
  } catch (e) {
    return '#ERROR';
  }
};

export const getColumnLetter = (index: number): string => {
  return String.fromCharCode(65 + index);
};