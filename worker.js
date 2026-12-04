export default {
  async fetch(request, env) {
    // 1. Bloquea el acceso a TODO el sitio (HTML y API)
    const auth = request.headers.get("Authorization");
    let autorizado = false;

    if (auth && auth.startsWith("Basic ")) {
      const decodificado = atob(auth.slice(6)); // formato "usuario:contraseña"
      const password = decodificado.split(":").slice(1).join(":");
      if (password === env.PIN_EDITAR) {
        autorizado = true;
      }
    }

    if (!autorizado) {
      return new Response("Acceso restringido", {
        status: 401,
        headers: {
          "WWW-Authenticate": 'Basic realm="Itinerario CDMX"'
        }
      });
    }

    // 2. Ya dentro, lee y guarda en KV sin volver a pedir PIN
    const url = new URL(request.url);
    if (url.pathname === "/api") {
      if (request.method === "GET") {
        const data = await env.CDMX_KV.get("estado_viaje");
        return new Response(data || "{}", {
          headers: { "Content-Type": "application/json" }
        });
      }

      if (request.method === "POST") {
        const body = await request.text();
        await env.CDMX_KV.put("estado_viaje", body);
        return new Response(JSON.stringify({ ok: true }), {
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    // 3. Sirve tu index.html desde /public
    return env.ASSETS.fetch(request);
  }
};