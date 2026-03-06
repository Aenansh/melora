export type ModelConfig = {
  id: string;
  name: string;
  provider: 'gemini' | 'openai-compatible';
  apiKey?: string;
  baseUrl?: string;
};

export const DEFAULT_MODELS: ModelConfig[] = [
  { id: "gemini-3.1-pro-preview", name: "Gemini 3.1 Pro", provider: "gemini" },
  { id: "gemini-3-flash-preview", name: "Gemini 3 Flash", provider: "gemini" },
  { id: "gemini-3.1-flash-lite-preview", name: "Gemini 3.1 Flash Lite", provider: "gemini" },
];
