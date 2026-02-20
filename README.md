# Recent Files New Tab

An Obsidian plugin that replaces the default empty new tab page with a clean list of your most recently modified files.

## Features

- Automatically replaces empty new tab pages with a recent files list
- Click any file to open it in the current tab
- Configurable file count (1-20) via plugin settings
- Displays file name, folder path, and relative modification time for each entry
- Inherits your theme's colors and styling via CSS variables
- Auto-refreshes when files are created, modified, deleted, or renamed

## Installation

### Manual

1. Download `main.js`, `manifest.json`, and `styles.css` from the latest release
2. Create a folder called `recent-files-new-tab` inside your vault's `.obsidian/plugins/` directory
3. Place the three files inside that folder
4. Restart Obsidian and enable the plugin in Settings > Community plugins

### Building from source

1. Clone this repository
2. Run `npm install`
3. Run `npm run build` for a production build, or `npm run dev` for a development build with source maps
4. Copy `main.js`, `manifest.json`, and `styles.css` to your vault's `.obsidian/plugins/recent-files-new-tab/` directory

## Configuration

In Settings > Community plugins > Recent Files New Tab, you can set the number of recent files displayed (1-20, default 10).

## How it works

The plugin registers a custom view type and listens for new empty tabs via Obsidian's `layout-change` workspace event. When a new empty leaf is detected, it replaces the default empty view with the recent files list. The file list is sorted by modification time and updates automatically as your vault changes.

## Compatibility

Requires Obsidian 1.0.0 or later. Works with both light and dark themes, including Minimal.
