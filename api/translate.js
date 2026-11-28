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

  const endpoints = [
    "https://translate.google.com/translate_a/single",
    "https://translate.googleapis.com/translate_a/single"
  ];
  for (const endpoint of endpoints) {
    try {
      const url = new URL(endpoint);
      url.searchParams.set("client", "gtx");
      url.searchParams.set("sl", "en");
      url.searchParams.set("tl", "he");
      url.searchParams.set("dt", "t");
      url.searchParams.set("q", text);

      const upstream = await fetch(url, {
        headers: { "Accept": "application/json", "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(4000)
      });
      if (!upstream.ok) continue;
      const payload = await upstream.json();
      const translated = (payload[0] || []).map(part => part[0] || "").join("");
      if (!translated) continue;

      res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
      return res.status(200).json({ translated });
    } catch {
      // Try the alternate Google Translate host within the same bounded request.
    }
  }

  return res.status(502).json({ error: "Translation service unavailable" });
};
