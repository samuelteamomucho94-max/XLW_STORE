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
      return json({ error: "No tienes permiso para entrar" }, 403);
    }

    const response = await fetch(
      `${endpoint}/tablesdb/${encodeURIComponent(database)}/tables/${encodeURIComponent(table)}/rows`,
      {
        headers: {
          "X-Appwrite-Project": project,
          "X-Appwrite-Key": key
        }
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return json({
        error: result.message || "Error al consultar pedidos"
      }, 500);
    }

    return json({
      success: true,
      orders: (result.rows || []).map(order => ({
        ...order,
        proof: order.proof || null
      }))
    });

  } catch (error) {
    return json({ error: "Error interno del servidor" }, 500);
  }
};
