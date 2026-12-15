
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" }
  });

export async function onRequestPost({ request, env }) {
  try {
    const {
      uid,
      nickname,
      package: packageName,
      amount,
      method,
      whatsapp,
      proof
    } = await request.json();

    if (!/^\d{7,12}$/.test(String(uid || ""))) {
      return json({ error: "UID inválido" }, 400);
    }

    if (!nickname || !packageName || !whatsapp || !proof) {
      return json({
        error: "Debes completar todos los datos y adjuntar el comprobante"
      }, 400);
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

    if (Number(amount) !== expectedAmount) {
      return json({ error: "Precio incorrecto" }, 400);
    }

    const {
      APPWRITE_ENDPOINT,
      APPWRITE_PROJECT_ID,
      APPWRITE_DATABASE_ID,
      APPWRITE_TABLE_ID,
      APPWRITE_BUCKET_ID,
      APPWRITE_API_KEY
    } = env;

    if (
      !APPWRITE_ENDPOINT ||
      !APPWRITE_PROJECT_ID ||
      !APPWRITE_DATABASE_ID ||
      !APPWRITE_TABLE_ID ||
      !APPWRITE_BUCKET_ID ||
      !APPWRITE_API_KEY
    ) {
      return json({ error: "Falta configurar Appwrite" }, 500);
    }

    const endpoint = APPWRITE_ENDPOINT.replace(/\/+$/, "");

    const fileResponse = await fetch(
      `${endpoint}/storage/buckets/${encodeURIComponent(APPWRITE_BUCKET_ID)}/files/${encodeURIComponent(proof)}`,
      {
        headers: {
          "X-Appwrite-Project": APPWRITE_PROJECT_ID,
          "X-Appwrite-Key": APPWRITE_API_KEY
        }
      }
    );

    if (!fileResponse.ok) {
      return json({ error: "El comprobante no existe o no es válido" }, 400);
    }

    const response = await fetch(
      `${endpoint}/tablesdb/${encodeURIComponent(APPWRITE_DATABASE_ID)}/tables/${encodeURIComponent(APPWRITE_TABLE_ID)}/rows`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Appwrite-Project": APPWRITE_PROJECT_ID,
          "X-Appwrite-Key": APPWRITE_API_KEY
        },
        body: JSON.stringify({
          rowId: crypto.randomUUID(),
          data: {
            uid: String(uid),
            nickname: String(nickname).slice(0, 100),
            package: packageName,
            amount: Number(amount),
            method,
            whatsapp: String(whatsapp).slice(0, 30),
            status: "pendiente",
            createdAt: new Date().toISOString(),
            proof: String(proof)
          }
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return json({
        error: result.message || "Error al guardar el pedido"
      }, 400);
    }

    return json({
      success: true,
      message: "Pedido registrado",
      id: result.$id
    }, 201);

  } catch (error) {
    return json({ error: "Error interno al procesar el pedido" }, 500);
  }
}
