export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Endpoint para leer y guardar los datos del viaje
    if (url.pathname === "/api") {
      if (request.method === "GET") {
        const data = await env.CDMX_KV.get("estado_viaje");
        return new Response(data || "{}", {
          headers: { "Content-Type": "application/json" }
        });
      }

      if (request.method === "POST") {
        const pinRecibido = request.headers.get("X-Pin");
        if (pinRecibido !== env.PIN_EDITAR) {
          return new Response(JSON.stringify({ error: "PIN incorrecto" }), {
            status: 401,
            headers: { "Content-Type": "application/json" }
          });
        }

        const body = await request.text();
        await env.CDMX_KV.put("estado_viaje", body);
        return new Response(JSON.stringify({ ok: true }), {
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    // Para todo lo demás, sirve tu index.html desde /public
    return env.ASSETS.fetch(request);
  }
};