// Pretends to be the Stream Deck app: launches the plugin, shows 32 keys, presses them, saves screenshots.
const http = require('node:http'), crypto = require('node:crypto'), { spawn } = require('node:child_process'), path = require('node:path'), fs = require('node:fs');
const { chromium } = require('playwright');
const out = process.argv[2];
const images = {}, errors = []; let saved = null, sock, count = 0;
const frame = (s) => { const b = Buffer.from(s); let h; if (b.length < 126) h = Buffer.from([129, b.length]); else if (b.length < 65536) { h = Buffer.alloc(4); h[0] = 129; h[1] = 126; h.writeUInt16BE(b.length, 2); } else { h = Buffer.alloc(10); h[0] = 129; h[1] = 127; h.writeBigUInt64BE(BigInt(b.length), 2); } return Buffer.concat([h, b]); };
const send = (m) => sock.write(frame(JSON.stringify(m)));
const srv = http.createServer();
srv.on('upgrade', (req, s) => {
  sock = s;
  const acc = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  s.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${acc}\r\n\r\n`);
  let buf = Buffer.alloc(0);
  s.on('data', (d) => {
    buf = Buffer.concat([buf, d]);
    for (;;) {
      if (buf.length < 6) return;
      let len = buf[1] & 127, o = 2;
      if (len === 126) { len = buf.readUInt16BE(2); o = 4; } else if (len === 127) { len = Number(buf.readBigUInt64BE(2)); o = 10; }
      if (buf.length < o + 4 + len) return;
      const mask = buf.subarray(o, o + 4), data = Buffer.from(buf.subarray(o + 4, o + 4 + len));
      for (let i = 0; i < data.length; i++) data[i] ^= mask[i % 4];
      const op = buf[0] & 15; buf = buf.subarray(o + 4 + len);
      if (op !== 1) continue;
      const m = JSON.parse(data);
      if (m.event === 'setImage') { images[m.context] = m.payload.image; count++; }
      if (m.event === 'setGlobalSettings') saved = m.payload;
      if (m.event === 'registerPlugin') run().catch((e) => { console.error(e); process.exit(1); });
    }
  });
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const key = (event, c, r) => send({ event, context: `${c},${r}`, device: 'xl', payload: { coordinates: { column: c, row: r }, settings: {} } });
let child, browser;
async function shot(name) {
  const page = await browser.newPage({ viewport: { width: 880, height: 456 } });
  let html = '<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(8,96px);gap:12px;padding:14px">';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) html += `<img width="96" height="96" style="border-radius:12px" src="${images[`${c},${r}`]}">`;
  await page.setContent(html); await page.screenshot({ path: path.join(out, name) }); await page.close();
}
async function run() {
  browser = await chromium.launch();
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) key('willAppear', c, r);
  await sleep(500); console.log('keys painted', Object.keys(images).length); await shot('idle.png');
  key('keyDown', 7, 3); await sleep(900); await shot('spin.png'); await sleep(7000); console.log('after spin', JSON.stringify(saved));
  key('keyDown', 6, 3); await sleep(300); await shot('info.png'); key('keyDown', 6, 3); await sleep(200); await shot('info2.png'); key('keyDown', 0, 0);
  key('keyDown', 6, 2); await sleep(400); await shot('menu.png'); key('keyDown', 1, 1); await sleep(4500); await shot('bonus.png'); await sleep(4000); await shot('free.png');
  for (let i = 0; i < 150; i++) { key('keyDown', 7, 3); await sleep(100); if (i % 20 === 19) await sleep(300); }
  console.log('final', JSON.stringify(saved), 'images sent', count, 'errors', errors.join(''));
  await browser.close(); child.kill(); process.exit(0);
}
srv.listen(0, () => {
  child = spawn('node', [path.resolve(__dirname, '../com.damian.marshmayhem.sdPlugin/bin/plugin.js'), '-port', srv.address().port, '-pluginUUID', 'abc', '-registerEvent', 'registerPlugin', '-info', '{}']);
  child.stderr.on('data', (d) => errors.push(String(d)));
});
