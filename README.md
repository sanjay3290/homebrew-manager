# 🍺 Homebrew Manager

Manage Homebrew packages directly from VS Code. Install, update, and remove packages without leaving your editor.

## Features

### 📦 Package Management

- **View Installed Packages** - Browse all installed formulae and casks in a tree view
- **Search & Install** - Search the Homebrew registry and install packages with a quick pick
- **Update & Upgrade** - Check for outdated packages and upgrade individually or all at once
- **Package Details** - View package info, dependencies, and what depends on it
- **Uninstall** - Remove packages with dependency warnings

### ⚙️ Service Management

- **View Services** - See all Homebrew-managed services and their status
- **Start/Stop/Restart** - Control services directly from VS Code
- **Status Indicators** - Visual indicators for running, stopped, and error states

### 🔧 Maintenance

- **Brew Doctor** - Run diagnostics on your Homebrew installation
- **Cleanup** - Preview and remove old package versions

## Requirements

- **macOS** - This extension only works on macOS
- **Homebrew** - Must be installed ([https://brew.sh](https://brew.sh))

## Installation

1. Open VS Code
2. Go to Extensions (Cmd+Shift+X)
3. Search for "Homebrew Manager"
4. Click Install

Or install from command line:

```bash
code --install-extension sanjay3290.homebrew-manager
```

## Usage

### Viewing Packages

1. Click the Homebrew icon in the Activity Bar
2. Expand "Formulae" or "Casks" to see installed packages
3. Right-click a package for actions (Show Info, Uninstall)

### Installing Packages

1. Click the + icon in the Installed Packages view title
2. Type a package name to search
3. Select from the results to install

### Upgrading Packages

1. Switch to the "Outdated" view
2. Right-click a package and select "Upgrade"
3. Or use "Upgrade All Packages" from the Command Palette

### Managing Services

1. Switch to the "Services" view
2. Running services show a green play icon
3. Right-click to start, stop, or restart services

## Commands

| Command | Description |
|---------|-------------|
| `Homebrew: Refresh` | Refresh all package data |
| `Homebrew: Install Package` | Search and install a package |
| `Homebrew: Upgrade All Packages` | Upgrade all outdated packages |
| `Homebrew: Run Brew Doctor` | Run Homebrew diagnostics |
| `Homebrew: Cleanup Old Versions` | Remove old package versions |

## Extension Settings

This extension does not add any VS Code settings currently.

## Known Issues

- Some operations may take a while for users with many packages
- Cask upgrades may require administrator password (entered in terminal)

## Contributing

Contributions welcome! Please open issues or PRs on GitHub.

## License

MIT

---

**Enjoy brewing! 🍺**
