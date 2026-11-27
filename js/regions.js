// Areas to draw random points from: [latMin, latMax, lngMin, lngMax, weight].
// The weight is optional (default 1): an area with weight 2 comes up twice as often as one with weight 1.
// Large countries have a higher weight and small territories a lower one, so a micro-state does not
// come up as often as the United States. Where Street View only covers part of a country, the area
// is limited to those zones. Edit freely: misses (no panorama nearby) are simply discarded.
const REGIONS = [
  // ===== Europe =====
  [42.3, 51.1, -4.8, 8.2, 2],       // France
  [41.3, 43.05, 8.5, 9.6, 0.4],     // Corsica
  [36, 43.8, -9.3, 3.3, 2],         // Spain
  [38.6, 40.1, 1.2, 4.4, 0.4],      // Balearic Islands
  [27.6, 29.4, -18.2, -13.4, 0.4],  // Canary Islands
  [36.95, 42.15, -9.5, -6.2],       // Portugal
  [36.9, 39.8, -31.3, -25, 0.3],    // Azores
  [32.6, 33.1, -17.3, -16.6, 0.2],  // Madeira
  [37.9, 47.1, 6.6, 18.5, 2],       // Italy
  [36.65, 38.3, 12.4, 15.65, 0.6],  // Sicily
  [38.85, 41.25, 8.1, 9.8, 0.5],    // Sardinia
  [47.3, 55, 5.9, 15, 2],           // Germany
  [45.8, 47.8, 6, 10.5],            // Switzerland
  [46.4, 49, 9.55, 17.15],          // Austria
  [50, 58.7, -6.2, 1.8, 2],         // Great Britain
  [54, 55.25, -8.2, -5.45, 0.5],    // Northern Ireland
  [51.4, 55.4, -10.5, -6],          // Ireland
  [50.75, 53.5, 3.4, 7.2],          // Netherlands
  [49.5, 51.5, 2.55, 6.4],          // Belgium
  [58, 64, 4.8, 12.5],              // Norway, south
  [64, 71, 10, 31],                 // Northern Scandinavia (Norway, Sweden, Finland)
  [55.3, 64, 11, 24.2],             // Sweden
  [59.8, 64, 21, 31.5],             // Finland
  [54.6, 57.8, 8, 12.7, 0.7],       // Denmark
  [63.3, 66.5, -24, -13.5, 0.5],    // Iceland
  [57.5, 59.7, 21.8, 28.2, 0.5],    // Estonia
  [55.7, 57.95, 21, 28.2, 0.5],     // Latvia
  [53.9, 56.4, 20.95, 26.8, 0.5],   // Lithuania
  [49, 54.8, 14.1, 24.1, 1.5],      // Poland
  [48.55, 51.05, 12.1, 18.85, 0.8], // Czechia
  [47.75, 49.6, 16.85, 22.55, 0.6], // Slovakia
  [45.75, 48.6, 16.1, 22.9, 0.8],   // Hungary
  [45.4, 46.85, 13.4, 16.6, 0.4],   // Slovenia
  [42.4, 46.5, 13.5, 19.4, 0.6],    // Croatia
  [42.55, 45.25, 15.7, 19.6, 0.4],  // Bosnia and Herzegovina
  [42.25, 46.15, 18.85, 23, 0.6],   // Serbia
  [41.85, 43.55, 18.45, 20.35, 0.3], // Montenegro
  [41.85, 43.3, 20, 21.8, 0.3],     // Kosovo
  [40.85, 42.35, 20.45, 23.05, 0.3], // North Macedonia
  [39.65, 42.65, 19.25, 21.05, 0.4], // Albania
  [36.4, 41.75, 20, 26.6, 0.8],     // Greece
  [34.9, 35.7, 23.5, 26.3, 0.3],    // Crete
  [41.25, 44.2, 22.35, 28.6, 0.6],  // Bulgaria
  [43.6, 48.25, 20.25, 29.7],       // Romania
  [45.3, 51.5, 22.1, 35],           // Ukraine
  [34.6, 35.7, 32.25, 34.6, 0.4],   // Cyprus
  [35.8, 36.1, 14.15, 14.6, 0.15],  // Malta
  [49.45, 50.18, 5.73, 6.53, 0.3],  // Luxembourg
  [47.04, 47.28, 9.47, 9.64, 0.15], // Liechtenstein
  [42.42, 42.66, 1.4, 1.79, 0.15],  // Andorra
  [43.72, 43.76, 7.4, 7.44, 0.1],   // Monaco
  [43.89, 43.99, 12.4, 12.52, 0.1], // San Marino
  [36.1, 36.16, -5.37, -5.33, 0.1], // Gibraltar
  [54.05, 54.42, -4.8, -4.3, 0.2],  // Isle of Man
  [49.17, 49.27, -2.26, -2, 0.1],   // Jersey
  [61.4, 62.4, -7.7, -6.2, 0.2],    // Faroe Islands
  [59.9, 60.5, 19.4, 21, 0.15],     // Åland
  [77.9, 78.8, 13.5, 16.6, 0.1],    // Svalbard (Longyearbyen, Barentsburg, Pyramiden)
  [53.85, 53.96, 27.45, 27.65, 0.1], // Belarus: historic centre of Minsk only
  [36, 42, 26, 44, 0.5],            // Turkey (patchy coverage)
  [41, 43.6, 40, 46.7, 0.4],        // Georgia (major cities and towns)

  // ===== Russia and Central Asia =====
  [44, 60, 36, 60, 2],              // European Russia
  [56, 61, 27.8, 36, 0.8],          // Western Russia (St Petersburg, Pskov)
  [54.3, 55.3, 19.6, 22.9, 0.2],    // Kaliningrad
  [51, 58, 60, 110, 0.6],           // Urals and Siberia (Yekaterinburg to Irkutsk)
  [42.8, 49, 131, 136, 0.3],        // Russian Far East
  [42.2, 45.5, 69.5, 80, 0.5],      // Kazakhstan, south-east (Almaty, Shymkent)
  [49, 53.5, 63, 78, 0.5],          // Kazakhstan, north and centre (Astana, Karaganda)
  [43.5, 52, 50.5, 61, 0.3],        // Kazakhstan, west (Aktau, Atyrau, Aktobe)
  [47, 51, 80, 87.5, 0.2],          // Kazakhstan, east (Oskemen, Semey)
  [40, 43, 72, 80, 0.4],            // Kyrgyzstan
  [43.6, 50.6, 103.8, 112, 0.4],    // Mongolia

  // ===== Middle East =====
  [29.5, 33.3, 34.2, 35.9, 0.6],    // Israel and the West Bank
  [33.1, 34.6, 35.1, 36.4, 0.3],    // Lebanon
  [29.4, 32.4, 35, 36.2, 0.2],      // Jordan (cities and sites only)
  [24.85, 25.95, 55, 56.4, 0.4],    // United Arab Emirates, north (Dubai to Ras al-Khaimah and Fujairah)
  [24.45, 26.1, 50.7, 51.7, 0.2],   // Qatar
  [22.4, 24.4, 56, 59.8, 0.3],      // Oman, north
  [25.8, 26.35, 50.3, 50.8, 0.1],   // Bahrain

  // ===== East Asia =====
  [32, 43, 130, 142, 2],            // Japan
  [30.3, 34, 129.5, 132, 0.5],      // Kyushu
  [41.5, 45.5, 140, 145.5, 0.5],    // Hokkaido
  [26, 26.9, 127.5, 128.4, 0.2],    // Okinawa
  [34, 38.6, 126, 129.6],           // South Korea
  [22, 25.3, 120, 122],             // Taiwan
  [22.15, 22.55, 113.8, 114.4, 0.3], // Hong Kong
  [22.1, 22.22, 113.5, 113.6, 0.1], // Macau

  // ===== Southeast Asia =====
  [5.6, 20.5, 97.3, 105.7, 1.2],    // Thailand
  [1.2, 6.8, 99.6, 104.6, 0.7],     // Peninsular Malaysia
  [0.9, 7.4, 109.6, 119.3, 0.5],    // Malaysian Borneo
  [1.2, 1.47, 103.6, 104.05, 0.3],  // Singapore
  [4, 5.1, 114.1, 115.4, 0.1],      // Brunei
  [10.4, 14.7, 102.3, 107.6, 0.6],  // Cambodia
  [8.6, 21.5, 102.2, 109.5, 0.6],   // Vietnam (cities and main roads)
  [14.8, 20.2, 101.9, 106, 0.3],    // Laos (Vientiane, Luang Prabang, Pakse, Savannakhet)
  [13.5, 18.5, 120, 122.2, 0.6],    // Philippines, Luzon
  [6.3, 12.5, 121.8, 126.3, 0.6],   // Philippines, Visayas and Mindanao
  [-5.8, 4, 98, 106, 0.6],          // Sumatra
  [-8.9, -5.9, 105, 115.7],         // Java and Bali
  [-4, 4, 109, 118, 0.4],           // Kalimantan
  [-5.5, 1.5, 119, 125, 0.4],       // Sulawesi
  [-9.3, -8.1, 116, 123, 0.3],      // Lesser Sunda Islands (Lombok to Flores)
  [-9.5, -8.1, 124, 127.4, 0.15],   // Timor-Leste

  // ===== South Asia =====
  [8, 31, 69, 97, 2],               // India
  [6.8, 13.7, 92.2, 94.3, 0.2],     // Andaman and Nicobar Islands
  [6, 9.8, 79.7, 81.9, 0.5],        // Sri Lanka
  [21.3, 24.3, 89.3, 92.2, 0.6],    // Bangladesh
  [26.7, 28.3, 88.8, 92.2, 0.3],    // Bhutan
  [26.4, 30.4, 80.1, 88.2, 0.4],    // Nepal (cities and towns)

  // ===== North America and Caribbean =====
  [24.5, 49.4, -124.8, -66.9, 4],   // United States
  [58.5, 65, -152, -140, 0.5],      // Alaska
  [19, 22.3, -160.3, -154.8, 0.5],  // Hawaii
  [42, 56, -125, -60, 2],           // Southern Canada
  [46.6, 51.7, -59.4, -52.7, 0.4],  // Newfoundland
  [60, 69, -141, -128, 0.4],        // Yukon and Dempster Highway
  [60.5, 70, -54, -45, 0.2],        // Greenland (west coast towns)
  [14.5, 32.7, -118.4, -86.7, 2],   // Mexico
  [13.8, 17.8, -92.2, -88.3, 0.6],  // Guatemala
  [8, 11.2, -85.95, -82.5, 0.4],    // Costa Rica
  [7.2, 9.65, -83.05, -77.2, 0.6],  // Panama
  [18.3, 18.65, -70.1, -69.6, 0.2], // Dominican Republic: Santo Domingo
  [19.35, 19.55, -70.8, -70.55, 0.1], // Dominican Republic: Santiago
  [17.9, 18.5, -67.3, -65.6, 0.4],  // Puerto Rico
  [17.65, 18.45, -65.1, -64.5, 0.15], // US Virgin Islands
  [12, 12.4, -69.2, -68.7, 0.15],   // Curaçao
  [32.2, 32.4, -64.9, -64.6, 0.1],  // Bermuda

  // ===== South America =====
  [-33.8, -14, -58, -39, 2],        // Brazil, south and south-east
  [-15, -3, -46, -34.8],            // Brazil, north-east
  [-16, 4.5, -73.9, -46, 0.8],      // Brazil, centre-west and Amazon
  [-54.9, -22, -73.5, -54, 1.5],    // Argentina
  [-35, -30, -58.5, -53.1, 0.5],    // Uruguay
  [-27.6, -19.3, -62.6, -54.3, 0.4], // Paraguay (major cities and towns)
  [-22.9, -9.7, -69.6, -57.5, 0.5], // Bolivia
  [-30, -17.5, -71, -68.5, 0.6],    // Chile, north
  [-42, -30, -73.8, -70.2],         // Chile, centre and south
  [-55, -42, -75.6, -71, 0.4],      // Chile, Patagonia
  [-18.4, -0.1, -81.3, -68.7],      // Peru
  [-5, 1.4, -81, -75.2, 0.6],       // Ecuador
  [-4.2, 12.5, -79, -66.9],         // Colombia

  // ===== Oceania =====
  [-38.8, -10.7, 113, 153.7, 2],    // Australia
  [-43.6, -40.7, 144.5, 148.4, 0.4], // Tasmania
  [-41.6, -34.5, 172.6, 178.3, 0.7], // New Zealand, North Island
  [-46.7, -40.6, 167, 174.3, 0.7],  // New Zealand, South Island
  [13.2, 13.7, 144.6, 145, 0.15],   // Guam
  [14.9, 15.3, 145.55, 145.85, 0.1], // Northern Mariana Islands (Saipan)
  [-14.4, -14.2, -170.9, -170.55, 0.1], // American Samoa (Tutuila)
  [-25.1, -25, -130.15, -130.05, 0.05], // Pitcairn Islands (Adamstown)
  [-10.6, -10.4, 105.5, 105.75, 0.05], // Christmas Island
  [-12.25, -12, 96.8, 96.95, 0.05], // Cocos (Keeling) Islands

  // ===== Africa =====
  [-34.9, -22.2, 16.4, 32.2, 1.5],  // South Africa (with Lesotho and Eswatini)
  [-26.2, -17.9, 21, 29, 0.5],      // Botswana
  [-28.2, -19.4, 14.3, 20, 0.6],    // Namibia
  [-4.7, 4.6, 33.9, 41.9],          // Kenya
  [-1.5, 4.2, 29.5, 35, 0.6],       // Uganda
  [-2.9, -1, 28.85, 30.9, 0.3],     // Rwanda
  [4.3, 12.2, 2.7, 9.6],            // Nigeria
  [4.7, 11, -3.3, 1.2, 0.8],        // Ghana
  [12.3, 16.7, -17.6, -12, 0.5],    // Senegal
  [33, 37.4, 8, 11.5, 0.5],         // Tunisia
  [-21.4, -20.85, 55.2, 55.85, 0.2], // Réunion
  [0, 0.45, 6.45, 6.77, 0.1]        // São Tomé
];

// Picks a random area, taking the weights into account.
function pickRegion() {
  const weight = r => (r[4] === undefined ? 1 : r[4]);
  let x = Math.random() * REGIONS.reduce((sum, r) => sum + weight(r), 0);
  for (const r of REGIONS) {
    x -= weight(r);
    if (x < 0) return r;
  }
  return REGIONS[REGIONS.length - 1];
}
