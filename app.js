// Minimum number of links (movement arrows) the starting point must have.
// 1 = you can move in at least one direction; 0 also allows isolated photos.
const MIN_LINKS = 1;
const MAX_ATTEMPTS = 40;

const $ = id => document.getElementById(id);
let pano, map, sv, actual, startPano, guess, guessMarker, actualMarker, line;
let locked = true, roundId = 0; // roundId: a newer round (or Home) cancels a search still in progress
let mode = "solo", extra = []; // mode: "solo" or "mp" (see multiplayer.js); extra: other players’ markers
let limitSec = 0, timerId = null, endsAt = 0; // limitSec = 0 means no time limit

// ---------- Messages ----------

function showMsg(text, isError) {
  const m = $("msg");
  m.textContent = text;
  m.className = isError ? "err" : "";
  m.hidden = false;
}
const hideMsg = () => { $("msg").hidden = true; };
function showRetry(text) {
  showMsg(text, true);
  $("msg").onclick = () => { $("msg").onclick = null; if (mode === "mp") hideMsg(); else newRound(); };
}

window.gm_authFailure = () => showMsg("Google rejected the API key. Check that it is correct, that Maps JavaScript API is enabled and that billing is active for the project.", true);

// ---------- Load the Google Maps script ----------

const API_KEY = (window.APP_CONFIG || {}).GOOGLE_MAPS_API_KEY;
if (!API_KEY || API_KEY.startsWith("YOUR_")) {
  $("setup").hidden = false;
} else {
  const s = document.createElement("script");
  s.src = "https://maps.googleapis.com/maps/api/js?key=" + encodeURIComponent(API_KEY) + "&callback=initApp&v=weekly";
  s.async = true;
  s.onerror = () => showMsg("Could not load Google Maps. Check your connection.", true);
  document.head.appendChild(s);
}

// ---------- Time limit ----------

function fmt(sec) {
  return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
}

// Home screen controls: max 3:00, seconds in steps of 10, 0:00 = no limit.
function updateTimeControls() {
  const m = Number($("minutes").value);
  if (m === 3) $("seconds").value = "0";
  $("seconds").disabled = m === 3;
  const total = m * 60 + Number($("seconds").value);
  $("timeHint").textContent = total
    ? "Each round lasts " + fmt(total) + (m === 3 ? " (maximum)" : "") + "."
    : "No time limit.";
}
$("minutes").onchange = $("seconds").onchange = updateTimeControls;
updateTimeControls();

function startTimer() {
  stopTimer();
  if (!limitSec) { $("timer").hidden = true; return; }
  endsAt = Date.now() + limitSec * 1000;
  $("timer").hidden = false;
  tick();
  timerId = setInterval(tick, 250);
}

function stopTimer() {
  clearInterval(timerId);
  timerId = null;
}

function tick() {
  const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
  $("timer").textContent = fmt(left);
  $("timer").classList.toggle("low", left <= 10);
  if (left === 0) (mode === "mp" ? mpSubmit() : finishRound(true));
}

// ---------- Finding a random location ----------

function findPanoAt(loc) {
  return new Promise(res => {
    const t = setTimeout(() => res({ status: "TIMEOUT" }), 8000);
    sv.getPanorama({
      location: loc,
      radius: 50000,
      preference: google.maps.StreetViewPreference.NEAREST,
      source: google.maps.StreetViewSource.OUTDOOR
    }, (data, status) => { clearTimeout(t); res({ data, status }); });
  });
}

function isNavigable(data) {
  return (data.links || []).length >= MIN_LINKS;
}

async function findRandomPano(id) {
  let errors = 0;
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    if (id !== roundId) return {};
    const [a, b, c, d] = pickRegion();
    const { data, status } = await findPanoAt({ lat: a + Math.random() * (b - a), lng: c + Math.random() * (d - c) });
    if (status === google.maps.StreetViewStatus.OK && isNavigable(data)) return { data };
    if (status !== google.maps.StreetViewStatus.ZERO_RESULTS && status !== google.maps.StreetViewStatus.OK) {
      console.warn("Street View, unexpected response:", status);
      if (++errors >= 3) return { error: status };
    }
  }
  return {};
}

// ---------- Round flow ----------

function startGame() {
  mode = "solo";
  limitSec = Number($("minutes").value) * 60 + Number($("seconds").value);
  $("home").hidden = true;
  newRound();
}

function goHome() {
  roundId++;
  hideMsg();
  stopTimer();
  locked = true;
  $("timer").hidden = true;
  $("result").hidden = true;
  $("home").hidden = false;
}

// Clears markers and panels left over from the previous round.
function resetRoundUI() {
  guess = null;
  $("confirm").hidden = false;
  $("confirm").disabled = true;
  $("confirm").textContent = "Click the map to place your guess";
  $("result").hidden = true;
  $("mpResult").hidden = true;
  $("guessBox").classList.remove("big", "open");
  [guessMarker, actualMarker, line, ...extra].forEach(o => o && o.setMap(null));
  guessMarker = actualMarker = line = null;
  extra = [];
  map.setCenter({ lat: 25, lng: 10 });
  map.setZoom(2);
}

async function newRound() {
  const id = ++roundId;
  locked = true;
  stopTimer();
  $("timer").hidden = true;
  resetRoundUI();

  showMsg("Looking for a location…");
  const { data, error } = await findRandomPano(id);
  if (id !== roundId) return;
  if (!data) {
    showRetry(error
      ? "Street View is not responding (" + error + "). Open the browser console (F12) for details. Tap to retry."
      : "Couldn’t find a location. Tap to try again.");
    return;
  }
  hideMsg();
  actual = data.location.latLng;
  startPano = data.location.pano;
  pano.setPano(startPano);
  pano.setPov({ heading: Math.random() * 360, pitch: 0 });
  pano.setVisible(true);
  google.maps.event.trigger(pano, "resize");
  locked = false;
  startTimer();
}

// Ends the round: from the Confirm button, or when the time runs out.
function finishRound(timedOut) {
  if (locked) return;
  locked = true;
  stopTimer();
  $("timer").hidden = true;

  actualMarker = new google.maps.Marker({
    map, position: actual, title: "Real location",
    icon: { path: google.maps.SymbolPath.CIRCLE, scale: 9, fillColor: "#d62828", fillOpacity: 1, strokeColor: "#fff", strokeWeight: 3 }
  });

  const bounds = new google.maps.LatLngBounds();
  bounds.extend(actual);
  let headline, detail;

  if (guess) {
    const d = km(actual, guess);
    line = new google.maps.Polyline({
      map, path: [actual, guess], geodesic: true, strokeOpacity: 0,
      icons: [{ icon: { path: "M 0,-1 0,1", strokeOpacity: 1, strokeColor: "#111111", scale: 3 }, offset: "0", repeat: "12px" }]
    });
    bounds.extend(guess);
    headline = d.toLocaleString("en-US", { maximumFractionDigits: d < 10 ? 2 : 0 }) + " km";
    detail = (timedOut ? "Time’s up, guess submitted · " : "") + "from the real location · "
      + score(d).toLocaleString("en-US") + " points out of " + MAX_SCORE.toLocaleString("en-US");
  } else {
    headline = "Time’s up!";
    detail = "No guess placed · 0 points";
  }

  $("resText").querySelector("strong").textContent = headline;
  $("resText").querySelector("span").textContent = detail;
  $("result").hidden = false;
  $("confirm").hidden = true;
  $("guessBox").classList.add("big");

  setTimeout(() => {
    google.maps.event.trigger(map, "resize");
    if (guess) {
      map.fitBounds(bounds, 70);
    } else {
      map.setCenter(actual);
      map.setZoom(5);
    }
  }, 260);
}

// ---------- Setup (called by the Google Maps script) ----------

window.initApp = function () {
  sv = new google.maps.StreetViewService();

  pano = new google.maps.StreetViewPanorama($("pano"), {
    addressControl: false,
    showRoadLabels: false,
    fullscreenControl: false,
    enableCloseButton: false,
    motionTracking: false,
    motionTrackingControl: false,
    linksControl: true,
    clickToGo: true,
    panControl: false,
    zoomControlOptions: { position: google.maps.ControlPosition.LEFT_BOTTOM }
  });

  pano.addListener("status_changed", () => {
    const st = pano.getStatus();
    if (st && st !== google.maps.StreetViewStatus.OK) {
      stopTimer();
      $("timer").hidden = true;
      showRetry("Street View can’t load this location (" + st + "). Tap to pick another.");
    }
  });
  const updateCompass = () => $("rose").setAttribute("transform", "rotate(" + (-pano.getPov().heading) + ")");
  pano.addListener("pov_changed", updateCompass);
  $("compass").onclick = () => pano.setPov({ heading: 0, pitch: pano.getPov().pitch });

  if (!(document.createElement("canvas").getContext("webgl2") || document.createElement("canvas").getContext("webgl"))) {
    console.warn("WebGL not available: Street View may stay black. Turn on hardware acceleration in your browser.");
  }

  map = new google.maps.Map($("map"), {
    center: { lat: 25, lng: 10 },
    zoom: 2,
    minZoom: 2,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: false,
    clickableIcons: false,
    gestureHandling: "greedy",
    draggableCursor: "crosshair"
  });

  map.addListener("click", e => {
    if (locked) return;
    guess = e.latLng;
    if (guessMarker) guessMarker.setPosition(guess);
    else guessMarker = new google.maps.Marker({ map, position: guess });
    $("confirm").disabled = false;
    $("confirm").textContent = "Confirm guess";
  });

  $("confirm").onclick = () => { if (guess) (mode === "mp" ? mpSubmit() : finishRound(false)); };
  $("next").onclick = newRound;
  $("skip").onclick = () => { if (mode === "solo") newRound(); };
  $("homeBtn").onclick = goHome;
  $("start").onclick = startGame;
  $("back").onclick = () => (mode === "mp" ? mpLeave() : goHome());
  $("toggle").onclick = () => $("guessBox").classList.toggle("open");

  $("start").disabled = false;
  $("mpBtn").disabled = false;
  $("mpCreate").disabled = false;
  $("start").textContent = "Start game";
};
