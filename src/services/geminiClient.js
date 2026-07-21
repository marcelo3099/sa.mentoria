import { GoogleGenAI } from '@google/genai';

let genAI = null;

export function getGenAI() {
  if (!genAI) {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error('GEMINI_API_KEY não configurada no arquivo .env');
    }

    genAI = new GoogleGenAI({ apiKey });
  }
  return genAI;
}
