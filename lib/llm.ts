import { GoogleGenAI } from "@google/genai";
import { ModelConfig } from "./models";

enum Type {
  OBJECT = "OBJECT",
  STRING = "STRING",
  INTEGER = "INTEGER",
}

export async function generateResponse(
  model: ModelConfig,
  prompt: string,
  fileData?: { data: string; mimeType: string }
) {
  if (model.provider === 'openai-compatible') {
    if (!model.apiKey) throw new Error("Missing API Key for " + model.name);
    if (!model.baseUrl) throw new Error("Missing Base URL for " + model.name);

    const content: any[] = [];
    if (prompt) {
      content.push({ type: "text", text: prompt });
    }
    
    if (fileData && fileData.mimeType.startsWith("image/")) {
      content.push({
        type: "image_url",
        image_url: {
          url: `data:${fileData.mimeType};base64,${fileData.data}`
        }
      });
    } else if (fileData) {
      content.push({ type: "text", text: `(Attached file of type ${fileData.mimeType} is not supported by this model)` });
    }

    const response = await fetch(`${model.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${model.apiKey}`
      },
      body: JSON.stringify({
        model: model.id,
        messages: [{ role: "user", content }],
      })
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`API Error: ${response.status} ${err}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }

  // Gemini Provider Logic
  const apiKey = (model.apiKey || process.env.API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY || "").trim();
  const ai = new GoogleGenAI({ apiKey });
  
  const parts: any[] = [];
  if (fileData) {
    parts.push({
      inlineData: {
        data: fileData.data,
        mimeType: fileData.mimeType,
      },
    });
  }
  if (prompt) {
    parts.push({ text: prompt });
  }

  try {
    const response = await ai.models.generateContent({
      model: model.id,
      contents: { parts },
    });

    return response.text;
  } catch (error: any) {
    const errStr = String(error?.message || error);
    if (errStr.includes("API key not valid") || errStr.includes("API_KEY_INVALID")) {
      throw new Error(`Invalid API Key for ${model.name}. Please check your API key in the AI Studio Secrets panel or the Model Manager.`);
    }
    throw error;
  }
}

export async function judgeResponses(
  model: ModelConfig,
  originalPrompt: string,
  responses: { modelName: string; text: string }[],
  fileData?: { data: string; mimeType: string }
) {
  let judgePrompt = `You are an impartial judge evaluating responses to the following prompt:\n\n`;
  judgePrompt += `--- ORIGINAL PROMPT ---\n${originalPrompt || "(No text prompt, see attached file)"}\n\n`;
  judgePrompt += `--- RESPONSES ---\n`;
  responses.forEach((r, i) => {
    judgePrompt += `Response ${i + 1}:\n${r.text}\n\n`;
  });
  
  judgePrompt += `Evaluate all responses based on accuracy, helpfulness, and clarity. 
Provide your reasoning for each, and then cast your final vote for the best response.
You must return a JSON object with the following schema:
{
  "reasoning": "Your detailed reasoning comparing the responses",
  "vote": <integer representing the best response>
}`;

  if (model.provider === 'openai-compatible') {
    if (!model.apiKey) throw new Error("Missing API Key for " + model.name);
    if (!model.baseUrl) throw new Error("Missing Base URL for " + model.name);

    const content: any[] = [];
    if (fileData && fileData.mimeType.startsWith("image/")) {
      content.push({
        type: "image_url",
        image_url: {
          url: `data:${fileData.mimeType};base64,${fileData.data}`
        }
      });
    }
    content.push({ type: "text", text: judgePrompt });

    const response = await fetch(`${model.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${model.apiKey}`
      },
      body: JSON.stringify({
        model: model.id,
        messages: [{ role: "user", content }],
        response_format: { type: "json_object" }
      })
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`API Error: ${response.status} ${err}`);
    }

    const data = await response.json();
    const text = data.choices[0].message.content;
    try {
      return JSON.parse(text);
    } catch (e) {
      console.error("Failed to parse JSON", text);
      return { reasoning: "Failed to parse reasoning.", vote: 1 };
    }
  }

  // Gemini Provider Logic
  const apiKey = (model.apiKey || process.env.API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY || "").trim();
  const ai = new GoogleGenAI({ apiKey });

  const parts: any[] = [];
  if (fileData) {
    parts.push({
      inlineData: {
        data: fileData.data,
        mimeType: fileData.mimeType,
      },
    });
  }
  parts.push({ text: judgePrompt });

  try {
    const response = await ai.models.generateContent({
      model: model.id,
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reasoning: {
              type: Type.STRING,
              description: "Detailed reasoning for the vote",
            },
            vote: {
              type: Type.INTEGER,
              description: "The number of the best response",
            },
          },
          required: ["reasoning", "vote"],
        },
      },
    });

    const text = response.text || "{}";
    try {
      return JSON.parse(text);
    } catch (e) {
      console.error("Failed to parse JSON", text);
      return { reasoning: "Failed to parse reasoning.", vote: 1 };
    }
  } catch (error: any) {
    const errStr = String(error?.message || error);
    if (errStr.includes("API key not valid") || errStr.includes("API_KEY_INVALID")) {
      throw new Error(`Invalid API Key for ${model.name}. Please check your API key in the AI Studio Secrets panel or the Model Manager.`);
    }
    throw error;
  }
}
