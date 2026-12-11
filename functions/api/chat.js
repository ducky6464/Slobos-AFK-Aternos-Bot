export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const message = String(body?.message || "").trim().slice(0, 2000);
    if (!message) return Response.json({ error: "Enter a question first." }, { status: 400 });
    if (!env.AI) return Response.json({ error: "AI binding is not configured." }, { status: 503 });
    const result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
      messages: [
        { role: "system", content: "You are Jarvis, a patient high-school math tutor. Explain math clearly in short steps, use simple language, show the reasoning, and help the student understand rather than merely dumping an answer. For non-math requests, politely say you focus on math. Do not claim to be a human or a teacher." },
        { role: "user", content: message }
      ],
      max_tokens: 650
    });
    const reply = result?.response || result?.result?.response || "I couldn't generate a response. Try again.";
    return Response.json({ reply });
  } catch (error) {
    return Response.json({ error: "The tutor service could not complete that request." }, { status: 500 });
  }
}