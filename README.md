# MiniStat

Lightweight system monitor for macOS — shows CPU, RAM, and network usage in a floating widget or directly in the menu bar.

## Features

- **CPU** usage bar
- **RAM** usage with percentage and GB
- **Network** up/down speed
- **Three display modes**: Widget only, Menu bar only, Both
- **Three widget layouts**: Standard, Inline, Complex
- **Theme**: Dark / Light
- **Always on top**, Click-through mode, Lock position
- **Adjustable** opacity, font size, accent color, refresh interval

## Install

```bash
pnpm install
```

## Development

```bash
pnpm dev
```

## Build

```bash
pnpm build:mac      # macOS DMG
pnpm build:win      # Windows NSIS
pnpm build:linux    # Linux AppImage
```

## Usage

- Widget displays CPU, RAM, Network stats as a floating transparent window
- macOS menu bar mode shows live stats in the menu bar
- Right-click tray icon or press `⌘⇧M` to toggle widget
- Open Settings from the tray menu to customize everything
