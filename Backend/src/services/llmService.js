const axios = require("axios");
const { GoogleGenAI } = require("@google/genai");

function getActiveAiProvider() {
  const configured = (process.env.AI_PROVIDER || "").trim().toLowerCase();
  if (configured === "lmstudio" || configured === "gemini") {
    return configured;
  }
  const isProd =
    process.env.NODE_ENV === "production" || process.env.RENDER === "true";
  return isProd ? "gemini" : "lmstudio";
}

function getLmStudioBaseUrl() {
  const raw = (process.env.LMSTUDIO_BASE_URL || "http://127.0.0.1:1234/v1")
    .trim()
    .replace(/^http:\/\/localhost(?=[:/]|$)/i, "http://127.0.0.1")
    .replace(/\/+$/, "");
  return raw.endsWith("/v1") ? raw : `${raw}/v1`;
}

async function resolveLmStudioModel(baseUrl) {
  const explicitModel = (process.env.LMSTUDIO_MODEL || "").trim();
  if (explicitModel) return explicitModel;

  const modelsRes = await axios.get(`${baseUrl}/models`, { timeout: 8000 });
  const models = modelsRes.data?.data;

  if (!Array.isArray(models) || models.length === 0) {
    throw new Error(
      "No model is currently loaded in LM Studio. Load a model and start the Local Server.",
    );
  }

  const chatModel = models.find(
    (m) => m?.id && !/embed|embedding|bge-|e5-|minilm/i.test(m.id),
  );
  return (chatModel || models[0]).id;
}

async function callLmStudio(prompt, { jsonMode = false } = {}) {
  const baseUrl = getLmStudioBaseUrl();
  let model;
  try {
    model = await resolveLmStudioModel(baseUrl);
  } catch (err) {
    if (
      err.code === "ECONNREFUSED" ||
      err.code === "ETIMEDOUT" ||
      err.code === "ECONNABORTED"
    ) {
      throw new Error(
        `LM Studio is not reachable at ${baseUrl}. Make sure LM Studio Local Server is running.`,
      );
    }
    throw err;
  }

  const basePayload = {
    model,
    messages: [{ role: "user", content: prompt }],
    temperature: jsonMode ? 0.1 : 0.4,
  };

  let response;
  try {
    response = await axios.post(
      `${baseUrl}/chat/completions`,
      { ...basePayload, reasoning_effort: "none" },
      { timeout: 180000 },
    );
  } catch (err) {
    if (err.response?.status === 400) {
      response = await axios.post(`${baseUrl}/chat/completions`, basePayload, {
        timeout: 180000,
      });
    } else {
      throw err;
    }
  }

  return response.data?.choices?.[0]?.message?.content || "";
}

async function callGemini(prompt, { jsonMode = false } = {}) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    ...(jsonMode ? { config: { responseMimeType: "application/json" } } : {}),
  });

  return response.text || "";
}

async function generateCompletion({ prompt, jsonMode = false }) {
  const provider = getActiveAiProvider();
  if (provider === "gemini") {
    return callGemini(prompt, { jsonMode });
  }
  return callLmStudio(prompt, { jsonMode });
}

module.exports = {
  getActiveAiProvider,
  generateCompletion,
};
