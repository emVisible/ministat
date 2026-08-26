<div align="center">

# MiniStat

**你的机器，一眼可见。**

轻量级 macOS 系统监视器 —— CPU、内存、网络，常驻菜单栏或悬浮于桌面。

[English](README.md) | [简体中文](README.zh-CN.md)

[![CI](https://github.com/emVisible/ministat/actions/workflows/ci.yml/badge.svg)](https://github.com/emVisible/ministat/actions/workflows/ci.yml) [![Release](https://img.shields.io/github/v/release/emVisible/ministat)](https://github.com/emVisible/ministat/releases/latest) [![Platform](https://img.shields.io/badge/platform-macOS-black)](https://github.com/emVisible/ministat/releases/latest)

[下载](https://github.com/emVisible/ministat/releases/latest) · [官网](https://ministat.vercel.app)

</div>

## 为什么做它

大多数监控工具是一个需要你费心管理的窗口。MiniStat 更像一句耳语 —— 几条玻璃质感的进度条，安静地待在菜单栏里，或悬浮在桌面一角，需要时一眼可见，不需要时从不打扰。

## 功能

**监控**

- CPU 占用 —— 负载越高，进度条色相越暖
- 内存占用，含百分比与 GB 数值
- 网络上传 / 下载速度，单位自动换算
- 悬停「丰富」布局可查看占用最高的进程

**显示**

- 三种显示模式：悬浮窗、菜单栏，或同时开启
- 三种小部件布局：标准、极简、丰富
- 深色 / 浅色主题

**自定义**

- 主题色：绿蓝渐变、单色，或自定上下行颜色
- 透明度、字号、圆角半径、刷新间隔
- 网速单位：自动、B、KB、MB、GB

**桌面集成**

- 窗口置顶、拖拽移动、锁定位置
- 鼠标穿透模式
- 开机自启
- 全局快捷键 <kbd>⌘⇧M</kbd> 呼出 / 隐藏小部件

## 下载

前往 [Releases](https://github.com/emVisible/ministat/releases/latest) 获取最新 DMG。

> 当前构建未签名 —— 首次启动请右键应用选择「打开」，或在 系统设置 → 隐私与安全性 中放行。

## 开发

```bash
pnpm install
pnpm dev          # 本地开发
pnpm build:mac    # macOS DMG
pnpm build:win    # Windows NSIS
pnpm build:linux  # Linux AppImage / deb
```

需要 Node 18+ 与 [pnpm](https://pnpm.io) 10。

基于 [Electron](https://www.electronjs.org)、React、TypeScript 与 electron-vite 构建。宣传官网位于 [`website/`](website)，部署于 Vercel。

## 许可

© emVisible. 保留所有权利。
