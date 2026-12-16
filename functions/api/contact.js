const maxBytes = 40 * 1024;

export async function onRequest({ request, env }) {
    const reject = (status, headers) => Response.json({ accepted: false }, { status, headers });

    if (request.method !== "POST") return reject(405, { Allow: "POST" });
    const origin = new URL(request.url).origin;
    if (origin !== "https://dvlencemusic.com" || request.headers.get("Origin") !== origin) {
        return reject(403);
    }
    const type = request.headers.get("Content-Type") || "";
    if (type.split(";")[0].trim().toLowerCase() !== "application/json") return reject(415);
    if (!env.CONTACT_WORKER?.fetch) return reject(503);
    if (!request.body) return reject(400);
    if (Number(request.headers.get("Content-Length")) > maxBytes) return reject(413);

    // Enforce the limit even when the browser or a proxy omits Content-Length.
    const reader = request.body.getReader();
    const body = new Uint8Array(maxBytes);
    let size = 0;
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (size + value.length > maxBytes) {
                await reader.cancel();
                return reject(413);
            }
            body.set(value, size);
            size += value.length;
        }
    } catch {
        return reject(400);
    }

    try {
        // Only the private Worker has access to Turnstile and Email Sending.
        return await env.CONTACT_WORKER.fetch("https://contact.internal/api/contact", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: body.subarray(0, size)
        });
    } catch {
        return reject(502);
    }
}
