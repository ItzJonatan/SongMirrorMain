import { GoogleGenAI } from "@google/genai";

// Ensure API key is present
const API_KEY = process.env.API_KEY || '';

const ai = new GoogleGenAI({ apiKey: API_KEY });

export const enhanceMessage = async (text: string): Promise<string> => {
  if (!API_KEY) {
    console.warn("No API Key found for Gemini");
    return text; // Fallback
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Rewrite the following announcement text to be more engaging, clear, and professional. Keep it concise.
      
      Text: "${text}"`,
    });
    
    return response.text?.trim() || text;
  } catch (error) {
    console.error("Error enhancing message:", error);
    return text;
  }
};

export const suggestIceBreaker = async (): Promise<string> => {
  if (!API_KEY) return "Welcome everyone to the session!";

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: "Generate a short, fun, professional welcome message for a team meeting session.",
    });
    return response.text?.trim() || "Welcome to the session!";
  } catch (error) {
    return "Welcome to the session!";
  }
};