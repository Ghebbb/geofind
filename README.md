# GeoFind

GeoFind is a GeoGuessr-style game. You are dropped at a random spot on Google Street View, you look around and move along the road, then you click on a world map to guess where you are. When you confirm, you see how far you were and how many points you earned (up to 5,000).

You can play alone, or on your **local network** with friends: one person runs the game on their computer, and everyone else just opens a web address in their browser, **without downloading or installing anything**.

It is a small app made of plain HTML, CSS and JavaScript, plus a tiny Node.js server for multiplayer. There is no build step and no `npm install`.

## Contents

- [How it works](#how-it-works)
- [What you need](#what-you-need)
- [Get a Google Maps API key](#get-a-google-maps-api-key)
- [Download GeoFind](#download-geofind)
- [Set up and start](#set-up-and-start)
- [Play on your local network](#play-on-your-local-network)
- [Customizing](#customizing)
- [Project structure](#project-structure)
- [Troubleshooting](#troubleshooting)
- [Publishing on GitHub](#publishing-on-github)

## How it works

### Solo game

1. On the **Home** screen you can set a time limit per round (0 to 3 minutes, seconds in steps of 10; 0:00 means no limit) and press **Start game**.
2. GeoFind picks a random point inside one of the areas listed in `js/regions.js`, asks Google for the nearest outdoor Street View panorama and keeps it only if you can move from there (isolated photos are discarded). If nothing is found, it tries another point.
3. You see Street View full screen. Move along the road with the white arrows, by clicking the road or with the arrow keys; the compass in the top-right corner turns with you and, when clicked, points the view north.
4. The world map is in the bottom-right corner. It grows when you hover over it (or with the ⤢ button on touch screens). Click it to place your guess, then press **Confirm guess**.
5. The map shows the real location, your guess and a line between them, with the distance in km and your score. If the time runs out, a guess you already placed is submitted automatically; otherwise the round ends with 0 points.
6. Press **Next round** (same time limit) or **Home** (to change it).

The distance is measured from the **starting point** of the round, even if you moved away from it. The score is `5000 × e^(−distance / 1492.7 km)`, so it falls quickly as the distance grows.

### Multiplayer

```
 Each player's browser ── Maps JavaScript API (your key) ──▶ Google Maps / Street View
          │
          └── game events ──▶ server.js on the host's computer
```

- The host runs `server.js`. It serves the game's files and relays events between players (Server-Sent Events to the browsers, `POST /api` back). It needs no extra libraries.
- Players create and join **rooms**. The host of a room chooses the number of rounds (1 to 10) and the time limit, and starts every round.
- Only a browser can query Street View, so the **host's browser picks each location** and sends its panorama ID to the server, which passes it on to everyone in the room. Everybody sees the same place and guesses on their own map.
- The **server calculates distances and scores**. When all players have guessed (or time runs out) everyone sees the scoreboard with the points of the round and the total.
- Every browser loads Google Maps directly from Google, using the API key served by the host's computer. **Usage is therefore billed to the key's owner**, whoever plays.

## What you need

| Who | What |
| --- | --- |
| The person running the game (host) | Node.js 16 or newer, a Google Maps API key, and this project |
| Everyone else on the network | Only a modern web browser (phones and tablets included) |
| Solo play | Same as the host, but no network is needed |

## Get a Google Maps API key

GeoFind uses Google's Maps JavaScript API for the map and for Street View. Google requires a **billing-enabled project**, otherwise Street View does not load and you see the error "You must enable Billing on the Google Cloud Project".

1. Sign in with a Google account at <https://console.cloud.google.com>.
2. Create a project: open the project selector at the top and choose **New project**.
3. **Enable billing** for that project: Billing → link or create a billing account (a payment card is requested).
4. **Enable the API**: open the Google Maps Platform **Maps API Library** (or APIs & Services → Library), find **Maps JavaScript API** and press **Enable**. If the button says **Manage**, it is already enabled.
5. **Create the key**: Google Maps Platform → **Keys & Credentials** (or APIs & Services → **Credentials**) → **Create credentials** → **API key**.
6. **Restrict the key** (strongly recommended, see [below](#protecting-your-key)), then press **Save** and **Show key** to copy it.
7. Paste it into `config.js` (see [Set up and start](#set-up-and-start)).

Notes:

- Google Maps Platform is billed by use and can include a free monthly allowance. Conditions change, so check the current terms on the Google Maps Platform pricing page before playing a lot.
- Google also offers a free *Maps Demo Key* for prototyping without billing details, but it covers only selected features and is not meant for regular use. It may not include Street View, so the standard key above is the reliable choice.
- After enabling billing, it can take a few minutes before it is recognized.

### Protecting your key

In an app that runs in the browser, anyone who opens the page can see the key. Protect it from the Google Cloud console:

- **Application restrictions → Websites** (HTTP referrers): allow only the addresses you use, for example `http://localhost:3000/*` and the address your friends use (`http://192.168.1.20:3000/*`). If Maps stops loading for other players after you set this, check that their address is in the list, or lift the restriction temporarily to test.
- **API restrictions → Restrict key**: select only **Maps JavaScript API**.
- **Budget and quotas**: set a budget alert under Billing, and a daily request limit under APIs & Services → Quotas.
- Never commit the key to Git: it lives in `config.js`, which is listed in `.gitignore`. If it was published by mistake, delete it and create a new one, because Git history keeps it.

## Download GeoFind

**Simplest way (any system):** on the repository page press **Code → Download ZIP**, then extract it.

**From the command line** (the project ends up in the folder `geofind-main`):

<details open>
<summary><b>Windows</b> (PowerShell)</summary>

```powershell
Invoke-WebRequest -Uri https://github.com/Ghebbb/geofind/archive/refs/heads/main.zip -OutFile geofind.zip
Expand-Archive geofind.zip -DestinationPath .
cd geofind-main
```

Install Node.js if you do not have it (or download the installer from <https://nodejs.org>):

```powershell
winget install OpenJS.NodeJS.LTS
```
</details>

<details>
<summary><b>macOS</b> (Terminal)</summary>

```sh
curl -L -o geofind.zip https://github.com/Ghebbb/geofind/archive/refs/heads/main.zip
unzip geofind.zip
cd geofind-main
```

Install Node.js if you do not have it (with [Homebrew](https://brew.sh), or download the installer from <https://nodejs.org>):

```sh
brew install node
```
</details>

<details>
<summary><b>Linux</b> (terminal)</summary>

```sh
curl -L -o geofind.zip https://github.com/Ghebbb/geofind/archive/refs/heads/main.zip
unzip geofind.zip
cd geofind-main
```

If `curl` or `unzip` are missing, install them with your package manager (for example `sudo apt install curl unzip`).

Install Node.js 16 or newer:

```sh
sudo dnf install nodejs      # Fedora
sudo pacman -S nodejs        # Arch
```

On Debian and Ubuntu the version in the default repositories can be too old: check it with `node --version` and, if it is lower than 16, follow the instructions at <https://nodejs.org> instead.
</details>

<details>
<summary><b>Any system with Git</b></summary>

```sh
git clone https://github.com/Ghebbb/geofind.git
cd geofind
```
</details>

Check that Node.js is installed with `node --version` (it should print 16 or higher).

## Set up and start

### 1. Add your API key

Create a file named `config.js` in the project folder (next to `index.html`) containing your key. You can copy `config.example.js` and edit it by hand:

```js
window.APP_CONFIG = {
  GOOGLE_MAPS_API_KEY: "AIzaSy...your-key..."
};
```

Or create it from the terminal, which asks for the key:

```sh
# macOS and Linux
printf 'Paste your Google Maps API key: '; read KEY
printf 'window.APP_CONFIG = { GOOGLE_MAPS_API_KEY: "%s" };\n' "$KEY" > config.js
```

```powershell
# Windows (PowerShell)
$key = Read-Host "Paste your Google Maps API key"
Set-Content -Path config.js -Value ('window.APP_CONFIG = { GOOGLE_MAPS_API_KEY: "' + $key + '" };')
```

### 2. Start the server

**With a double click:** open the launcher for your system. It checks that Node.js is installed, starts the server and opens the game in your browser.

| System  | File            |
| ------- | --------------- |
| Windows | `start.bat`     |
| macOS   | `start.command` |
| Linux   | `start.sh`      |

- **macOS:** the first time, right-click `start.command` and choose **Open** (macOS blocks scripts downloaded from the internet). If it does not run, make it executable with `chmod +x start.command`.
- **Linux:** if double-clicking opens a text editor, right-click the file and choose **Run as a Program**, or enable "Run executable text files when they are opened" in the file manager's preferences. If needed, `chmod +x start.sh`.

**From the terminal**, in the project folder:

```
node server.js
```

Then open `http://localhost:3000`. The server prints this address and the **Local network** address for the other players. Add `--open` to open the browser automatically; use another port with `PORT=4000 node server.js` (PowerShell: `$env:PORT=4000; node server.js`).

To stop the server close its window or press **Ctrl+C**. Everyone gets disconnected and the rooms disappear.

For solo play any static server works too (for example `python3 -m http.server 8000`), but multiplayer needs `server.js`.

## Play on your local network

**Only the host needs to download and run GeoFind. The other players do not download or install anything**: they open the host's address in their browser, from any device (computer, phone, tablet) and any system, as long as they are connected to the **same Wi-Fi or local network**.

**The host:**

1. Starts the server (see above). The terminal prints something like:

   ```
   This computer:  http://localhost:3000
   Local network:  http://192.168.1.20:3000
   ```

2. Tells the other players the **Local network** address. If it is not shown, you can find it with `ipconfig` (Windows, "IPv4 Address"), `ipconfig getifaddr en0` (macOS Wi-Fi) or `hostname -I` (Linux).
3. On the Home screen types a name and presses **Create room**. The room shows up on the Home screen with its list of players.
4. In the room, sets the **Rounds** (1 to 10) and the time limit (**Minutes** and **Seconds**), then presses **Start game** when everybody has joined. Settings can be changed again after a game ends and the room goes back to the lobby.

**The other players:**

1. Open the address the host gave them (for example `http://192.168.1.20:3000`) in their browser.
2. Type a name, press **Join a room** and pick the room from the list.
3. Wait for the host to start. Guess on your own map each round; after everyone has answered (or time is up) the scoreboard appears and the host starts the next round.

**The host can close the room** at any time with **Close room**, and the players go back to the Home screen. A player can leave with **Leave room**, or with **Back to start** during a round.

Good to know:

- If the other devices cannot connect, the host's firewall may be blocking port 3000: allow Node.js when the system asks (on Windows choose **Private networks**), or open the port.
- Some routers and public or guest Wi-Fi networks isolate devices from each other, so players cannot reach the host. Use a normal home network or a hotspot created by the host's phone.
- If you restricted the API key to specific websites, add the address the players use (see [Protecting your key](#protecting-your-key)). The host's address can change after a router restart: a fixed address makes things easier.
- There are no accounts or passwords: anyone on the network who knows the address can join. Do not run the server on a network you do not trust.
- A player who closes the page leaves the room: there is no reconnection.

## Customizing

- **Play areas:** `js/regions.js` lists areas as `[latMin, latMax, lngMin, lngMax, weight]`. The weight is optional (default 1): an area with weight 2 comes up twice as often. Where Street View covers only part of a country, the area is limited to those zones.
- **Scoring:** `MAX_SCORE` and `SCORE_DECAY_KM` in `js/geo.js` (distances are also calculated in `server.js` for multiplayer: keep the two in sync).
- **Location search:** radius and filters in `findPanoAt()` in `js/app.js`. It uses outdoor panoramas only within 50 km of the random point and discards those without links (`MIN_LINKS` at the top of the file).
- **Time limit and round options:** the menus in `index.html`; the maximum number of rounds is `MAX_ROUNDS` in `server.js` and the Rounds menu in `js/multiplayer.js`.
- **Look and feel:** color variables at the top of `css/style.css` (`--black`, `--red`, ...).

## Project structure

```
index.html            page structure (home screen, game UI)
config.example.js     configuration template (copy it to config.js)
css/style.css         styles
js/regions.js         areas the random points are drawn from, with weights
js/geo.js             distance (haversine) and scoring
js/app.js             game logic: Street View, map, time limit, rounds, result
js/multiplayer.js     multiplayer client (rooms, shared rounds, scoreboard)
server.js             multiplayer server and static file server (no dependencies)
package.json          `npm start` runs server.js
start.bat             double-click launcher for Windows
start.command         double-click launcher for macOS
start.sh              double-click launcher for Linux
.gitattributes        keeps the right line endings for the launchers
```

Scripts are plain files, not ES modules. Load order in `index.html` matters: `config.js`, `regions.js`, `geo.js`, `app.js`, `multiplayer.js`.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| "Google API key missing" screen | `config.js` must exist next to `index.html` and contain your key. Check that it is not called `config.js.txt`. |
| Maps loads but Street View stays dark, or the console says billing is not enabled | Enable billing on the project that owns the key and wait a few minutes. |
| "Google rejected the API key" | The key is wrong, **Maps JavaScript API** is not enabled, or the website restriction does not include the address you are using. |
| "Street View is not responding" | Open the browser console (F12) for details. Also check billing and the key's API restrictions. |
| "Couldn’t find a location" | Rare. Press the message to try again. If one area keeps failing, lower its weight or remove it in `js/regions.js`. |
| Multiplayer says it cannot reach the game server | Start the game with `start.bat` / `start.command` / `start.sh` or `node server.js`, and open the page from the address the server prints, not from the file. |
| Other devices cannot open the address | Same Wi-Fi? Firewall allowing Node.js? Router isolating devices? See [Play on your local network](#play-on-your-local-network). |
| "Port 3000 is already in use" | GeoFind is probably already running: use that window, or start on another port. |
| "Node.js is not installed" | Install it from <https://nodejs.org> and start again. |

## Publishing on GitHub

```
git init -b main
git add .
git commit -m "First version"
git remote add origin https://github.com/Ghebbb/geofind.git
git push -u origin main
```

Before committing, run `git status` and make sure `config.js` is not in the list.

**GitHub Pages:** `config.js` is not published, so on GitHub Pages the app shows the "Google API key missing" screen, and multiplayer cannot work there because it needs `server.js`. Solo play on Pages requires generating `config.js` at deploy time, for example with a GitHub Action that writes it from a repository secret. The key stays visible in the browser, so the website restriction is essential.

## Ideas for the future

- Solo games with several rounds and a total score
- Choosing the play areas per room
- Reconnection after a dropped connection

## License

To be chosen before making the repository public.
