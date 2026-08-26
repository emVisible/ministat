<div align="center">

# MiniStat

**Your machine, at a glance.**

Lightweight macOS system monitor — CPU, RAM and network, alive in your menu bar or a floating widget.

[English](README.md) | [简体中文](README.zh-CN.md)

[![CI](https://github.com/emVisible/ministat/actions/workflows/ci.yml/badge.svg)](https://github.com/emVisible/ministat/actions/workflows/ci.yml) [![Release](https://img.shields.io/github/v/release/emVisible/ministat)](https://github.com/emVisible/ministat/releases/latest) [![Platform](https://img.shields.io/badge/platform-macOS-black)](https://github.com/emVisible/ministat/releases/latest)

[Download](https://github.com/emVisible/ministat/releases/latest) · [Website](https://ministat.vercel.app)

</div>

## Why

Most monitors are windows you have to manage. MiniStat is a whisper — a few glassy bars that sit quietly in your menu bar or float above your desktop, and stay out of the way until you need them.

## Features

**Monitor**

- CPU usage — the bar shifts hue as load rises
- RAM usage with percentage and GB
- Network up/down speed with auto units
- Hover the complex layout for top processes

**Display**

- Three display modes: floating widget, menu bar, or both
- Three widget layouts: standard, inline, complex
- Dark and light theme

**Customize**

- Accent colors: green-blue, monochrome, or custom
- Opacity, font size, corner radius, refresh interval
- Network unit: auto, B, KB, MB, GB

**Desktop integration**

- Always on top, drag to move, lock position
- Click-through mode
- Launch at login
- Global shortcut <kbd>⌘⇧M</kbd> to toggle the widget

## Download

Grab the latest DMG from [Releases](https://github.com/emVisible/ministat/releases/latest).

> The build is currently unsigned — on first launch, right-click the app and choose **Open**, or allow it in System Settings → Privacy & Security.

## Development

```bash
pnpm install
pnpm dev          # start dev
pnpm build:mac    # macOS DMG
pnpm build:win    # Windows NSIS
pnpm build:linux  # Linux AppImage / deb
```

Requires Node 18+ and [pnpm](https://pnpm.io) 10.

Built with [Electron](https://www.electronjs.org), React, TypeScript and electron-vite. The marketing site lives in [`website/`](website) and ships to Vercel.

## License

© emVisible. All rights reserved.
