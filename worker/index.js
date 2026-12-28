import { onRequestPost, onRequest } from "../functions/api/subscribe.js";

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    if (pathname === "/api/subscribe") {
      return request.method === "POST"
        ? onRequestPost({ request, env })
        : onRequest({ request, env });
    }

    return new Response("Not found", { status: 404 });
  },
};