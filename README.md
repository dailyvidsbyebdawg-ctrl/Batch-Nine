# Batch Nine

A squad tactics game for phones. Plan the entry, stack on the door, go in together.

**Play:** https://dailyvidsbyebdawg-ctrl.github.io/Batch-Nine/

## Put it on your Home Screen

- **iPhone:** open the link in Safari, tap Share, then Add to Home Screen.
- **Android:** open the link in Chrome, open the menu, then Install app or Add to Home screen.

It opens full screen, and works without a connection once the music and voices have downloaded.

Progress is saved on the device, inside the app. To move it somewhere else, use Settings > Progress backup > Get code, then Restore in the other copy.

## How it is made

Plain JavaScript and WebGL2, with no libraries and no build step. Open `index.html` through any web server to run it.

- `sim.js` is the whole game simulation. It is deterministic, so replays are just the list of orders.
- `data.js` holds missions, `gear.js` the armory, `story.js` the scenes.
- `gl.js`, `models.js`, `foes.js`, `faces.js` and `stage.js` draw it. Every model is generated in code.
- `sw.js` handles offline play.

Voices recorded with [ElevenLabs](https://elevenlabs.io). Fonts: Saira, from Google Fonts.
