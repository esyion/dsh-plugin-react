import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { PLUGIN_NAME } from './src/shared/constants'

/**
 * The build MUST satisfy the DSH Client ModuleLoader contract:
 *
 *   window.__ModuleLoader__.load({ id, factory(require) { ... } })
 *
 * Rules encoded here:
 * - Single CJS file `lib/client.js`. Do NOT add dynamic import(): DSH expects
 *   its own `require.async("./client.<name>.js")` chunk convention.
 * - react / react-dom / react/jsx-runtime are EXTERNAL: the host provides them
 *   from its shared module table. Bundling React creates a second instance and
 *   breaks hooks. They compile to `require("...")` calls resolved at runtime.
 * - banner/footer wrap the compiled module body into the lazy factory; the
 *   module body (CSS injection, component defs) only runs at materialization.
 * - react-dom and react-dom/client are external too, so a plugin that mounts
 *   its own portal/root uses the host's React 19 instance, never a copy.
 */
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'lib',
    // `lib/` may also hold your Host-side ESM modules (index.js imports them).
    // Vite would otherwise wipe the folder on every build. Only client.js is
    // written here; stale older builds are overwritten in place.
    emptyOutDir: false,
    target: 'es2022',
    lib: {
      entry: 'src/client/main.tsx',
      formats: ['cjs'],
      fileName: () => 'client.js',
    },
    rollupOptions: {
      external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client'],
      output: {
        banner: [
          'window.__ModuleLoader__.load({',
          `  id: ${JSON.stringify(PLUGIN_NAME)},`,
          '  factory(require) {',
          '    var module = { exports: {} };',
          '    var exports = module.exports;',
        ].join('\n'),
        footer: ['    return module.exports.default || module.exports;', '  },', '});'].join('\n'),
      },
    },
  },
})
