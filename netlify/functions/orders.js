export default async (request) => {
  if (request.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Método no permitido" }),
      { status: 405 }
    );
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

    if (
      !/^\d{7,12}$/.test(String(uid || "")) ||
      !nickname ||
      !packageName ||
      !Number.isInteger(amount) ||
      amount <= 0 ||
      !["nequi", "paypal", "binance"].includes(method) ||
      !whatsapp
    ) {
      return new Response(
        JSON.stringify({ error: "Datos inválidos" }),
        { status: 400 }
      );
    }

    const endpoint = process.env.APPWRITE_ENDPOINT;
    const project = process.env.APPWRITE_PROJECT_ID;
    const database = process.env.APPWRITE_DATABASE_ID;
    const table = process.env.APPWRITE_TABLE_ID;
    const key = process.env.APPWRITE_API_KEY;

    const response = await fetch(
      `${endpoint}/tablesdb/${database}/tables/${table}/rows`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Appwrite-Project": project,
          "X-Appwrite-Key": key
        },
        body: JSON.stringify({
          rowId: crypto.randomUUID()
          data: {
            uid: String(uid),
            nickname: String(nickname).slice(0, 100),
            package: String(packageName).slice(0, 50),
            amount,
            method,
            whatsapp: String(whatsapp).slice(0, 30),
            status: "pendiente",
            createdAt: new Date().toISOString()
          }
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return new Response(
        JSON.stringify({ error: "No se pudo guardar el pedido" }),
        { status: 400 }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Pedido registrado",
        id: result.$id
      }),
      { status: 201 }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: "Error interno" }),
      { status: 500 }
    );
  }
};
