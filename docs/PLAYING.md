# Playing Lantern & Loam

You inherit Ninth Step Farm on the misty shoulder of the Grandmother. Clear the lower field, grow radishes and tea,
get to know Kettlewick and, one offering at a time, relight the nine great lanterns. You can play alone or with up to
three friends, on a computer, a tablet or a phone.

You won't need to read this to start. The game teaches as you go: small paper notes turn up when they are useful,
and a little lantern at the edge of the screen points to your next task. Everything here is also in the game's
**Guide** tab (Menu, then Guide).

## 1. Running the game

You need [Node.js](https://nodejs.org) 22 or newer.

```
npm install
npm run dev
```

Open the address it prints (`http://localhost:5173/`). The `Network:` address works from a phone or tablet on the
same Wi-Fi.

To play the finished build (smaller and faster, and how you'd host friends for real):

```
npm run build          # bakes the sprite atlas, then bundles into dist/
npm run host           # serves dist/ and the co-op relay on port 8080
```

`npm run host` prints the addresses to open: `This computer: http://localhost:8080/` and one `On your LAN:` line per
network card. `PORT=9000 npm run host` picks another port. `DIST=<folder>` serves a different build folder.

## 2. The first five minutes

1. **New Game**: choose a name, a farm name and a look, then read Grandmother's letter.
2. You arrive at dawn. Posy meets you at the gate.
3. A soft arrow hangs over the **mailbox** by the farmhouse door, and the task note in the top-left says what it is.
   Walk up to it and interact.
4. The field is just below the house. The **hoe** is the first slot of your hotbar. Till a few tiles, hold the
   **radish seeds** and sow them, then water them with the **kettle-can**.
5. When you're ready, follow the lantern up the Switchback to Posy's cottage.

## 3. Controls

| What | Keyboard + mouse | Gamepad | Touch |
|---|---|---|---|
| Walk | WASD / arrow keys | left stick / d-pad | drag on the left side (virtual stick), or tap far ground to walk there |
| Use the held tool / item on the marked tile | C or left click | X | **Use** button, or tap a tile within reach |
| Charge a bigger swing (better tools), cast farther | hold C / left button | hold X | hold **Use** |
| Interact: talk, open, read, pick up, harvest, give | E (or X) / right click | A | **Act** button, or tap the thing |
| Choose what you hold | 1–9, 0, -, = / mouse wheel | LB / RB (hold RB for a quick wheel) | tap a hotbar slot; drag a slot onto the ground to plant or place there |
| Menu book (bag, journal, map, crafting, guide, settings) | Tab or I | Y | **Menu** button |
| Journal / Map | J / M | Menu, then the tab | Menu, then the tab, or tap the task note |
| Back / close | Esc | B | the red seal, top right |
| Switch menu tabs | [ and ] | LT / RT | tap a tab |
| Dodge-step (in the Hollow Stair) | double-tap a direction | double-tap a direction | the small button beside **Use** |
| Emotes and quick chat (co-op) | Y (emote), T (chat) | — | the speech button |
| Zoom | — | — | pinch with two fingers |
| Item details / split a stack | right click | hold A | long-press |

Keys can be changed in **Settings → Controls** (and **All keys…** for any key). The game always shows the
glyphs for whatever you touched last: key caps, pad buttons or touch icons.

On a phone, play in landscape; the game asks you to turn the phone if you hold it upright.

## 4. Hints, the lantern and the Guide

- **Hints** appear one at a time near what they are about and fade when you do the thing. Each is shown once. Tap
  or click a note to put it away. Turn them off in **Settings → Guide → Hints**; **Show hints again** brings back
  the ones you have seen.
- **The where-next lantern** points to the place or person your tracked task needs: right over it when it's on
  screen, at the screen edge otherwise (towards the exit that leads there), with the villager's face beside it.
  Track a different task in the Journal; switch the lantern off in **Settings → Guide**.
- **Map** tab: the painted valley. Places you have not been to yet are under cloud, closed ways show a lock, a pin
  marks your task, and choosing a place tells you who you've met is often there.
- **Guide** tab, "Ottilie's Almanac Notes": a page for each part of life on the mountain. Every hint you meet is
  kept there. "Hands and Feet" (the controls, with a picture for your input) is open from the start.

## 5. Playing together

Up to four players share one farm: the world, chimes, quests and lanterns are shared; each player keeps their own
bag, energy, skills and friendships. The day ends when everyone is in bed. Time does not stop in menus while friends
are connected.

**On the same network (LAN)**
1. One person runs the game (`npm run dev`, or better `npm run build` then `npm run host`).
2. Everyone opens the host computer's LAN address (for example `http://192.168.0.116:8080/`).
3. The host chooses **Play Together → Host** on the title screen (a saved farm or a new one), or, already in a game,
   **Menu → Together → Open to friends**. A 4-letter **room code** appears.
4. Friends choose **Play Together → Join** and type the code, or open the invite link (**Copy invite**), which looks like
   `http://<address>:8080/?net=join&room=ABCD`.

**Over the internet**
The relay runs on the same port as the game, so friends elsewhere need to reach that one port:
- forward TCP port 8080 on your router to the host computer and share `http://<your public address>:8080/`, or
- put `npm run host` behind any HTTPS tunnel or reverse proxy that passes WebSockets through, and share its URL.
Then host and join exactly as above. Nothing about your game is stored on the relay; your browser is the host.

If the host leaves, the room closes and guests are returned to the title screen. Guests' progress is kept in the
host's save and comes back when they rejoin.

**Direct connection.** Once you are in a room together, the game connects the players straight to each other where
their networks allow, which keeps the ping low wherever the relay is. The co-op page says which you have ("direct
connection" or "through the relay"). The players of a room can then see each other's network address; untick
**Direct connection** on the *Play Together* screen to send everything through the relay.

## 6. On a phone: install to the home screen

Open the game's address in the phone browser, then:
- **iPhone / iPad (Safari)**: Share, then **Add to Home Screen**.
- **Android (Chrome)**: the ⋮ menu, then **Install app** (or **Add to Home screen**).

It then opens full-screen in landscape like an app. Browsers only offer installing from `localhost` or an HTTPS
address; over plain `http://` on the LAN, play it in the browser tab (it works just the same), or use an HTTPS tunnel.
The title screen's **Settings → Display** repeats the right tip for your phone.

## 7. Saving, exporting, importing

- The farm saves itself every morning when you wake (switch this off in Settings: **Save every morning**). **Menu →
  Settings → Save & quit to title** saves and leaves.
- Saves live in the browser on that device. To move or back one up: title screen → **Load** → the save icon on a
  farm card (**Export to a file**) writes a `.json` file; **Import file** on the same screen loads one.
- A guest's farm lives with the host; a guest has nothing to save.

## 8. Tips

- Fast is kind to beginners: radishes are ready in a few days. Water every dry day; rain does it for you.
- Weeds want the sickle, twigs the axe, stones the pickaxe. Using the wrong tool only thunks.
- Energy runs low? Eat something. Be in bed before 2 at night, or you'll wake up tired and a few chimes poorer.
- Anything in the shipping crate by night is sold by morning.
- Talk to people every day. Gifts help: two a week each, and birthdays count extra.
- Misty mornings are for tea and the forest. Some paths only open in mist.
- The Lantern of Loam stands on your own farm. Its stone tells you what it wants.
- Lost? Open the Map, or follow the little lantern.
