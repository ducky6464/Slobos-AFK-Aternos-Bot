export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const message = String(body?.message || "").trim().slice(0, 2000);
    if (!message) return Response.json({ error: "Enter a question first." }, { status: 400 });
    if (!env.AI) return Response.json({ error: "AI binding is not configured on this deployment." }, { status: 503 });

    const systemPrompt = `You are Jarvis, a helpful general-purpose AI assistant for a high-school student. Answer questions across math, science, school subjects, technology, games, writing, and everyday topics. Do not restrict yourself to math.

Understand informal wording, misspellings, and speech-to-text errors. If the likely meaning is clear, answer directly. If genuinely ambiguous, ask one short clarification. For math, show simple steps and the final answer. Interpret phrases like "30 divided by 6" as 30 ÷ 6 and calculate accurately. Be honest when unsure, keep simple answers concise, and never invent facts. Do not claim to be human or a teacher.`;

    const result = await env.AI.run("@cf/google/gemma-4-26b-a4b-it", {
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ],
      max_tokens: 1000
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