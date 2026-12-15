
export async function onRequestPost({ request, env }) {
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

    const { id, status } = await request.json();

    if (!id || !["pendiente", "completado", "rechazado"].includes(status)) {
      return json({ error: "Datos inválidos" }, 400);
    }

    const response = await fetch(
      `${endpoint}/tablesdb/${encodeURIComponent(env.APPWRITE_DATABASE_ID)}/tables/${encodeURIComponent(env.APPWRITE_TABLE_ID)}/rows/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-Appwrite-Project": env.APPWRITE_PROJECT_ID,
          "X-Appwrite-Key": env.APPWRITE_API_KEY
        },
        body: JSON.stringify({ data: { status } })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return json({
        error: result.message || "No se pudo actualizar"
      }, 400);
    }

    return json({
      success: true,
      message: "Pedido actualizado"
    });

  } catch (error) {
    return json({ error: "Error interno del servidor" }, 500);
  }
}
