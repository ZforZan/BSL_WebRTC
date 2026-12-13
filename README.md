# Sync King: Multi-Participant WebRTC & WebSocket Video Calling with BSL

A no-login group video calling app for up to **5 participants**, built on **Bonezegei Scripting Language (BSL) v1.3.4**.
The BSL server (`app.bzg`) handles WebSocket signaling, and each browser (`public/index.html`) connects to every other browser in a WebRTC mesh.
Forked from [msuiit-ph/BSL_WebRTC](https://github.com/msuiit-ph/BSL_WebRTC) for [Course Code], [Semester, School Year].

## 1. Project Overview and Group Members

**Features**

- Join instantly with a display name, no login or account
- Up to 5 people in one call; a 6th person is told the call is full
- Responsive video grid for 1 to 5 people, with name badges
- Mute/unmute microphone and turn camera on/off (`MediaStreamTrack.enabled`), shown to everyone with icons and an initials avatar
- Live connection status and an "Active Participants: N / 5" counter
- SSL keys kept out of the repository with `.gitignore`

**Group Members**

| Name | GitHub Username | Contributions |
| --- | --- | --- |
| Zandrew I. Morano | [@ZforZan](https://github.com/ZforZan) | Project lead. Forked the repo and kept the SSL keys out of it (`.gitignore`). Built the 5-person signaling server (`app.bzg`) and WebRTC mesh client (`public/index.html`). Added chat, emoji reactions, talking indicator, screen sharing, light/dark theme, Sync King branding and auto-reconnect. Set up remote joining (Cloudflare tunnel, `tunnel-fix.js`, TURN relay). Hosted and tested the group calls. Set up the README structure. |
| Hakim D. Guinal | [@kimguinal-code](https://github.com/kimguinal-code) | README, screenshots, test video, terminal output logs, group call testing, UI testing |
| Jethro R. Hinayon | [@jethro-oo](https://github.com/jethro-oo) | Developed the multi-peer WebRTC client logic in public/index.html. Implemented individual peer connections for up to five participants, handled SDP offers, answers, and ICE candidates, and managed video streams when participants joined or left the call. Assisted in testing the client to ensure proper video and audio communication between multiple participants. |
| Aleck Heathley S. Lubguban | [@alechloris](https://github.com/Alechloris) | Redesigned core UI/UX components including the navigation header, responsive grid layout, and control bar—to improve overall usability and visual hierarchy. |
| Donie Erl M. Bado | [@thedawnie](https://github.com/thedawnie) | Demo presentation: introduced Sync King and demonstrated joining a call without an account, mic and camera controls, the glowing speaker logo, chat, reactions, screen sharing and light/dark mode. Explained how the server connects browsers, and our use of GitHub and Cloudflare. |

## 2. Setup and Installation Guide

**Requirements:** BSL v1.3.4, Git (Git Bash includes `openssl`), Chrome or Edge, a webcam and microphone.

```bash
# Check the BSL version (must be v1.3.4)
bonezegei --version

# Clone the repository
git clone https://github.com/ZforZan/BSL_WebRTC.git
cd BSL_WebRTC

# Install dependencies (the http package from package.json)
bzg install

# Generate a self-signed SSL certificate (Git Bash on Windows: use "//CN=localhost")
mkdir -p cert
openssl req -x509 -newkey rsa:4096 -keyout cert/key.pem -out cert/cert.pem -sha256 -days 365 -nodes -subj "/CN=localhost"

# Start the server
bzg run
```

Open **https://localhost**, click **Advanced > Proceed to localhost (unsafe)**, type a name and click **Join Call**.
To join from other devices on the same Wi-Fi or hotspot, open `https://<host IPv4 address>` (find it with `ipconfig`).

## 3. Implementation

### 3.1 WebSocket Signaling Server (app.bzg)

The fixed `peer1`/`peer2` variables were replaced with a 5-seat array. `-1` marks an empty seat.

```javascript
var slots = [-1, -1, -1, -1, -1];
```

- **Join:** the newcomer gets `{"type":"welcome","id":<id>,"peers":[...]}` and everyone else gets `{"type":"peer-joined","peerId":<id>}`. A 6th client gets `"full"`.
- **Targeted relay:** offers, answers and ICE candidates carry `to` and `from`. The server forwards each message only to the `to` participant, and drops it if `from` doesn't match the real sender.
- **Leave:** the seat is freed and everyone else gets `{"type":"peer-left","peerId":<id>}`.

```javascript
server.onData = function (message, clientId) {
    if (seatOf(clientId) != -1) {
        var msg = parseJSON(message);
        var target = msg.to;
        if (msg.from == clientId && target != clientId && seatOf(target) != -1) {
            server.send(target, message);
        }
    }
};
```

### 3.2 Multi-Peer WebRTC Client (public/index.html)

- `peers` is a `Map` of `peerId -> { pc, queue, tile, ... }`: one `RTCPeerConnection` and one ICE candidate queue per remote person.
- The newcomer sends an offer to each peer in the `welcome` list. Existing participants answer.
- A video tile is created in `ontrack` when a person's media arrives, and removed on `peer-left`.
- Mic and camera toggles set `MediaStreamTrack.enabled` and send a `media` message so everyone's icons update.

```javascript
pc.ontrack = event => {
  if (!entry.tile) entry.tile = createTile(peerId, entry);
  entry.tile.querySelector("video").srcObject = event.streams[0];
};
```

### 3.3 UI/UX Redesign

[Describe your changes: branding, colors, typography, header/status bar, lobby card, responsive grid, control bar icons, camera-off avatar, etc. Add a before/after screenshot.]

## 4. Terminal Output Logs

```text
$ bonezegei --version
[paste your output]

$ bzg install
[paste your output]

$ bzg run
[paste your output]
```

## 5. Application Screenshots

**Lobby:** join with just a display name, no account or login.

![Lobby page](Lobby%20Page.png)

**Live call with chat (light mode):** four members connected at once. A member with the camera off is shown with their initials, and the chat drawer is open on the right.

![Live call with chat](Chat.png)

**Emoji reactions:** the React menu is open, and reactions float on the senders' video tiles.

![Emoji reactions](Reactions.png)

**Screen sharing:** one member presents a browser tab, and their tile shows a "Presenting" tag.

![Screen sharing](Sharescreen.png)

**Dark mode:** the same call after switching the theme with the sun/moon button.

![Dark mode](Light_Dark.png)

## Demo Video

[Watch the full-group test video on Google Drive](https://drive.google.com/file/d/1k7T-adxe59-Tr3nvkIq5za54Iqm3lQZl/view?usp=sharing)

## Security

`.gitignore` excludes `cert/`, `*.pem` and `*.key`, so SSL private keys are never uploaded. Each person generates their own certificate with the command in Section 2.
