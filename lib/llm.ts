import { createGoogleGenerativeAI } from "@ai-sdk/google";
import type { LanguageModel } from "ai";

/**
 * Returns the language model to use, configured from environment variables.
 *
 * The Vercel AI SDK is provider-agnostic, so swapping providers is a matter of
 * adding a branch here and setting `LLM_PROVIDER` / `LLM_MODEL` in the env.
 * Default is Google Gemini (free tier).
 */
export function getModel(): LanguageModel {
  const provider = process.env.LLM_PROVIDER ?? "google";
  const modelId = process.env.LLM_MODEL ?? "gemini-2.0-flash";

  switch (provider) {
    case "google": {
      const google = createGoogleGenerativeAI({
        apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
      });
      return google(modelId);
    }
    default:
      throw new Error(
        `Unsupported LLM_PROVIDER "${provider}". Add it to lib/llm.ts.`,
      );
  }
}
