export type Live = {
  percent: number | null
  tokens: number | null
  window: number
  isBusy: boolean
  glanceAt: number
  /** The level the juice rises from, and when that rise began. */
  fillFrom?: number
  fillAt?: number
}

declare module 'claude-code' {
  interface PluginState {
    'druve-theme': { live: Live }
  }
}
