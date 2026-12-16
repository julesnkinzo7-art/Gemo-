/**
 * Gemo Studio static asset gateway.
 * All page and client logic remains in the public app assets; secrets stay
 * in Supabase Edge Function secrets and are never exposed through this Worker.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return Response.json({
        ok: true,
        service: "gemo",
        release: "studio-v4"
      }, {
        headers: { "Cache-Control": "no-store" }
      });
    }

    return env.ASSETS.fetch(request);
  }
};
