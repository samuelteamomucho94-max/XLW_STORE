
export async function onRequestPost({ request, env }) {
  const json = (data, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" }
    });

  try {
    const {
      APPWRITE_ENDPOINT,
      APPWRITE_PROJECT_ID,
      APPWRITE_BUCKET_ID,
      APPWRITE_API_KEY
    } = env;

    if (!APPWRITE_ENDPOINT || !APPWRITE_PROJECT_ID ||
        !APPWRITE_BUCKET_ID || !APPWRITE_API_KEY) {
      return json({ error: "Falta configurar Appwrite" }, 500);
    }

    const form = await request.formData();
    const file = form.get("file");

    if (!file || typeof file.arrayBuffer !== "function") {
      return json({ error: "Debes adjuntar el comprobante" }, 400);
    }

    const allowed = ["image/jpeg", "image/png", "image/webp"];

    if (!allowed.includes(file.type)) {
      return json({ error: "Solo se permiten imágenes JPG, PNG o WEBP" }, 400);
    }

    if (file.size > 5 * 1024 * 1024) {
      return json({ error: "La imagen no puede superar 5 MB" }, 400);
    }

    const upload = new FormData();
    upload.append("fileId", crypto.randomUUID());
    upload.append(
      "file",
      new Blob([await file.arrayBuffer()], { type: file.type }),
      file.name || "comprobante"
    );

    const endpoint = APPWRITE_ENDPOINT.replace(/\/+$/, "");

    const response = await fetch(
      `${endpoint}/storage/buckets/${encodeURIComponent(APPWRITE_BUCKET_ID)}/files`,
      {
        method: "POST",
        headers: {
          "X-Appwrite-Project": APPWRITE_PROJECT_ID,
          "X-Appwrite-Key": APPWRITE_API_KEY
        },
        body: upload
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return json({
        error: result.message || "No se pudo guardar el comprobante"
      }, 400);
    }

    return json({
      success: true,
      fileId: result.$id,
      message: "Comprobante guardado"
    }, 201);

  } catch (error) {
    return json({ error: "Error al subir el comprobante" }, 500);
  }
}
