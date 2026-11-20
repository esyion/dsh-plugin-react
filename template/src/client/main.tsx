import React from 'react'
import { PLUGIN_ID, SLOT_NAME, SLOT_ORDER } from '../shared/constants'

/** Minimal shape of the DSH client context this plugin uses. */
interface ClientContext {
  slots: {
    inject: (slot: string, factory: () => unknown) => void
    register: (options: Record<string, unknown>, component: React.ComponentType) => unknown
  }
}

const css = `
.${PLUGIN_ID}-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font: inherit;
  font-size: 12px;
  line-height: 1;
  color: inherit;
  opacity: 0.72;
  background: transparent;
  border: 1px solid currentColor;
  border-radius: 999px;
  padding: 4px 10px;
  cursor: pointer;
}
.${PLUGIN_ID}-chip:hover,
.${PLUGIN_ID}-chip:focus-visible {
  opacity: 1;
}
.${PLUGIN_ID}-chip:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
.${PLUGIN_ID}-chip__count {
  font-variant-numeric: tabular-nums;
  min-width: 12px;
  text-align: center;
}
`

function App() {
  const [count, setCount] = React.useState(0)
  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      {/* Component-local styles unmount with the component. */}
      <style>{css}</style>
      <button
        type="button"
        className={`${PLUGIN_ID}-chip`}
        onClick={() => setCount((c) => c + 1)}
        title="Demo counter — replace me with your real UI"
      >
        <span>Counter</span>
        <span className={`${PLUGIN_ID}-chip__count`}>{count}</span>
      </button>
    </div>
  )
}

/**
 * The object the ModuleLoader factory returns:
 * - `inject` names the DSH client services this module needs on ctx.
 * - `apply` registers the component into a slot that already allocates space.
 */
const client = {
  inject: ['slots'],
  apply(ctx: ClientContext) {
    ctx.slots.inject(SLOT_NAME, () =>
      ctx.slots.register({ name: SLOT_NAME, id: PLUGIN_ID, order: SLOT_ORDER }, App),
    )
  },
}

export default client
