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
 */
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'lib',
    emptyOutDir: true,
    target: 'es2022',
    lib: {
      entry: 'src/client/main.tsx',
      formats: ['cjs'],
      fileName: () => 'client.js',
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime'],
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
