module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const origin = req.headers.origin || "";
  if (origin !== "https://the-silver-grove.vercel.app") {
    return res.status(403).json({ error: "Forbidden origin" });
  }

  const text = typeof req.body?.text === "string" ? req.body.text : "";
  if (!text || text.length > 3000) {
    return res.status(400).json({ error: "Text must be between 1 and 3000 characters" });
  }

  for (const host of ["https://translate.cutie.dating", "https://translate.fedilab.app"]) {
    try {
      const upstream = await fetch(host + "/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({ q: text, source: "en", target: "he", format: "text" }),
        signal: AbortSignal.timeout(4000)
      });
      if (!upstream.ok) throw new Error("LibreTranslate HTTP " + upstream.status);
      const payload = await upstream.json();
      if (typeof payload.translatedText === "string" && payload.translatedText) {
        res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
        return res.status(200).json({ translated: payload.translatedText });
      }
      throw new Error("LibreTranslate returned no translation");
    } catch (error) {
      console.warn("LibreTranslate mirror failed", host, String(error?.message || error));
    }
  }

  const endpoints = [
    "https://translate.google.com/translate_a/single",
    "https://translate.googleapis.com/translate_a/single"
  ];
  const attempts = await Promise.allSettled(endpoints.map(async endpoint => {
    const url = new URL(endpoint);
    url.searchParams.set("client", "gtx");
    url.searchParams.set("sl", "en");
    url.searchParams.set("tl", "he");
    url.searchParams.set("dt", "t");
    url.searchParams.set("q", text);

    const upstream = await fetch(url, {
      headers: { "Accept": "application/json", "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(6000)
    });
    if (!upstream.ok) throw new Error("upstream HTTP " + upstream.status);
    const payload = await upstream.json();
    const translated = (payload[0] || []).map(part => part[0] || "").join("");
    if (!translated) throw new Error("empty translation");
    return translated;
  }));
  const winner = attempts.find(result => result.status === "fulfilled");
  if (winner) {
    res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
    return res.status(200).json({ translated: winner.value });
  }
  console.warn("Translation upstreams failed", attempts.map(result =>
    result.status === "rejected" ? String(result.reason?.message || result.reason) : "ok"
  ));
  return res.status(502).json({ error: "Translation service unavailable" });
};
