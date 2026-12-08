# AFTERLIFE — Fixed Browser Build
**Sile Dev presents**

This replacement build addresses the black gameplay screen caused by missing interface elements referenced by the game script. It also uses the supplied gang-clash image as the actual loading-screen background.

## Upload to GitHub Pages
1. Extract this ZIP.
2. Upload **all files and the `assets` folder** to the repository root (not the ZIP itself).
3. Keep `index.html`, `game.js`, `style.css`, `.nojekyll`, `CNAME`, and `assets/` together.
4. In GitHub → Settings → Pages, publish from `main` and `/(root)`.
5. Open the site in a browser with an internet connection.

## Startup sequence
- SILE DEV PRESENTS studio splash.
- AFTERLIFE over the supplied gang-clash image.
- 20-second loading sequence, then ENTER CITY.
- 3D city scene starts after entering. A visible error panel is shown if the 3D engine cannot initialize instead of leaving a silent black screen.

## Controls
- Keyboard: WASD / arrows move, Shift sprint, E interact/vehicle, F fire, Esc pause.
- Mobile: rotate to landscape; use the virtual stick and RUN / ACTION / FIRE buttons.

## Important
Three.js is loaded from jsDelivr, so the first load requires internet access. This is a playable browser prototype with procedural geometry and placeholder models, not a finished GTA-scale commercial game. The ZIP does not provide online multiplayer servers or hundreds of individually authored NPCs.
