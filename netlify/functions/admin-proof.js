const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" }
  });

export default async (request) => {
  if (request.method !== "GET") {
    return json({ error: "Método no permitido" }, 405);
  }

  try {
    const token = request.headers
      .get("Authorization")
      ?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return json({ error: "No has iniciado sesión" }, 401);
    }

    const endpoint = process.env.APPWRITE_ENDPOINT?.replace(/\/+$/, "");
    const project = process.env.APPWRITE_PROJECT_ID;
    const key = process.env.APPWRITE_API_KEY;
    const bucket = process.env.APPWRITE_BUCKET_ID;

    const auth = await fetch(`${endpoint}/account`, {
      headers: {
        "X-Appwrite-Project": project,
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
      `${endpoint}/storage/buckets/${encodeURIComponent(bucket)}/files/${encodeURIComponent(id)}/view`,
      {
        headers: {
          "X-Appwrite-Project": project,
          "X-Appwrite-Key": key
        }
      }
    );

    if (!response.ok) {
      return json({ error: "No se pudo cargar el comprobante" }, 404);
    }

    return new Response(response.body, {
      status: 200,
      headers: {
        "Content-Type": response.headers.get("Content-Type") || "application/octet-stream",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff"
      }
    });

  } catch (error) {
    return json({ error: "Error interno del servidor" }, 500);
  }
};
