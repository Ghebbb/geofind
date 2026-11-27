// Geographic helpers and scoring. No dependency on the rest of the app.

// Distance in km between two google.maps.LatLng (haversine formula).
function km(a, b) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat() - a.lat()) * r, dLng = (b.lng() - a.lng()) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat() * r) * Math.cos(b.lat() * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// GeoGuessr-style score: MAX_SCORE at zero distance, decaying exponentially.
const MAX_SCORE = 5000;
const SCORE_DECAY_KM = 1492.7;
function score(distanceKm) {
  return Math.round(MAX_SCORE * Math.exp(-distanceKm / SCORE_DECAY_KM));
}
