# Snake Advanced

A complete mobile-first snake arena game rebuilt with vanilla HTML, CSS and JavaScript. No build step, backend, API key or external dependency is required.

## Modes
- Arena: bounded arena with continuous movement and AI opponents.
- Adventure: wrap-around world.

## Controls
- Touch: drag the on-screen joystick to steer.
- Boost: hold the boost button.
- Desktop: arrows / WASD, mouse steering, Space to boost.
- Pause: P, Escape, or the pause button.

## Game systems
- Fixed-timestep simulation for stable movement.
- Smooth camera tracking and interpolated snake body segments.
- Touch pointer capture with persistent heading after releasing the joystick.
- Food, golden food, scoring, local best score and AI leaderboard.
- Mobile-safe responsive HUD and controls.
- No network calls or external runtime dependencies.

Open index.html in a modern browser or serve this directory as static files. GitHub Actions deploys the root directory to GitHub Pages on every push to main.
