// Serves the chart API and the static files from public/, all behind one password.

const CHART_ID_PATTERN = /^chrt_[0-9a-zA-Z]{27}$/;
// keeps a single chart well under the 25 MiB KV value limit
const CHART_MAX_BYTES = 1024 * 1024;

export default {
    /**
     * @param {Request} req
     * @param {{ CHARTS: KVNamespace, ASSETS: Fetcher, PASSWORD: string }} env
     */
    async fetch(req, env) {
        const url = new URL(req.url);

        // before the password check, so it's never asked for over plain http
        if (url.protocol == "http:") {
            url.protocol = "https:";
            return Response.redirect(url, 301);
        }

        // with PASSWORD unset nobody gets in
        const authorization = `Basic ${btoa(`ben:${env.PASSWORD}`)}`;
        if (!env.PASSWORD || req.headers.get("authorization") != authorization) {
            return new Response("unauthorized", {
                status: 401,
                headers: { "www-authenticate": 'Basic realm="deskribe"' },
            });
        }

        // /canvas/<chart_id> is one page, the chart id is read client side
        if (url.pathname.startsWith("/canvas/")) {
            return env.ASSETS.fetch(new URL("/canvas", url));
        }

        if (url.pathname == "/api/charts") {
            if (req.method != "GET") return method_not_allowed();
            const ids = [];
            let cursor;
            do {
                const page = await env.CHARTS.list({ cursor });
                for (const key of page.keys) ids.push(key.name);
                cursor = page.list_complete ? undefined : page.cursor;
            } while (cursor);
            return Response.json(ids);
        }

        const prefix = "/api/charts/";
        if (!url.pathname.startsWith(prefix)) return env.ASSETS.fetch(req);
        const id = decodeURIComponent(url.pathname.slice(prefix.length));
        if (!CHART_ID_PATTERN.test(id)) {
            return new Response("invalid chart id", { status: 400 });
        }

        switch (req.method) {
            case "GET": {
                const chart = await env.CHARTS.get(id);
                if (chart == null) {
                    return new Response("not found", { status: 404 });
                }
                return new Response(chart, {
                    headers: { "content-type": "application/json" },
                });
            }
            case "PUT": {
                const body = await req.text();
                if (body.length > CHART_MAX_BYTES) {
                    return new Response("chart too large", { status: 413 });
                }
                let chart;
                try {
                    chart = JSON.parse(body);
                } catch {
                    return new Response("invalid json", { status: 400 });
                }
                if (chart?.id != id) {
                    return new Response("chart id does not match url", { status: 400 });
                }
                await env.CHARTS.put(id, body);
                return new Response(null, { status: 204 });
            }
            case "DELETE": {
                await env.CHARTS.delete(id);
                return new Response(null, { status: 204 });
            }
            default:
                return method_not_allowed();
        }
    },
};

function method_not_allowed() {
    return new Response("method not allowed", { status: 405 });
}
