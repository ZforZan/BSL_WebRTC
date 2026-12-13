// TURN relay settings: lets people on different networks see each other.
//
// 1. Make a copy of this file named turn-config.js (same folder as app.bzg).
// 2. Sign up free at https://www.metered.ca/stun-turn , open your TURN app's
//    credentials page, and copy the iceServers list it shows.
// 3. Paste it between the [ ] below, save, and restart the server (bzg run).
//
// turn-config.js is listed in .gitignore, so your TURN credentials never go to GitHub.

window.TURN_SERVERS = [
  // Example shape (replace with the values from your dashboard):
  // { urls: "turn:global.relay.metered.ca:80", username: "YOUR_USERNAME", credential: "YOUR_CREDENTIAL" },
  // { urls: "turn:global.relay.metered.ca:443", username: "YOUR_USERNAME", credential: "YOUR_CREDENTIAL" },
  // { urls: "turns:global.relay.metered.ca:443?transport=tcp", username: "YOUR_USERNAME", credential: "YOUR_CREDENTIAL" },
];
