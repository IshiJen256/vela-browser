import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const askVelaAi = createServerFn({ method: "POST" })
  .validator(z.object({ question: z.string().trim().min(2).max(300) }))
  .handler(async ({ data, context }) => {
    const prompt = `You are Vela AI, the assistant built into the Vela browser. Answer the user's question directly and accurately in at most 120 words. Prefer a short paragraph, or a few short bullets when a list genuinely helps. Never greet the user, never mention being an AI model, and never add disclaimers.

Question: ${data.question}`;

    const answer = await context.getBase44().asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      add_context_from_internet: true,
      model: "gemini_3_flash",
    });

    return { answer: String(answer || "").trim() };
  });