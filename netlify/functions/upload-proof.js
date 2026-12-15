
import { randomUUID } from "node:crypto";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" }
  });

export default async (request) => {
  if (request.method !== "POST") {
    return json({ error: "Método no permitido" }, 405);
  }

  try {
    const bucket = process.env.APPWRITE_BUCKET_ID;
    const endpoint = process.env.APPWRITE_ENDPOINT?.replace(/\/+$/, "");
    const project = process.env.APPWRITE_PROJECT_ID;
    const key = process.env.APPWRITE_API_KEY;

    if (!bucket || !endpoint || !project || !key) {
      return json({ error: "Falta configurar Appwrite en Netlify" }, 500);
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
    upload.append("fileId", randomUUID());
    upload.append(
      "file",
      new Blob([await file.arrayBuffer()], { type: file.type }),
      file.name || "comprobante"
    );
    upload.append("permissions", JSON.stringify([]));

    const response = await fetch(
      `${endpoint}/storage/buckets/${encodeURIComponent(bucket)}/files`,
      {
        method: "POST",
        headers: {
          "X-Appwrite-Project": project,
          "X-Appwrite-Key": key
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
};
