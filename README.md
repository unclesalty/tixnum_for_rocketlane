# TixNum for RocketLane

A Chrome Extension that displays task ticket numbers on RocketLane tasks. Works by observing data RocketLane already loads — **no API keys required**.

![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-green)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)

## Features

- 🏷️ **Display Task IDs** — Shows ticket numbers on tasks in List View, Kanban View, and Task Detail
- ⚡ **Zero Config** — Works immediately after installation, no API keys needed
- 🎨 **Customizable Format** — Configure how ticket numbers are displayed (e.g., `#123`, `CLIENT-1234`, `RL-5678`)
- 🌐 **Custom Domain Support** — Works with self-hosted or custom RocketLane domains
- 🔒 **Privacy-First** — No analytics, no external requests, all data stays in your browser

---

## Installation (Developer Mode)

### Prerequisites

- **Node.js** >= 18.x
- **npm** (comes with Node.js)
- **Chrome** >= 120

### Build the Extension

```bash
# Clone the repository
git clone <repository-url>
cd tixnum_rocketlane

# Install dependencies
npm install

# Build the extension
npm run build
```

This creates a `dist/` folder containing the built extension.

### Load in Chrome

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in the top-right corner)
3. Click **Load unpacked**
4. Select the `dist/` folder from this project
5. The TixNum icon should appear in your Chrome toolbar

### Verify Installation

1. Navigate to [app.rocketlane.com](https://app.rocketlane.com) (or your custom domain)
2. Open any project with tasks
3. You should see ticket number badges next to task names

---

## Usage

### Opening Settings

Click the TixNum icon in your Chrome toolbar to open the settings popup.

### Configuration Options

| Setting | Description | Default |
|---------|-------------|---------|
| **Enable TixNum** | Master toggle to show/hide all badges | ON |
| **Number Format** | Template for how ticket numbers display | `%client-%shortid` |
| **Badge Color** | Color of the badge text | `#5e6c84` |
| **Bold Numbers** | Whether badge text is bold | ON |
| **Show on List View** | Display badges in task list views | ON |
| **Show on Kanban View** | Display badges on kanban cards | ON |
| **Show on Task Detail** | Display badge in task detail panel | ON |
| **Excluded Projects** | Comma-separated project IDs to exclude | (empty) |
| **Custom Domain** | Your RocketLane domain (if not default) | (empty) |
| **Debug Mode** | Show diagnostic info in console | OFF |

### Number Format Tokens

The **Number Format** field supports these tokens:

| Token | Description | Example |
|-------|-------------|---------|
| `%id` | Full task ID | `1234567890` |
| `%shortid` | Last 4 digits of task ID | `7890` |
| `%client` | First word of the client/project name | `ACME` |

**Example Formats:**

| Format | Result |
|--------|--------|
| `#%id` | `#1234567890` |
| `%client-%shortid` | `ACME-7890` |
| `[%shortid]` | `[7890]` |
| `TASK-%id` | `TASK-1234567890` |

### Custom Domain

If you're using a self-hosted RocketLane instance or a custom domain, enter it in the **Custom Domain** field:

- Leave **blank** for the default `app.rocketlane.com`
- Enter just the hostname (e.g., `rocketlane.mycompany.com`)
- Do NOT include `https://` or trailing slashes

---

## Development

### Scripts

```bash
# Production build
npm run build

# Development build (with source maps)
npm run build:dev

# Watch mode (auto-rebuild on changes)
npm run watch

# Run unit tests
npm test

# Run E2E tests
npm run test:e2e

# Lint code
npm run lint
```

### Project Structure

```
tixnum_rocketlane/
├── public/
│   ├── manifest.json      # Chrome extension manifest
│   └── icons/             # Extension icons
├── src/
│   ├── content/           # Content scripts (injected into RocketLane)
│   │   ├── index.ts       # Main content script
│   │   ├── extractors/    # Task ID extraction strategies
│   │   ├── injector.ts    # Badge injection
│   │   └── selectors.ts   # DOM selectors
│   ├── popup/             # Extension popup UI
│   └── shared/            # Shared types and config
├── tests/                 # Unit and E2E tests
├── dist/                  # Built extension (load this in Chrome)
└── docs/build/            # Design documentation
```

### After Making Changes

1. Run `npm run build` (or use `npm run watch` for auto-rebuild)
2. Go to `chrome://extensions/`
3. Click the refresh icon (↻) on the TixNum extension
4. Refresh the RocketLane tab

---

## How It Works

TixNum extracts task IDs by observing data that RocketLane already loads:

1. **DOM Attributes** — Checks for `data-*` attributes and `href` links containing task IDs
2. **Network Interception** — Observes API responses that RocketLane fetches
3. **URL Parsing** — Extracts task IDs from the page URL (for detail views)

**No external API calls are made.** The extension runs entirely in your browser using data RocketLane already provides.

---

## Privacy

- ✅ **No analytics** — We don't track anything
- ✅ **No external requests** — All data stays in your browser
- ✅ **No API keys needed** — Works without credentials
- ✅ **Open source** — Full source code is available for review

---

## Troubleshooting

### Badges not appearing?

1. **Check the domain** — Make sure you're on the correct RocketLane domain (or configure your custom domain)
2. **Check the toggle** — Open settings and ensure "Enable TixNum" is ON
3. **Refresh the page** — Sometimes a hard refresh (Cmd+Shift+R) is needed
4. **Check view toggles** — Ensure the view you're on (List/Kanban/Detail) is enabled
5. **Enable Debug Mode** — Turn on debug mode and check the browser console for logs

### Extension not loading?

1. Make sure you built the extension (`npm run build`)
2. Make sure you're loading the `dist/` folder, not the root folder
3. Check `chrome://extensions/` for any error messages

### Custom domain not working?

- Enter only the hostname (e.g., `rocketlane.mycompany.com`)
- Do NOT include `https://` or paths
- The domain must be a valid hostname with at least one dot

---

## License

MIT

---

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
