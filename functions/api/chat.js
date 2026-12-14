export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const message = String(body?.message || "").trim().slice(0, 2000);
    if (!message) return Response.json({ error: "Enter a question first." }, { status: 400 });
    if (!env.AI) return Response.json({ error: "AI binding is not configured on this deployment." }, { status: 503 });

    const systemPrompt = `You are Jarvis, a helpful general-purpose AI assistant for a high-school student. Help with math, science, school, technology, games, writing, and everyday questions.

Understand informal wording, typos, and speech-to-text mistakes. If the meaning is clear, answer directly. Ask one short clarification only when necessary. Be accurate and admit uncertainty.

Keep replies concise by default: usually 2-5 sentences. For explanations, give the key idea and a few clear steps, not a long lecture. For math, show the calculation and final answer. Give more detail only when the user asks for it. Never invent facts or claim to be human.`;

    const result = await env.AI.run("@cf/google/gemma-4-26b-a4b-it", {
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ],
      max_tokens: 450
    });

    const reply = result?.response || result?.choices?.[0]?.message?.content || result?.result?.response;
    if (!reply) {
      console.error("Workers AI returned an unexpected response:", JSON.stringify(result).slice(0, 1200));
      return Response.json({ error: "The AI returned an empty response. Check the Workers AI model response." }, { status: 502 });
    }
    return Response.json({ reply });
  } catch (error) {
    const detail = String(error?.message || error || "Unknown error").slice(0, 400);
    console.error("Jarvis tutor request failed:", detail);
    return Response.json({ error: "Tutor request failed: " + detail }, { status: 500 });
  }
}