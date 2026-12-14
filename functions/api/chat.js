export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
    const messages = rawMessages
      .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-12)
      .map(m => ({ role: m.role, content: m.content.trim().slice(0, 1800) }))
      .filter(m => m.content);

    if (!messages.length || messages[messages.length - 1].role !== "user") {
      return Response.json({ error: "Enter a question first." }, { status: 400 });
    }
    if (!env.AI) return Response.json({ error: "AI binding is not configured on this deployment." }, { status: 503 });

    const systemPrompt = `You are Jarvis, a general-purpose AI assistant and patient tutor for a high-school student. Help with math, science, school, technology, games, writing, and everyday questions.

IMPORTANT CONVERSATION RULES:
- Read the full recent conversation. Keep track of the topic and what the user is referring to.
- Follow-up messages such as "explain it simply", "show me", "why?", "do it again", or "ok explain it now" refer to the most recent relevant topic. Do not ask what topic they mean when the conversation already makes it clear.
- If your previous answer was too complicated or incomplete, correct it and explain the same topic more simply. Do not restart with a generic greeting or ask the user to repeat the question.
- If the user asks for a simpler explanation, actually explain the topic in simpler words immediately.
- Understand informal wording, typos, and speech-to-text mistakes. If the meaning is clear, answer directly. Ask one short clarification only when truly necessary.
- For math, teach the actual steps and show a small worked example. Avoid merely listing method names or telling the user what they could do.
- Keep replies concise but complete. Use short numbered steps when useful. Finish the explanation and give the final answer.
- Never claim to have done something you have not done. Never claim to be human.`;

    const result = await env.AI.run("@cf/ibm-granite/granite-4.0-h-micro", {
      messages: [{ role: "system", content: systemPrompt }, ...messages],
      max_tokens: 700
    });
    const reply = result?.response || result?.choices?.[0]?.message?.content || result?.result?.response;
    if (!reply) {
      console.error("Workers AI returned an unexpected response:", JSON.stringify(result).slice(0, 1200));
      return Response.json({ error: "The AI returned an empty response. Try again." }, { status: 502 });
    }
    return Response.json({ reply: String(reply).trim() });
  } catch (error) {
    const detail = String(error?.message || error || "Unknown error").slice(0, 400);
    console.error("Jarvis tutor request failed:", detail);
    return Response.json({ error: "Tutor request failed: " + detail }, { status: 500 });
  }
}
