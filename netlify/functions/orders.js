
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
    const {
      uid,
      nickname,
      package: packageName,
      amount,
      method,
      whatsapp
    } = await request.json();

    // Validar datos
    if (!/^\d{7,12}$/.test(String(uid || ""))) {
      return json({ error: "UID inválido" }, 400);
    }

    if (!nickname || !packageName || !whatsapp) {
      return json({ error: "Faltan datos del pedido" }, 400);
    }

    const prices = {
      "110 diamantes": { cop: 3100, usd: 99 },
      "341 diamantes": { cop: 9800, usd: 308 },
      "572 diamantes": { cop: 15600, usd: 495 },
      "1166 diamantes": { cop: 29600, usd: 919 },
      "2398 diamantes": { cop: 57800, usd: 1820 },
      "6160 diamantes": { cop: 144180, usd: 4540 }
    };

    if (!prices[packageName]) {
      return json({ error: "Paquete no válido" }, 400);
    }

    if (!["nequi", "paypal", "binance"].includes(method)) {
      return json({ error: "Método de pago no válido" }, 400);
    }

    const expectedAmount =
      method === "nequi"
        ? prices[packageName].cop
        : prices[packageName].usd;

    if (amount !== expectedAmount) {
      return json({ error: "Precio incorrecto" }, 400);
    }

    // Configuración de Appwrite
    const endpoint = process.env.APPWRITE_ENDPOINT?.replace(/\/+$/, "");
    const project = process.env.APPWRITE_PROJECT_ID;
    const database = process.env.APPWRITE_DATABASE_ID;
    const table = process.env.APPWRITE_TABLE_ID;
    const key = process.env.APPWRITE_API_KEY;

    if (!endpoint || !project || !database || !table || !key) {
      return json({
        error: "Falta configurar una variable de Appwrite en Netlify"
      }, 500);
    }

    // Crear pedido
    const response = await fetch(
      `${endpoint}/tablesdb/${encodeURIComponent(database)}/tables/${encodeURIComponent(table)}/rows`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Appwrite-Project": project,
          "X-Appwrite-Key": key
        },
        body: JSON.stringify({
          rowId: randomUUID(),
          data: {
            uid: String(uid),
            nickname: String(nickname).slice(0, 100),
            package: packageName,
            amount,
            method,
            whatsapp: String(whatsapp).slice(0, 30),
            status: "pendiente",
            createdAt: new Date().toISOString()
          }
        })
      }
    );

    const responseText = await response.text();
    let result = {};

    try {
      result = JSON.parse(responseText);
    } catch {
      result = {};
    }

    if (!response.ok) {
      return json({
        error: `Appwrite ${response.status}: ${
          result.message || result.type || "Error al guardar el pedido"
        }`
      }, 400);
    }

    return json({
      success: true,
      message: "Pedido registrado",
      id: result.$id
    }, 201);

  } catch (error) {
    return json({
      error: "Error interno al procesar el pedido"
    }, 500);
  }
};
