(function () {
  const ROUTES = { E: ["#0039A6", "#fff"], F: ["#FF6319", "#fff"], M: ["#FF6319", "#fff"], R: ["#FCCC0A", "#000"], "7": ["#B933AD", "#fff"] };
  const DEST = {
    G12: { N: { M: "Forest Hills–71 Av", R: "Forest Hills–71 Av", E: "Jamaica Center", F: "Jamaica–179 St" },
           S: { M: "Middle Village", R: "Bay Ridge–95 St", E: "World Trade Center", F: "Coney Island" } },
    "708": { N: { "7": "Flushing–Main St" }, S: { "7": "34 St–Hudson Yards" } }
  };
  const ORDER = ["708", "G12"];
  const $ = id => document.getElementById(id);
  const fmt = opts => new Intl.DateTimeFormat("en-US", Object.assign({ timeZone: "America/New_York", hour: "numeric", minute: "2-digit" }, opts));
  const shortTime = fmt(), longTime = fmt({ second: "2-digit" });
  const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");

  const config = window.TRAIN_CONFIG;
  const raw = String((config && config.workerUrl) || "").trim();
  const url = /^https:\/\/[^\s/]+\.[^\s]+$/i.test(raw) ? raw.replace(/\/+$/, "") : "";
  let data = null, failed = "", timer = null, busy = false;

  function sample() {
    const at = m => new Date(Date.now() + m * 60000).toISOString();
    const dir = (id, title, list) => ({ id, title, trains: list.map(([route, m]) => ({ route, time: at(m) })) });
    return { stations: [
      { id: "708", name: "90 St–Elmhurst Av", structure: "Elevated", directions: [
        dir("N", "Flushing", [["7", 2], ["7", 8], ["7", 15]]), dir("S", "Manhattan", [["7", 4], ["7", 9], ["7", 16]])] },
      { id: "G12", name: "Grand Av–Newtown", structure: "Underground", directions: [
        dir("N", "Queens-bound", [["R", 3], ["M", 9], ["R", 17]]), dir("S", "Manhattan-bound", [["M", 5], ["R", 11], ["M", 19]])] }
    ] };
  }

  function row(station, dirId, train, soonest) {
    const route = String(train.route);
    const express = route === "7X";
    const base = express ? "7" : route;
    const color = Object.prototype.hasOwnProperty.call(ROUTES, base) ? ROUTES[base] : null;
    const dest = color && DEST[station] && DEST[station][dirId][base];
    const diff = (Date.parse(train.time) - Date.now()) / 1000;
    const mins = diff <= 20 ? "NOW" : diff < 60 ? "Due" : Math.floor(diff / 60) + " min";
    return `<li class="${soonest ? "soonest" : ""}">
      <span class="bullet" ${color ? `style="background:${color[0]};color:${color[1]}"` : ""}>${esc(base)}</span>
      <span class="dest">${esc(dest || "")}${express ? " <b>◆ Express</b>" : ""}</span>
      <span class="when"><div class="mins">${mins}</div><div class="clock">${shortTime.format(new Date(train.time))}</div></span></li>`;
  }

  function board(s) {
    const lists = s.directions.map(d => d.trains.filter(t => Date.parse(t.time) - Date.now() >= -30000).slice(0, 3));
    const first = Math.min(...lists.flat().map(t => Date.parse(t.time)));
    let marked = false;
    const dirs = s.directions.map((d, i) => {
      const rows = lists[i].map(t => {
        const soonest = !marked && Date.parse(t.time) === first;
        if (soonest) marked = true;
        return row(s.id, d.id, t, soonest);
      }).join("");
      return `<h3>${esc(d.title)}</h3>` + (rows ? `<ul>${rows}</ul>` : `<p class="empty">No upcoming trains listed.</p>`);
    }).join("");
    return `<section class="board"><h2>${esc(s.name)}</h2><p class="kind">${esc(s.structure)}</p>
      ${url ? "" : '<p class="tag"><b>Sample — not live</b></p>'}${dirs}
      ${s.id === "708" ? '<p class="note">Express 7 skips 90 St in rush hour. If a train is listed, it stops here.</p>' : ""}</section>`;
  }

  function render() {
    if (!url && Date.parse(data.stations[0].directions[0].trains[0].time) < Date.now()) data = sample();
    $("clock").textContent = longTime.format(new Date());
    if (!data) {
      $("status").textContent = failed ? "" : "Getting live trains…";
      $("banner").hidden = !failed;
      $("banner").textContent = failed ? `Live trains aren’t loading yet. ${failed} Trying again shortly. Worker address: ${url}` : "";
      return;
    }
    if (url) {
      const age = Math.max(0, Math.round((Date.now() - Date.parse(data.fetchedAt)) / 1000));
      $("status").textContent = `Updated ${age}s ago.` + (age > 120 ? " The feed is stale." : "") + (failed ? ` Couldn’t refresh. ${failed}` : "");
      $("banner").hidden = true;
    }
    const stations = ORDER.map(id => data.stations.find(s => s.id === id)).filter(Boolean);
    $("boards").innerHTML = stations.map(board).join('<div class="rail" aria-hidden="true"></div>');
  }

  async function load() {
    if (busy) return;
    busy = true;
    const stop = new AbortController();
    const limit = setTimeout(() => stop.abort(), 12000);
    try {
      const res = await fetch(url, { cache: "no-store", signal: stop.signal });
      let body;
      try { body = await res.json(); } catch (e) { throw new Error("That address did not send train data. Check that worker.js was pasted and deployed."); }
      if (!body.ok) throw new Error(body.error || "The train feed is unavailable.");
      if (!Array.isArray(body.stations)) throw new Error("That address did not send train data.");
      data = body; failed = "";
    } catch (e) {
      failed = e.name === "Error" ? e.message : "Couldn’t reach the worker. Check your connection and the address in config.js.";
    } finally {
      clearTimeout(limit); busy = false; render();
    }
  }

  function start() {
    clearInterval(timer);
    if (url && !document.hidden) { load(); timer = setInterval(load, 20000); }
  }

  if (!url) {
    data = sample();
    $("banner").hidden = false;
    $("banner").textContent = "Sample — not live. " +
      (!config ? "config.js has a typo. Check the quotes and brackets." :
       raw ? "The address in config.js must start with https://" : "Add your worker address to config.js to see real trains.");
  }
  render();
  setInterval(render, 1000);
  document.addEventListener("visibilitychange", () => document.hidden ? clearInterval(timer) : start());
  start();
})();
