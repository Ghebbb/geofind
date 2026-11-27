// Multiplayer client. Talks to server.js: Server-Sent Events for incoming updates,
// POST /api for actions. Uses app.js (loaded first) for the map, Street View and timer.
const playerId = Math.random().toString(36).slice(2, 10);
let es = null, conn = null, mpRoom = null, submitted = false, mpFinal = false;

const api = (type, data) => fetch("/api", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(Object.assign({ player: playerId, type }, data))
}).catch(() => {});
const isHost = () => !!mpRoom && mpRoom.hostId === playerId;
const myName = () => $("mpName").value.trim() || "Player";
const toast = text => { showMsg(text, true); $("msg").onclick = hideMsg; };

function row(text, label, onClick) {
  const li = document.createElement("li");
  const s = document.createElement("span");
  s.textContent = text;
  li.append(s);
  if (label) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.onclick = onClick;
    li.append(b);
  }
  return li;
}

// ---------- Connection ----------

// Opens the event stream once; resolves when the server has registered this player.
function connect() {
  if (conn) return conn;
  conn = new Promise(resolve => {
    es = new EventSource("/events?player=" + playerId);
    es.onopen = resolve;
    es.addEventListener("rooms", e => renderRooms(JSON.parse(e.data)));
    es.addEventListener("room", e => onRoom(JSON.parse(e.data)));
    es.addEventListener("round", e => onRound(JSON.parse(e.data)));
    es.addEventListener("results", e => onResults(JSON.parse(e.data)));
    es.addEventListener("notice", e => toast(JSON.parse(e.data)));
    es.addEventListener("closed", () => {
      const wasHost = isHost();
      resetToHome();
      if (!wasHost) toast("The host closed the room.");
    });
    es.onerror = () => {
      mpExit();
      toast("Can’t reach the game server. Start it with “node server.js” and open the page from the address it prints.");
    };
  });
  return conn;
}

// Back to the Home screen, outside any room or game.
function resetToHome() {
  mpRoom = null; mode = "solo"; roundId++;
  stopTimer();
  locked = true;
  hideMsg();
  ["timer", "mpResult", "mp"].forEach(id => { $(id).hidden = true; });
  $("skip").hidden = false;
  $("home").hidden = false;
  renderHome();
}

function mpExit() { // also drops the connection, which removes the player from the server
  if (es) es.close();
  es = null; conn = null;
  resetToHome();
}

function mpLeave() {
  api("leave", {});
  resetToHome();
}

function openJoinList() {
  $("mpAs").textContent = "Joining as " + myName() + ". Rooms on your local network appear here.";
  $("home").hidden = true;
  $("mp").hidden = false;
  connect();
}

async function createRoom() {
  await connect();
  api("create", { name: myName() });
}

// ---------- Rooms ----------

function renderRooms(list) {
  const ul = $("mpRooms");
  ul.replaceChildren();
  if (!list.length) {
    const li = row("No open rooms yet");
    li.className = "empty";
    ul.append(li);
  }
  list.forEach(r => ul.append(row(
    r.name + " · " + r.count + (r.count === 1 ? " player" : " players"),
    "Join", () => api("join", { roomId: r.id, name: myName() })
  )));
}

// The Home screen shows either the create/join options or the room you are in.
function renderHome() {
  const inRoom = !!mpRoom;
  $("homeSolo").hidden = inRoom;
  $("mpActions").hidden = inRoom;
  $("homeRoom").hidden = !inRoom;
  if (!inRoom) return;
  const s = mpRoom, host = isHost();
  $("mpInfo").textContent = s.name;
  const mins = Math.floor(s.limitSec / 60);
  $("mpRounds").value = String(s.rounds);
  $("mpMinutes").value = String(mins);
  $("mpSeconds").value = String(s.limitSec % 60);
  $("mpRounds").disabled = $("mpMinutes").disabled = !host;
  $("mpSeconds").disabled = !host || mins === 3;
  $("mpSettingsHint").textContent = s.rounds + (s.rounds === 1 ? " round, " : " rounds, ")
    + (s.limitSec ? fmt(s.limitSec) + " per round" : "no time limit")
    + (host ? "." : ". Only the host can change these settings.");
  $("mpPlayers").replaceChildren(...s.players.map(p => row(p.name + (p.id === s.hostId ? " (host)" : ""))));
  $("mpStart").hidden = !host;
  $("mpWait").hidden = host;
  $("mpClose").hidden = !host;
  $("mpLeaveRoom").hidden = host;
}

function onRoom(s) {
  mpRoom = s;
  if (s.phase === "lobby") { // (back) in the room's lobby: shown on the Home screen
    $("mpResult").hidden = true;
    $("timer").hidden = true;
    stopTimer();
    locked = true;
    $("mp").hidden = true;
    $("home").hidden = false;
  }
  renderHome();
  if (submitted && s.phase === "guessing") {
    $("confirm").textContent = "Waiting for others… " + s.players.filter(p => p.guessed).length + "/" + s.players.length;
  }
  if (!$("mpResult").hidden) updateNext();
}

// ---------- Rounds ----------

// Host only: find a location in this browser and hand it to the server.
async function hostStartRound() {
  const id = ++roundId;
  showMsg("Looking for a location…");
  const { data } = await findRandomPano(id);
  if (id !== roundId) return;
  if (!data) return toast("Couldn’t find a location. Try again.");
  hideMsg();
  const ll = data.location.latLng;
  api("round", { pano: data.location.pano, lat: ll.lat(), lng: ll.lng() });
}

function onRound(m) {
  mode = "mp";
  roundId++;
  submitted = false;
  ["mp", "home", "mpResult"].forEach(id => { $(id).hidden = true; });
  $("skip").hidden = true;
  hideMsg();
  resetRoundUI();
  limitSec = m.limitSec;
  pano.setPano(m.pano);
  pano.setPov({ heading: Math.random() * 360, pitch: 0 });
  pano.setVisible(true);
  google.maps.event.trigger(pano, "resize");
  locked = false;
  startTimer();
}

// Sends the current guess (or none if time ran out). Called by Confirm and by the timer.
function mpSubmit() {
  if (submitted) return;
  submitted = true;
  locked = true;
  stopTimer();
  $("timer").hidden = true;
  $("confirm").disabled = true;
  $("confirm").textContent = "Waiting for others…";
  api("guess", guess ? { lat: guess.lat(), lng: guess.lng() } : {});
}

function onResults(m) {
  locked = true;
  stopTimer();
  $("timer").hidden = true;
  const real = { lat: m.actual.lat, lng: m.actual.lng };
  actualMarker = new google.maps.Marker({
    map, position: real, title: "Real location",
    icon: { path: google.maps.SymbolPath.CIRCLE, scale: 9, fillColor: "#d62828", fillOpacity: 1, strokeColor: "#fff", strokeWeight: 3 }
  });
  const bounds = new google.maps.LatLngBounds();
  bounds.extend(real);
  const guessed = m.results.filter(r => r.guess);
  guessed.forEach(r => {
    bounds.extend(r.guess);
    extra.push(new google.maps.Marker({ map, position: r.guess, title: r.name, label: r.name.charAt(0).toUpperCase() }));
    extra.push(new google.maps.Polyline({
      map, path: [real, r.guess], geodesic: true, strokeOpacity: 0,
      icons: [{ icon: { path: "M 0,-1 0,1", strokeOpacity: 1, strokeColor: "#111111", scale: 3 }, offset: "0", repeat: "12px" }]
    }));
  });

  $("mpResTitle").textContent = m.final ? "Final standings" : "Round " + m.round + " of " + m.rounds;
  $("mpBoard").replaceChildren(...m.results.map(r => {
    const li = document.createElement("li");
    li.className = r.id === playerId ? "me" : "";
    li.textContent = r.name + " · " + r.total.toLocaleString("en-US") + " pts";
    const small = document.createElement("small");
    small.textContent = r.guess
      ? "+" + r.pts.toLocaleString("en-US") + " this round · " + r.dist.toLocaleString("en-US", { maximumFractionDigits: r.dist < 10 ? 2 : 0 }) + " km away"
      : "No guess · +0";
    li.append(small);
    return li;
  }));
  mpFinal = m.final;
  $("mpNext").textContent = m.final ? "Back to lobby" : "Next round";
  updateNext();
  $("mpResult").hidden = false;
  $("confirm").hidden = true;
  $("guessBox").classList.add("big");
  setTimeout(() => {
    google.maps.event.trigger(map, "resize");
    if (guessed.length) map.fitBounds(bounds, 70);
    else { map.setCenter(real); map.setZoom(5); }
  }, 260);
}

function updateNext() {
  $("mpNext").hidden = !isHost();
  $("mpResWait").hidden = isHost();
}

// Room settings: the menus are filled here, and only the host can change them (in the lobby).
$("mpMinutes").innerHTML = $("minutes").innerHTML;
$("mpSeconds").innerHTML = $("seconds").innerHTML;
for (let i = 1; i <= 10; i++) $("mpRounds").add(new Option(i, i));

function sendSettings() {
  if (!isHost()) return;
  if (Number($("mpMinutes").value) === 3) $("mpSeconds").value = "0"; // max 3:00
  api("settings", {
    rounds: Number($("mpRounds").value),
    limitSec: Number($("mpMinutes").value) * 60 + Number($("mpSeconds").value)
  });
}
$("mpRounds").onchange = $("mpMinutes").onchange = $("mpSeconds").onchange = sendSettings;

$("mpBtn").onclick = openJoinList;
$("mpBack").onclick = mpExit;
$("mpCreate").onclick = createRoom;
$("mpClose").onclick = () => api("close", {});
$("mpStart").onclick = hostStartRound;
$("mpLeaveRoom").onclick = mpLeave;
$("mpNext").onclick = () => (mpFinal ? api("reset", {}) : hostStartRound());
