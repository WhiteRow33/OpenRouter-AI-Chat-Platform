import OpenAI from "openai";
import type { ApiMessage } from "../types/chat";

const openai = new OpenAI({
  apiKey:
    "",
  dangerouslyAllowBrowser: true,
});

export async function sendMsgToOpenAI(
  messages: ApiMessage[]
): Promise<{ text: string }> {
  const res = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [...messages],
    max_tokens: 1000,
  });

  return { text: res.choices[0]?.message?.content ?? "" };
}
