import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs, ThemeMessageRule } from 'claude-code'

import type { Live } from '../types'
import { makeColors } from './make-colors.js'
import { compactTokens, scene } from './scene'

const live = atom({ plugin: 'druve-theme', key: 'live' } as const, {
  percent: null,
  tokens: null,
  window: 200_000,
  isBusy: false,
  glanceAt: 0,
} satisfies Live)

// Druve's ink surfaces, a few points of lightness apart; solid so the chat stands off the blue scene.
const { theme, problems } = makeColors({
  label: 'Druve',
  only: 'dark',
  roles: { accent: '#6366F1', danger: '#F0525F', success: '#34D399', warning: '#F0B452', pro: '#A78BFA' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#121319',
        'surface-1': '#181A22',
        'surface-2': '#1E1F2A',
        'surface-3': '#22243A',
        'text-primary': '#F4F4F7',
        'text-secondary': '#B9BAC6',
        'text-muted': '#8B8C9A',
      },
    },
  },
})

// No boxes: the person's words sit straight on the scene in Druve's light indigo, Claude's in paper.
const edgeless: ThemeMessageRule = {
  backgroundColor: 'transparent',
  borderWidth: 0,
  shadow: 'none',
  radius: 0,
  paddingX: 0,
  paddingY: 4,
}

const PLAIN: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  backdrop: { scene: 'druve-juice', glass: { blur: 18, tint: '#121319', opacity: 0.7 } },
}

const LOOK: ThemeSetArgs = {
  ...PLAIN,
  style: {
    Text: { fontFamily: ['sans'], color: '#E6E6EC', lineHeight: 24 },
    Heading: { fontFamily: ['sans'], fontWeight: 'semibold', letterSpacing: -0.4, color: '#F4F4F7' },
    // The app's readability check only trusts a solid fill, so the person's words get one
    // matched to the scene behind the chat column: no border, no shadow, no visible edge.
    UserMessage: { ...edgeless, backgroundColor: '#151525', radius: 14, paddingX: 14, paddingY: 8, color: '#C7CCFF' },
    AssistantMessage: { ...edgeless, color: '#E6E6EC' },
    ToolUse: { fontFamily: ['code'], color: '#8B8C9A', backgroundColor: 'transparent', borderWidth: 0, shadow: 'none', radius: 0, paddingX: 0 },
  },
}

async function refresh($: EngineInterface, patch: Partial<Live> = {}) {
  const { context } = await $.session.usage()
  const prev = await read($, live)
  const percent = context.percent ?? null
  const isRising = percent !== null && percent !== prev.percent
  const next: Live = {
    ...prev,
    percent,
    tokens: context.tokens ?? null,
    window: context.window,
    ...(isRising ? { fillFrom: prev.percent ?? 0, fillAt: await $.clock.now() } : {}),
    ...patch,
  }
  await update($, live, () => next)
  $.ui.status(percent === null ? 'druve · context —' : `druve · ${percent}% context · ${compactTokens(next.tokens ?? 0)}`)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) $.ui.toast(unpainted)

    try {
      await $.theme.set(LOOK)
    } catch (error) {
      $.ui.log(String(error))
      await $.theme.set(PLAIN)
    }
    await refresh($, { isBusy: false })

    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    await update($, live, v => ({ ...v, isBusy: true }))
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const now = await $.clock.now()
    await update($, live, v => ({ ...v, glanceAt: now }))
    const result = await next(e)
    await refresh($)
    return result
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    await refresh($, { isBusy: false })
    return result
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.plugin !== 'druve-theme') {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    const state = await read($, live)
    const now = await $.clock.now()
    const alt =
      state.percent === null
        ? 'Druve signal grid with a context gauge and two pixel companions'
        : `Druve signal grid; context gauge at ${state.percent} percent`

    return <Svg source={scene(state, now)} alt={alt} isInteractive />
  })
}
