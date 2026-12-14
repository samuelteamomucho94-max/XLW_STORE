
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
    const token = request.headers
      .get("Authorization")
      ?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return json({ error: "No has iniciado sesión" }, 401);
    }

    const endpoint = process.env.APPWRITE_ENDPOINT?.replace(/\/+$/, "");
    const project = process.env.APPWRITE_PROJECT_ID;
    const database = process.env.APPWRITE_DATABASE_ID;
    const table = process.env.APPWRITE_TABLE_ID;
    const key = process.env.APPWRITE_API_KEY;

    const authResponse = await fetch(`${endpoint}/account`, {
      headers: {
        "X-Appwrite-Project": project,
        "X-Appwrite-JWT": token
      }
    });

    if (!authResponse.ok) {
      return json({ error: "Sesión inválida o vencida" }, 401);
    }

    const user = await authResponse.json();

    if (user.email !== "samuelteamomucho94@gmail.com") {
      return json({ error: "No tienes permiso" }, 403);
    }

    const { id, status } = await request.json();

    if (!id || !["pendiente", "completado", "rechazado"].includes(status)) {
      return json({ error: "Datos inválidos" }, 400);
    }

    const response = await fetch(
      `${endpoint}/tablesdb/${encodeURIComponent(database)}/tables/${encodeURIComponent(table)}/rows/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-Appwrite-Project": project,
          "X-Appwrite-Key": key
        },
        body: JSON.stringify({ data: { status } })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return json({ error: result.message || "No se pudo actualizar" }, 400);
    }

    return json({ success: true, message: "Pedido actualizado" });

  } catch (error) {
    return json({ error: "Error interno del servidor" }, 500);
  }
};
