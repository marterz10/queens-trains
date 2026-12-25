const STATIONS = [
  { id: "G12", name: "Grand Av–Newtown", feedName: "Grand Av-Newtown", structure: "Underground", titles: { N: "Queens-bound", S: "Manhattan-bound" } },
  { id: "708", name: "90 St–Elmhurst Av", feedName: "90 St-Elmhurst Av", structure: "Elevated", titles: { N: "Flushing", S: "Manhattan" } }
];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "*" };
let memory = null; // backup 15-second cache

function reply(body, status) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": status === 200 ? "public, max-age=15" : "no-store" } });
}

async function station(s) {
  const res = await fetch("https://api.wheresthefuckingtrain.com/by-id/" + s.id, { signal: AbortSignal.timeout(8000), headers: { "User-Agent": "queens-trains personal board" } });
  if (!res.ok) throw new Error("bad status");
  const json = await res.json();
  const found = json.data && json.data[0];
  if (!found || !Array.isArray(found.N) || !Array.isArray(found.S)) throw new Error("bad shape");
  if (Date.now() - Date.parse(json.updated) > 300000) throw new Error("stale");
  const directions = ["N", "S"].map(id => ({
    id, title: s.titles[id],
    trains: found[id]
      .filter(t => Date.parse(t.time) >= Date.now() - 60000)
      .sort((a, b) => Date.parse(a.time) - Date.parse(b.time))
      .slice(0, 4)
      .map(t => ({ route: t.route, time: t.time }))
  }));
  return { id: s.id, name: s.name, feedName: s.feedName, structure: s.structure, directions };
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (request.method !== "GET") return reply({ ok: false, error: "Only GET is allowed." }, 405);
    const key = new Request(new URL("/", request.url).toString());
    if (memory && memory.until > Date.now()) return reply(memory.body, 200);
    const cached = await caches.default.match(key);
    if (cached) return cached;
    try {
      const stations = await Promise.all(STATIONS.map(station));
      const body = { ok: true, source: "live", fetchedAt: new Date().toISOString(), stations };
      memory = { body, until: Date.now() + 15000 };
      const response = reply(body, 200);
      ctx.waitUntil(caches.default.put(key, response.clone()));
      return response;
    } catch (e) {
      return reply({ ok: false, error: "The public train feed is not answering with fresh times right now." }, 502);
    }
  }
};
