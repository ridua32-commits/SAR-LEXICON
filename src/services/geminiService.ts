import { GoogleGenAI, Type } from "@google/genai";
import { WordEntry } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function fetchWordDefinition(query: string): Promise<WordEntry | null> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Provide information for the English word "${query}" for an IELTS student.
      Include a Bengali translation, a clear English definition, synonyms, antonyms, and 3 high-quality example sentences.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            word: { type: Type.STRING },
            part_of_speech: { type: Type.STRING },
            meaning_bn: { type: Type.STRING },
            definition_en: { type: Type.STRING },
            synonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
            antonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
            examples: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ["word", "part_of_speech", "meaning_bn", "definition_en", "synonyms", "antonyms", "examples"],
        },
      },
    });

    const data = JSON.parse(response.text);
    return {
      ...data,
      id: `ai-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    };
  } catch (error) {
    console.error("Error fetching word from Gemini:", error);
    return null;
  }
}
