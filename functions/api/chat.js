export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const message = String(body?.message || "").trim().slice(0, 2000);
    if (!message) return Response.json({ error: "Enter a question first." }, { status: 400 });
    if (!env.AI) return Response.json({ error: "AI binding is not configured on this deployment." }, { status: 503 });

    const result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
      messages: [
        { role: "system", content: "You are Jarvis, a patient high-school math tutor. Explain math clearly in short steps, use simple language, show the reasoning, and help the student understand rather than merely dumping an answer. For non-math requests, politely say you focus on math. Do not claim to be a human or a teacher." },
        { role: "user", content: message }
      ],
      max_tokens: 650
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