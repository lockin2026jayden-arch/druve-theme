# druve-theme

A Claude Code mod that dresses the desktop app in [Druve](https://druve.ai)'s look:

- **Druve palette:** ink `#121319` surfaces and the indigo signal `#6366F1`, with edgeless chat rows that sit straight on the scene.
- **Animated scene:** a dot grid fading out behind the chat, a slow indigo scan line, a perspective floor, a solid Druve mark with orbit rings, and drifting indigo shapes.
- **Context bar:** a tall vertical bar in the chat pane's left margin that fills with blue as the session's context window fills, with the percentage and token count under it.
- **Two pixel companions:** the Druve mark with square eyes, and an orange critter. They bob while idle, hop while Claude works, and glance toward the chat on each tool call.

The look draws in the desktop and mobile apps; the terminal shows the context figure on the status line.

## Install

At the prompt of a terminal session:

```
/plugin install druve-theme --marketplace lockin2026jayden-arch/druve-theme
```

Answer `y` to add the marketplace, then press Enter to install at the user scope.

From a shell:

```bash
claude plugin install druve-theme --marketplace lockin2026jayden-arch/druve-theme
```

In the desktop app, where `/plugin` does not run: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `lockin2026jayden-arch/druve-theme`, then **Add plugin**.

Installed at the user scope, the mod loads in every session started afterwards.
