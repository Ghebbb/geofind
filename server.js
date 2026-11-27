// Local multiplayer server. No dependencies: run it with `node server.js`.
// It serves the app's static files and relays game events between players on the
// same network (Server-Sent Events down, POST /api up). The host's browser picks
// each location (only a browser can query Street View); the server scores guesses.
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os"), { spawn } = require("child_process");

const PORT = process.env.PORT || 3000;
const DEFAULT_ROUNDS = 5;   // rounds per game until the host changes it
const MAX_ROUNDS = 10;      // keep in sync with the Rounds menu in js/multiplayer.js
const GRACE_MS = 1500;      // extra time for late guesses after a round's time limit
const MAX_SCORE = 5000, SCORE_DECAY_KM = 1492.7; // keep in sync with js/geo.js

const players = new Map();  // id -> { id, name, res, roomId }
const rooms = new Map();    // id -> room
const rid = () => Math.random().toString(36).slice(2, 8);
const clampRounds = v => Math.max(1, Math.min(MAX_ROUNDS, Math.round(+v) || DEFAULT_ROUNDS));
const clampLimit = v => Math.max(0, Math.min(180, Math.round(+v / 10) * 10 || 0)); // 0 = no limit, max 3:00
const cleanName = s => String(s || "").trim().slice(0, 20) || "Player";

function km(a, b) {
  const R = 6371, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const score = d => Math.round(MAX_SCORE * Math.exp(-d / SCORE_DECAY_KM));

// ---------- Sending ----------

function push(p, type, data) {
  if (p && p.res) p.res.write("event: " + type + "\ndata: " + JSON.stringify(data) + "\n\n");
}
const sendRoom = (r, type, data) => r.players.forEach(id => push(players.get(id), type, data));
const roomState = r => ({
  id: r.id, name: r.name, hostId: r.hostId, phase: r.phase, round: r.round, rounds: r.rounds, limitSec: r.limitSec,
  players: [...r.players].map(id => ({ id, name: players.get(id).name, guessed: r.guesses.has(id), total: r.totals.get(id) || 0 }))
});
const broadcastRoom = r => sendRoom(r, "room", roomState(r));
const roomList = () => [...rooms.values()].filter(r => r.phase === "lobby")
  .map(r => ({ id: r.id, name: r.name, count: r.players.size }));
function broadcastRooms() {
  const list = roomList();
  players.forEach(p => { if (!p.roomId) push(p, "rooms", list); });
}

// ---------- Game logic ----------

function leave(p) {
  const r = rooms.get(p.roomId);
  p.roomId = null;
  if (!r) return;
  r.players.delete(p.id);
  if (!r.players.size) {
    clearTimeout(r.timer);
    rooms.delete(r.id);
  } else {
    if (r.hostId === p.id) r.hostId = [...r.players][0];
    broadcastRoom(r);
    if (r.phase === "guessing" && r.guesses.size >= r.players.size) finish(r);
  }
  broadcastRooms();
}

function finish(r) {
  if (r.phase !== "guessing") return;
  clearTimeout(r.timer);
  const results = [...r.players].map(id => {
    const g = r.guesses.get(id) || null;
    const dist = g ? km(r.loc, g) : null;
    const pts = g ? score(dist) : 0;
    r.totals.set(id, (r.totals.get(id) || 0) + pts);
    return { id, name: players.get(id).name, guess: g, dist, pts, total: r.totals.get(id) };
  }).sort((a, b) => b.total - a.total);
  r.phase = r.round >= r.rounds ? "final" : "results";
  sendRoom(r, "results", { round: r.round, rounds: r.rounds, actual: r.loc, results, final: r.phase === "final" });
  broadcastRoom(r);
}

function handle(p, m) {
  const r = rooms.get(p.roomId);
  switch (m.type) {
    case "create": {
      leave(p);
      p.name = cleanName(m.name);
      const id = rid();
      const room = { id, name: p.name + "’s room", hostId: p.id, limitSec: 0, rounds: DEFAULT_ROUNDS, players: new Set([p.id]),
        phase: "lobby", round: 0, totals: new Map(), guesses: new Map(), loc: null, timer: null };
      rooms.set(id, room);
      p.roomId = id;
      broadcastRoom(room);
      broadcastRooms();
      break;
    }
    case "join": {
      const t = rooms.get(m.roomId);
      if (!t || t.phase !== "lobby") return push(p, "notice", "That room is no longer open.");
      leave(p);
      p.name = cleanName(m.name);
      t.players.add(p.id);
      p.roomId = t.id;
      broadcastRoom(t);
      broadcastRooms();
      break;
    }
    case "leave":
      leave(p);
      push(p, "rooms", roomList());
      break;
    case "round": { // host only: first round from the lobby, the others from the results
      if (!r || r.hostId !== p.id || !["lobby", "results"].includes(r.phase) || r.round >= r.rounds) break;
      if (typeof m.pano !== "string" || !Number.isFinite(m.lat) || !Number.isFinite(m.lng)) break;
      r.round++;
      r.phase = "guessing";
      r.guesses = new Map();
      r.loc = { lat: m.lat, lng: m.lng };
      broadcastRoom(r);
      broadcastRooms();
      sendRoom(r, "round", { round: r.round, rounds: r.rounds, pano: m.pano.slice(0, 100), limitSec: r.limitSec });
      clearTimeout(r.timer);
      if (r.limitSec) r.timer = setTimeout(() => finish(r), r.limitSec * 1000 + GRACE_MS);
      break;
    }
    case "guess": { // lat/lng missing = the player ran out of time without guessing
      if (!r || r.phase !== "guessing" || r.guesses.has(p.id)) break;
      const ok = Number.isFinite(m.lat) && Number.isFinite(m.lng);
      r.guesses.set(p.id, ok ? { lat: m.lat, lng: m.lng } : null);
      broadcastRoom(r);
      if (r.guesses.size >= r.players.size) finish(r);
      break;
    }
    case "settings": // host only, while the room is in its lobby
      if (r && r.hostId === p.id && r.phase === "lobby") {
        r.rounds = clampRounds(m.rounds);
        r.limitSec = clampLimit(m.limitSec);
        broadcastRoom(r);
      }
      break;
    case "close": // host only: disband the room and send everyone back to the Home screen
      if (r && r.hostId === p.id) {
        clearTimeout(r.timer);
        const members = [...r.players].map(id => players.get(id));
        rooms.delete(r.id);
        members.forEach(m => { m.roomId = null; push(m, "closed", {}); });
        broadcastRooms();
      }
      break;
    case "reset": // host only: back to the lobby after the final standings
      if (r && r.hostId === p.id && r.phase === "final") {
        r.phase = "lobby"; r.round = 0; r.totals = new Map();
        broadcastRoom(r);
        broadcastRooms();
      }
      break;
  }
}

// ---------- HTTP ----------

function sse(req, res, id) {
  if (!id) { res.writeHead(400); return res.end(); }
  res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
  const p = { id, name: "Player", res, roomId: null };
  players.set(id, p);
  req.on("close", () => { p.res = null; leave(p); players.delete(id); });
  push(p, "rooms", roomList());
}
setInterval(() => players.forEach(p => p.res && p.res.write(": ping\n\n")), 15000);

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8" };
function serveStatic(pathname, res) {
  if (pathname === "/") pathname = "/index.html";
  // Only the app's own files are served (not server.js, package.json, .git, ...)
  const ok = pathname === "/index.html" || pathname === "/config.js" || /^\/(css|js)\/[\w.-]+$/.test(pathname);
  const file = path.join(__dirname, pathname);
  if (!ok) { res.writeHead(404); return res.end("Not found"); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "text/plain", "Cache-Control": "no-store" });
    res.end(data);
  });
}

const OPEN = process.argv.includes("--open"); // used by the double-click launchers

// Opens the game in the default browser (Windows, macOS and Linux).
function openBrowser(url) {
  const [cmd, args] = process.platform === "win32" ? ["cmd", ["/c", "start", "", url]]
    : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
  try {
    const p = spawn(cmd, args, { stdio: "ignore", detached: true, windowsHide: true });
    p.on("error", () => {}); // no browser found: the address is printed anyway
    p.unref();
  } catch (e) { /* ignore */ }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (req.method === "GET" && url.pathname === "/events") return sse(req, res, (url.searchParams.get("player") || "").slice(0, 40));
  if (req.method === "POST" && url.pathname === "/api") {
    let body = "";
    req.on("data", c => { body += c; if (body.length > 10000) req.destroy(); });
    req.on("end", () => {
      try {
        const m = JSON.parse(body), p = players.get(m.player);
        if (!p) { res.writeHead(409); return res.end(); }
        handle(p, m);
        res.writeHead(204); res.end();
      } catch (e) { res.writeHead(400); res.end(); }
    });
    return;
  }
  if (req.method === "GET") return serveStatic(url.pathname, res);
  res.writeHead(405); res.end();
});

server.on("error", e => {
  if (e.code !== "EADDRINUSE") throw e;
  console.log("Port " + PORT + " is already in use: GeoFind is probably already running.");
  console.log("To use another port: PORT=4000 node server.js  (Windows PowerShell: $env:PORT=4000; node server.js)");
  if (OPEN) openBrowser("http://localhost:" + PORT);
  setTimeout(() => process.exit(1), 500);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("GeoFind is running.\n  This computer:  http://localhost:" + PORT);
  for (const list of Object.values(os.networkInterfaces()))
    for (const i of list)
      if ((i.family === "IPv4" || i.family === 4) && !i.internal) console.log("  Local network:  http://" + i.address + ":" + PORT);
  console.log("Share the local network address with the other players. Press Ctrl+C to stop.");
  if (OPEN) openBrowser("http://localhost:" + PORT);
});
