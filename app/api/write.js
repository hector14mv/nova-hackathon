// POST /api/write  — drafts one short networking message with Claude Haiku.
// Returns 501 when ANTHROPIC_API_KEY is not set; the page then uses its own template.
import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-haiku-5-5";
const KINDS = {
  intro: "a short message asking the INTERMEDIARY to introduce the SENDER to the TARGET",
  first: "a short first message from the SENDER to the RECIPIENT after both said yes to meeting",
  agenda: "a short personal plan for the SENDER for tonight's event: who to talk to, why, and one opening question each",
  pact: "a short message from the SENDER proposing a referral partnership to the RECIPIENT (sending each other clients)",
  blurb: "a short forwardable note (max 60 words) that the INTERMEDIARY can paste to the TARGET, introducing the SENDER in third person; leave exactly one gap in [brackets] that only the sender can fill, so it is not generic",
  invite: "a short heads-up from the SENDER to the RECIPIENT, whom they met at a past event (see CONTEXT): reconnect warmly, say the sender is attending the next event named in CONTEXT (the sender is not organising it), and ask if the recipient is going too so they can catch up there",
  prevent: "a warm, friendly hello from the SENDER to the RECIPIENT before an event both attend (see CONTEXT): say who the sender is, that they enjoy meeting like-minded people, one concrete reason they would like to meet the recipient, offer to connect before the event or on the day, and ask whether the recipient has been to similar events before",
  givefirst: "a short give-first message from the SENDER to the RECIPIENT: open with the recipient's own goal and a concrete offer of help from the sender, then one specific question about the recipient's career route",
};

const SYSTEM = `You write short, warm, specific professional networking messages for people in Spain.
Rules:
- Write in the language given in LANGUAGE (es = Spanish, en = English, ca = Catalan).
- Max 90 words for a message, max 140 words for an event plan. No subject line, no hashtags, no emojis.
- Mention one concrete shared thing (company, sector, city, goal) taken from the profiles. Never invent facts that are not in the profiles.
- Make it easy to say yes: one clear ask, and a small one (15–20 minutes, a coffee, a call).
- Sound like a person, not like AI: no "I hope this message finds you well", no flattery.
Return only the message text.`;

const LANG_NAMES = { es: "Spanish", en: "English", ca: "Catalan" };
const clean = (v, n = 1500) => String(v ?? "").slice(0, n);

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(501).json({ error: "no_key" });

  const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const kind = KINDS[b.kind] ? b.kind : "first";
  const lang = clean(b.lang, 2) || "es";
  const prompt = [
    `TASK: ${KINDS[kind]}.`,
    `LANGUAGE: ${lang}`,
    `SENDER: ${clean(b.from)}`,
    b.to ? `${kind === "intro" || kind === "blurb" ? "TARGET" : "RECIPIENT"}: ${clean(b.to)}` : "",
    b.via ? `INTERMEDIARY: ${clean(b.via)}` : "",
    b.context ? `CONTEXT: ${clean(b.context, 2500)}` : "",
    `Write the whole message in ${LANG_NAMES[lang] || "Spanish"}, even where the profiles are in another language.`,
  ].filter(Boolean).join("\n\n");

  try {
    const client = new Anthropic();
    const msg = await client.messages.create({
      model: MODEL,
      max_tokens: 1000,
      // Haiku 5.5 thinks by default and can spend all of max_tokens on thinking, returning no text.
      // A short draft needs no thinking ("disabled" is accepted at effort high or below).
      thinking: { type: "disabled" },
      output_config: { effort: "low" },
      system: SYSTEM,
      messages: [{ role: "user", content: prompt }],
    });
    if (msg.stop_reason === "refusal") return res.status(502).json({ error: "refusal" });
    const text = msg.content.filter((c) => c.type === "text").map((c) => c.text).join("").trim();
    if (!text) return res.status(502).json({ error: "empty" }); // the page falls back to its template
    return res.status(200).json({ text, model: MODEL });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return res.status(429).json({ error: "rate_limited" });
    if (err instanceof Anthropic.APIError) return res.status(502).json({ error: `api_${err.status}` });
    return res.status(500).json({ error: "server_error" });
  }
}
