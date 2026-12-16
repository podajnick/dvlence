const recipient = "dvlencemusic@gmail.com";
const limits = { name: 100, email: 254, subject: 200, message: 5000, token: 2048 };
const singleLine = /[\x00-\x1f\x7f-\x9f\u2028\u2029]/;

function validEmail(value) {
    const parts = value.split("@");
    if (parts.length !== 2) return false;
    const [local, domain] = parts;
    return local.length <= 64 && !/^\.|\.$|\.\./.test(local) &&
        /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local) &&
        domain.includes(".") && domain.split(".").every(function(label) {
            return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label);
        });
}

function validPayload(data) {
    if (!data || typeof data !== "object" || Object.keys(data).length !== Object.keys(limits).length) {
        return false;
    }
    for (const [key, limit] of Object.entries(limits)) {
        const value = data[key];
        if (typeof value !== "string" || !value.trim() || value.length > limit) return false;
        if (key !== "message" && singleLine.test(value)) return false;
    }
    return validEmail(data.email) && !data.message.includes("\0") && !/\s/.test(data.token);
}

export default {
    async fetch(request, env) {
        const reject = (status, headers) => Response.json({ accepted: false }, { status, headers });
        if (request.method !== "POST") return reject(405, { Allow: "POST" });
        if (request.url !== "https://contact.internal/api/contact") return reject(403);
        const sender = env.CONTACT_FROM;
        if (!env.TURNSTILE_SECRET?.trim() || !env.EMAIL?.send || !sender ||
            !validEmail(sender) || !sender.endsWith("@dvlencemusic.com")) {
            return reject(503);
        }

        let data;
        try {
            data = await request.json();
        } catch {
            return reject(400);
        }
        if (!validPayload(data)) return reject(400);

        try {
            const verification = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
                method: "POST",
                body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: data.token }),
                signal: AbortSignal.timeout(6000)
            });
            if (!verification.ok) return reject(502);
            const result = await verification.json();
            if (result.success !== true || result.hostname !== "dvlencemusic.com" || result.action !== "contact") {
                return reject(403);
            }

            const sent = await env.EMAIL.send({
                from: sender,
                to: recipient,
                replyTo: data.email,
                subject: data.subject.trim(),
                text: [
                    "Imię: " + data.name.trim(),
                    "Adres e-mail: " + data.email,
                    "Temat: " + data.subject.trim(),
                    "",
                    data.message
                ].join("\n")
            });
            if (typeof sent?.messageId !== "string" || !sent.messageId.trim()) return reject(502);
            return Response.json({ accepted: true });
        } catch (error) {
            return reject(error.name === "TimeoutError" ? 504 : 502);
        }
    }
};
