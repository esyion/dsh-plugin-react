# __TITLE__

A DeepSeek Harness (DSH) web plugin built from the `dsh-plugin-react` template
(Vite + React 19/TSX).

## What it does

Registers a demo counter chip into the `__SLOT__` slot, below the message
composer. Clicking it increments the counter. Replace `src/client/main.tsx`
with your real component.

## Usage

After installation the chip appears under the message composer on the DSH web
page. Click the chip to increment the counter.

## Development

- `pnpm dev` (or `npm run dev`) rebuilds `lib/client.js` on change; an open DSH
  page hot-swaps the rebuilt plugin (component state resets on each swap).
- `pnpm verify` runs the type check, the build and `scripts/check-bundle.mjs`,
  which asserts the bundle still matches the ModuleLoader contract.

## Limitations

- The plugin renders inside one slot and keeps to its flow; it does not draw
  overlays over host controls.
- React 19 is provided by the host's shared module table; never bundle React into
  `lib/client.js`.
