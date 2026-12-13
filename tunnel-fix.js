// tunnel-fix.js: lets classmates join through a Cloudflare tunnel.
//
// Why: BSL's http library only accepts the header "Sec-WebSocket-Key" spelled
// exactly like that. Cloudflare's tunnel sends "Sec-Websocket-Key" (lowercase s),
// so BSL ignores the request and remote people get disconnected.
// This helper sits between the tunnel and BSL, fixes the spelling, and passes
// call messages to BSL one complete message at a time (see takeCompleteFrames).
//
// Use:  1. bzg run                       (BSL server on https://localhost:443)
//       2. node tunnel-fix.js             (this helper on http://localhost:8080)
//       3. cloudflared tunnel --url http://localhost:8080
// No npm install needed.

const net = require("net");
const tls = require("tls");

const LISTEN_PORT = 8080;          // cloudflared connects here
const BSL_HOST = "127.0.0.1";
const BSL_PORT = 443;              // your BSL server (bzg run)

// Header names BSL needs in this exact spelling.
const FIXES = ["Sec-WebSocket-Key", "Sec-WebSocket-Version", "Sec-WebSocket-Extensions", "Sec-WebSocket-Protocol", "Upgrade", "Connection", "Host"];

function fixHeaders(head) {
  return head.split("\r\n").map((line, i) => {
    if (i === 0) return line;                       // request line, e.g. GET /signal HTTP/1.1
    const colon = line.indexOf(":");
    if (colon < 0) return line;
    const name = line.slice(0, colon).trim();
    const proper = FIXES.find(f => f.toLowerCase() === name.toLowerCase());
    return proper ? proper + line.slice(colon) : line;
  }).join("\r\n");
}

// Tunnels deliver data in arbitrary chunks, while BSL on Windows reads each
// WebSocket message in one small read (it drops messages over about 4 KB).
// So after the upgrade, we hand BSL one complete message (frame) at a time.
function takeCompleteFrames(buf, write) {
  while (buf.length >= 2) {
    let len = buf[1] & 0x7f, off = 2;
    if (len === 126) { if (buf.length < 4) break; len = buf.readUInt16BE(2); off = 4; }
    else if (len === 127) { if (buf.length < 10) break; len = Number(buf.readBigUInt64BE(2)); off = 10; }
    if (buf[1] & 0x80) off += 4;                    // masking key
    if (buf.length < off + len) break;              // wait for the rest of this frame
    write(buf.subarray(0, off + len));
    buf = buf.subarray(off + len);
  }
  return buf;                                       // leftover partial frame
}

net.createServer(client => {
  const server = tls.connect({ host: BSL_HOST, port: BSL_PORT, rejectUnauthorized: false, servername: "localhost" });
  let buffer = Buffer.alloc(0);
  let bodyLeft = 0;       // bytes of a request body still to pass through
  let raw = false;        // true after a WebSocket upgrade: forward whole frames only
  const sendFrame = frame => server.write(Buffer.from(frame));

  client.on("data", chunk => {
    buffer = Buffer.concat([buffer, chunk]);
    if (raw) { buffer = takeCompleteFrames(buffer, sendFrame); return; }
    while (buffer.length) {
      if (raw) { buffer = takeCompleteFrames(buffer, sendFrame); break; }
      if (bodyLeft > 0) {
        const part = buffer.subarray(0, bodyLeft);
        server.write(part);
        bodyLeft -= part.length;
        buffer = buffer.subarray(part.length);
        continue;
      }
      const end = buffer.indexOf("\r\n\r\n");
      if (end < 0) break;                           // wait for the rest of the headers
      const head = buffer.subarray(0, end).toString("latin1");
      buffer = buffer.subarray(end + 4);
      server.write(fixHeaders(head) + "\r\n\r\n", "latin1");
      if (/^upgrade:\s*websocket/im.test(head)) raw = true;
      const len = head.match(/^content-length:\s*(\d+)/im);
      bodyLeft = len ? Number(len[1]) : 0;
    }
  });

  server.on("data", chunk => client.write(chunk));
  const closeBoth = () => { client.destroy(); server.destroy(); };
  client.on("close", closeBoth); server.on("close", closeBoth);
  client.on("error", closeBoth); server.on("error", closeBoth);
}).listen(LISTEN_PORT, "127.0.0.1", () => {
  console.log(`tunnel-fix: forwarding http://localhost:${LISTEN_PORT} -> https://localhost:${BSL_PORT} (BSL)`);
  console.log(`Now run:  cloudflared tunnel --url http://localhost:${LISTEN_PORT}`);
});
