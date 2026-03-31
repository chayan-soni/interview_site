const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || "";
const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

// A list of popular free models on OpenRouter
const FREE_MODELS = [
  "google/gemini-2.5-flash-free",
  "mistralai/mistral-7b-instruct:free",
  "qwen/qwen-2-7b-instruct:free",
  "google/gemma-2-9b-it:free",
  "huggingfaceh4/zephyr-7b-beta:free",
  "meta-llama/llama-3.2-3b-instruct:free",
  "meta-llama/llama-3.3-70b-instruct:free"
];

let workingModelIndex = 0;

export interface Message {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function generateChatResponse(messages: Message[]) {
  if (!OPENROUTER_API_KEY) {
    throw new Error("Missing OpenRouter API Key");
  }

  // Fallback engine: Try models in sequence if they return 404/400
  for (let i = workingModelIndex; i < FREE_MODELS.length; i++) {
    const currentModel = FREE_MODELS[i];
    
    const response = await fetch(OPENROUTER_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENROUTER_API_KEY}`,
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "AI Mock Interview",
      },
      body: JSON.stringify({
        model: currentModel,
        messages: messages,
        temperature: 0.7,
        max_tokens: 500,
      }),
    });

    if (response.ok) {
      // Remember the working model for next time to avoid loops
      workingModelIndex = i;
      const data = await response.json();
      return data.choices[0].message.content;
    }

    if (response.status === 401 || response.status === 403) {
       // Only abort completely if it's an Authentication error
       const errorData = await response.json().catch(() => ({}));
       console.error("OpenRouter API Auth Error:", errorData);
       throw new Error(`OpenRouter API Authentication Failed (${response.status})`);
    }

    // For any other error (404, 429 Rate Limit, 500), log warning and continue to next model
    console.warn(`Model ${currentModel} failed with status ${response.status}. Falling back to next...`);
  }

  throw new Error("All configured free OpenRouter models are currently unavailable.");
}
