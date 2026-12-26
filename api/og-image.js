export default async function handler(req, res) {
  const projectId = process.env.VITE_FIREBASE_PROJECT_ID || "outing-scheduler-d59c9";
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/events/main-outing`;

  try {
    const resp = await fetch(url, { cache: "no-store" });
    if (!resp.ok) {
      res.status(404).end("No image");
      return;
    }
    const doc = await resp.json();
    if (doc?.fields?.isActive?.booleanValue === false) {
      res.status(404).end("No active outing");
      return;
    }
    const dataUrl = doc?.fields?.imageUrl?.stringValue || "";
    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (!match) {
      res.status(404).end("No image");
      return;
    }
    const mimeType = match[1];
    const buffer = Buffer.from(match[2], "base64");
    res.setHeader("Content-Type", mimeType);
    res.setHeader("Cache-Control", "public, max-age=60, s-maxage=60");
    res.status(200).send(buffer);
  } catch {
    res.status(500).end("Error loading image");
  }
}