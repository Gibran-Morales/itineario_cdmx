function loginHTML(error = false) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Acceso - CDMX & Concierto</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-950 text-white min-h-screen flex items-center justify-center p-4">
  <form method="POST" action="/login" class="bg-slate-900 border border-slate-800 rounded-2xl p-8 w-full max-w-sm shadow-2xl space-y-5">
    <div class="text-center space-y-1">
      <div class="text-3xl">🔒</div>
      <h1 class="text-xl font-bold tracking-tight">CDMX & Concierto</h1>
      <p class="text-sm text-slate-400">Ingresa el PIN para entrar</p>
    </div>

    ${error ? '<p class="text-sm text-red-400 bg-red-950/50 border border-red-800/60 rounded-lg p-2.5 text-center">PIN incorrecto. Intenta de nuevo.</p>' : ''}

    <!-- NUEVO: Campo de usuario oculto para que Google Password Manager detecte el login -->
    <input type="text" name="username" value="CDMX" autocomplete="username" class="sr-only" tabindex="-1">

    <input
      type="password"
      name="pin"
      autocomplete="current-password"
      placeholder="Escribe tu PIN..."
      required
      autofocus
      class="w-full bg-slate-950 border border-slate-700 focus:border-indigo-500 focus:outline-none rounded-xl px-4 py-3 text-center text-lg tracking-widest"
    >

    <button
      type="submit"
      class="w-full bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] transition font-semibold py-3 rounded-xl"
    >
      Entrar
    </button>
  </form>
</body>
</html>`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // NUEVO: Cerrar sesión (borra la cookie inmediatamente)
    if (url.pathname === "/logout") {
      return new Response(null, {
        status: 302,
        headers: {
          "Location": "/",
          "Set-Cookie": "cdmx_auth=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0"
        }
      });
    }

    // 1. Procesar el envío del formulario de login
    if (url.pathname === "/login" && request.method === "POST") {
      const formData = await request.formData();
      const pin = formData.get("pin");

      if (pin === env.PIN_EDITAR) {
        return new Response(null, {
          status: 302,
          headers: {
            "Location": "/",
            "Set-Cookie": `cdmx_auth=${encodeURIComponent(env.PIN_EDITAR)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`
          }
        });
      }

      return new Response(loginHTML(true), {
        status: 401,
        headers: { "Content-Type": "text/html; charset=utf-8" }
      });
    }

    // 2. Verificar si ya tiene la cookie válida
    const cookieHeader = request.headers.get("Cookie") || "";
    const cookies = Object.fromEntries(
      cookieHeader.split(";").map(c => c.trim().split("=")).filter(p => p.length === 2)
    );
    const autorizado = cookies.cdmx_auth && decodeURIComponent(cookies.cdmx_auth) === env.PIN_EDITAR;

    if (!autorizado) {
      if (url.pathname === "/api") {
        return new Response(JSON.stringify({ error: "No autorizado" }), {
          status: 401,
          headers: { "Content-Type": "application/json" }
        });
      }
      return new Response(loginHTML(false), {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" }
      });
    }

    // 3. Endpoints de KV (ya autenticado)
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

    // 4. Servir tu index.html desde /public
    return env.ASSETS.fetch(request);
  }
};