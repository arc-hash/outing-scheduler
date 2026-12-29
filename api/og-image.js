export default async function handler(req, res) {
  const projectId = process.env.VITE_FIREBASE_PROJECT_ID || "outing-scheduler-d59c9";
  const requestedId = typeof req.query?.id === "string" ? req.query.id.trim() : "";

  async function fetchDoc(docId) {
    const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/events/${encodeURIComponent(docId)}`;
    const resp = await fetch(url, { cache: "no-store" });
    if (!resp.ok) return null;
    return resp.json();
  }

  try {
    let doc = null;
    if (requestedId) {
      doc = await fetchDoc(requestedId);
    } else {
      doc = await fetchDoc("main-outing");
      const mainInactive =
        !doc ||
        doc?.fields?.isActive?.booleanValue === false ||
        doc?.fields?.isArchived?.booleanValue === true ||
        !doc?.fields?.imageUrl?.stringValue;

      if (mainInactive) {
        const listUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/events?pageSize=25`;
        const listResp = await fetch(listUrl, { cache: "no-store" });
        if (listResp.ok) {
          const data = await listResp.json();
          const docs = data?.documents || [];
          doc =
            docs.find(
              (d) =>
                d?.fields?.isActive?.booleanValue !== false &&
                d?.fields?.isArchived?.booleanValue !== true &&
                d?.fields?.imageUrl?.stringValue
            ) || doc;
        }
      }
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
    res.setHeader("Content-Length", String(buffer.length));
    res.setHeader("Cache-Control", "public, max-age=60, s-maxage=60");
    res.status(200).send(buffer);
  } catch {
    res.status(500).end("Error loading image");
  }
}
