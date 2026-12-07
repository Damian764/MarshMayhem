'use strict';
// Stream Deck glue. Uses Node 24's built-in WebSocket, so there are no dependencies to install.
const { Game } = require('./game.js');
const art = require('./art.js');
const play = require('./sound.js').createPlayer();

const arg = (name) => process.argv[process.argv.indexOf(name) + 1];
const pluginUUID = arg('-pluginUUID');
const ws = new WebSocket(`ws://127.0.0.1:${arg('-port')}`);
const send = (msg) => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify(msg));

const keys = new Map(); // context -> { device, col, row }
const games = new Map(); // device -> Game
let saved = {};

function gameFor(device) {
  let game = games.get(device);
  if (game) return game;
  const cache = new Map();
  game = new Game({
    play,
    draw(col, row, svg) {
      for (const [context, k] of keys) {
        if (k.device !== device || k.col !== col || k.row !== row || cache.get(context) === svg) continue;
        cache.set(context, svg);
        send({ event: 'setImage', context, payload: { image: art.dataUrl(svg), target: 0 } });
      }
    },
    save(state) {
      saved = { ...saved, [device]: { ...state } };
      send({ event: 'setGlobalSettings', context: pluginUUID, payload: saved });
    },
  });
  game.cache = cache;
  game.load(saved[device]);
  games.set(device, game);
  return game;
}

ws.addEventListener('open', () => {
  send({ event: arg('-registerEvent'), uuid: pluginUUID });
  send({ event: 'getGlobalSettings', context: pluginUUID });
});
ws.addEventListener('close', () => process.exit(0));
setInterval(() => {
  for (const [id, game] of games) if ([...keys.values()].some((k) => k.device === id)) game.tick();
}, 120);

ws.addEventListener('message', ({ data }) => {
  const msg = JSON.parse(data);
  const { event, context, device, payload } = msg;
  if (event === 'didReceiveGlobalSettings') {
    saved = payload.settings || {};
    for (const [id, game] of games) if (!game.busy) { game.load(saved[id]); game.paintControls(); }
    return;
  }
  if (event === 'willDisappear') {
    const k = keys.get(context);
    keys.delete(context);
    if (!k) return;
    const game = games.get(k.device);
    if (game) {
      game.cache.delete(context);
      if (![...keys.values()].some((v) => v.device === k.device)) game.auto = 0; // left the page: stop autoplay
    }
    return;
  }
  if ((event !== 'willAppear' && event !== 'keyDown') || !payload.coordinates) return; // multi-actions have no coordinates
  const { column: col, row } = payload.coordinates;
  const game = gameFor(device);
  if (event === 'willAppear') {
    keys.set(context, { device, col, row });
    game.cache.delete(context);
    game.draw(col, row, game.image(col, row));
  } else {
    game.press(col, row).catch((e) => console.error(e));
  }
});
