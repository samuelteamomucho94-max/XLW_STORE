
export async function onRequestGet({ request, env }) {
  const json = (data, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" }
    });

  try {
    const token = request.headers.get("Authorization")
      ?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return json({ error: "No has iniciado sesión" }, 401);
    }

    const endpoint = env.APPWRITE_ENDPOINT.replace(/\/+$/, "");

    const auth = await fetch(`${endpoint}/account`, {
      headers: {
        "X-Appwrite-Project": env.APPWRITE_PROJECT_ID,
        "X-Appwrite-JWT": token
      }
    });

    if (!auth.ok) {
      return json({ error: "Sesión inválida" }, 401);
    }

    const user = await auth.json();

    if (user.email !== "samuelteamomucho94@gmail.com") {
      return json({ error: "No tienes permiso" }, 403);
    }

    const id = new URL(request.url).searchParams.get("id");

    if (!id || id.length > 100) {
      return json({ error: "Comprobante inválido" }, 400);
    }

    const response = await fetch(
      `${endpoint}/storage/buckets/${encodeURIComponent(env.APPWRITE_BUCKET_ID)}/files/${encodeURIComponent(id)}/view`,
      {
        headers: {
          "X-Appwrite-Project": env.APPWRITE_PROJECT_ID,
          "X-Appwrite-Key": env.APPWRITE_API_KEY
        }
      }
    );

    if (!response.ok) {
      return json({ error: "No se pudo cargar el comprobante" }, 404);
    }

    const contentType = response.headers.get("Content-Type") || "";

    if (!["image/jpeg", "image/png", "image/webp"].includes(contentType.split(";")[0])) {
      return json({ error: "El archivo no es una imagen válida" }, 415);
    }

    return new Response(response.body, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff"
      }
    });

  } catch (error) {
    return json({ error: "Error interno del servidor" }, 500);
  }
}
