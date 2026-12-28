const API = "https://emailfig.com/api/v1";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

export async function onRequestPost({ request, env }) {
  let payload = {};
  try { payload = await request.json(); } catch {}
  const { email, company, placement } = payload;

  // Honeypot: real people never fill this in. Pretend success for bots.
  if (company) return json({ ok: true });

  const address = String(email || "").trim();
  if (!EMAIL_RE.test(address) || address.length > 254) {
    return json({ error: "Please enter a valid email address." }, 400);
  }

  const key = env.EMAILFIG_API_KEY;
  const listId = env.EMAILFIG_LIST_ID;
  if (!key || !listId) {
    console.error("EmailFig env vars are missing");
    return json({ error: "Signups are temporarily unavailable." }, 500);
  }

  const ip = request.headers.get("CF-Connecting-IP") || "";

  try {
    const r = await fetch(`${API}/lists/${listId}/contacts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        email_address: address,
        source: `website:${String(placement || "unknown").slice(0, 50)}`,
        tags: ["book-waitlist"],
        consent: { at: new Date().toISOString(), ...(ip && { ip }) },
      }),
    });

    if (r.ok) {
      const { data } = await r.json();
      const membership = data?.lists?.find((l) => l.id === listId);
      return json({ ok: true, pending: membership?.status === "pending" });
    }

    const problem = await r.json().catch(() => ({}));
    const code = String(problem.type || "").split("/").pop();

    if (r.status === 422 && code === "address_unmailable") {
      return json({ error: "That address can't be added. Please try another." }, 422);
    }
    if (r.status === 422 && code === "validation_failed") {
      return json({ error: "Please enter a valid email address." }, 400);
    }
    if (r.status === 429) {
      return json({ error: "We're getting a lot of signups. Please try again in a minute." }, 429);
    }

    console.error("EmailFig error", r.status, code, problem.detail);
    return json({ error: "Something went wrong. Please try again." }, 502);
  } catch (err) {
    console.error("EmailFig request failed", err);
    return json({ error: "Something went wrong. Please try again." }, 502);
  }
}

// Any non-POST request
export const onRequest = () => json({ error: "Method not allowed." }, 405);