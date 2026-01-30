import { GoogleGenAI, FunctionDeclaration, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateCellContent = async (
  prompt: string,
  systemInstruction?: string
): Promise<string> => {
  if (!prompt || prompt.trim() === "") return ""; // Guard against empty prompts

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
      }
    });
    
    return response.text || '';
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "Failed to generate content");
  }
};

// --- Smart Table Generation / Scraping Simulation ---

export interface ScrapeResult {
  columns: { title: string, type: string, description?: string }[];
  rows: Record<string, any>[];
  metadata: {
    entityType: string;
    confidence: number;
  }
}

export const extractScrapedData = async (urlOrTopic: string, existingColumns: string[] = []): Promise<ScrapeResult> => {
    if (!urlOrTopic || urlOrTopic.trim() === "") throw new Error("URL or topic is required");

    try {
        const columnContext = existingColumns.length > 0 
            ? `
            CRITICAL - EXISTING TABLE STRUCTURE:
            The user already has a table with these columns: ${JSON.stringify(existingColumns)}. 
            
            MAPPING RULES:
            1. If the extracted data fits ANY of the existing columns, YOU MUST USE THE EXACT SAME COLUMN TITLE. 
            2. ALIASES: Map "Cost" -> "Price", "Item Name" -> "Product Name", "Web Link" -> "URL", etc.
            3. Do NOT create new columns for data that logically fits in an existing column.
            4. Only create new column titles if the data is completely distinct from existing columns.
            ` 
            : '';

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `You are a Data Scraper. Your task is to analyze the following website or topic: "${urlOrTopic}" and extract structured data.
            
            ${columnContext}

            TASKS:
            1. Identify the primary list of entities (e.g., specific products, companies, people, locations).
            2. Search for and extract RICH, DETAILED data for at least 10 items. Do not hallucinate; use real search results.
            3. Structure it into a table.
            4. If the data includes "Price", "Cost", or numeric values, ensure they are clean numbers (e.g. 1000 not $1,000).

            Output ONLY valid JSON (no markdown formatting) matching this schema:
            {
                "entityType": "string",
                "columns": [
                    {"title": "string", "type": "text|number|currency|url", "description": "string"}
                ],
                "rows": [
                    { "ColumnTitle": "Value", "ColumnTitle2": "Value" } 
                ],
                "metadata": {
                    "entityType": "string",
                    "confidence": 0.9
                }
            }
            `,
            config: {
                tools: [{ googleSearch: {} }],
                // responseMimeType: 'application/json' 
            }
        });

        let text = response.text || '{}';
        // Clean up markdown code blocks if present
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();
        
        return JSON.parse(text) as ScrapeResult;
    } catch (e) {
        console.error("Scrape Error", e);
        throw e;
    }
};

// --- Chat Agent Tools & Session ---

const createColumnsTool: FunctionDeclaration = {
  name: 'create_columns',
  description: 'Create new columns in the spreadsheet. Use this ONLY if the required columns do not already exist.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      columns: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "The name of the column" },
            type: { type: Type.STRING, description: "One of: text, number, select, ai" },
            description: { type: Type.STRING, description: "Description of what this column holds" }
          },
          required: ['title', 'type']
        }
      }
    },
    required: ['columns']
  }
};

const addRowsTool: FunctionDeclaration = {
  name: 'add_rows',
  description: 'Add new rows of data. Keys must match existing column titles EXACTLY.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      rows: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          description: "A key-value pair object where keys are Column Titles and values are the cell content.",
        }
      }
    },
    required: ['rows']
  }
};

export const createChatSession = () => {
  return ai.chats.create({
    model: 'gemini-2.5-flash', 
    config: {
      systemInstruction: `You are an intelligent Data Agent for a spreadsheet app. 
      Your goal is to help the user find information and organize it into the spreadsheet.
      
      CAPABILITIES:
      1. Search the web (googleSearch).
      2. Find places and location data (googleMaps).
      3. Modify the spreadsheet (create_columns, add_rows).

      RULES:
      - ALWAYS check the "Current Sheet Schema" provided in the context before creating new columns.
      - If a column exists (e.g. "Price"), use it. DO NOT create "Cost" or "Price ($)".
      - When finding data, first ensure columns exist (call create_columns if needed), then add rows.
      - Use 'googleMaps' for queries involving places, locations, addresses, or ratings.
      - Use 'googleSearch' for general knowledge, news, or finding lists.
      `,
      tools: [
        { googleSearch: {} }, 
        { googleMaps: {} }, 
        { functionDeclarations: [createColumnsTool, addRowsTool] }
      ]
    }
  });
};