# Contributing to Homebrew Manager

Thanks for your interest in contributing! This project is open to everyone.

## How to Contribute

### 1. Fork and Clone

```bash
git clone https://github.com/sanjay3290/homebrew-manager.git
cd homebrew-manager
npm install
```

### 2. Create a Branch

```bash
git checkout -b feature/your-feature-name
# or
git checkout -b fix/your-bug-fix
```

### 3. Make Your Changes

- Write clean, readable code
- Follow existing code style
- Add tests if applicable
- Update documentation if needed

### 4. Test Your Changes

```bash
# Compile TypeScript
npm run compile

# Run linting
npm run lint

# Fix lint issues
npm run lint:fix

# Test in VS Code
# Press F5 to launch Extension Development Host
```

### 5. Submit a Pull Request

- Push your branch to your fork
- Open a PR against `main`
- Describe what your changes do
- Link any related issues

## What Can You Contribute?

- Bug fixes
- New features
- Documentation improvements
- Test coverage
- Performance improvements
- UI/UX enhancements

## Development Setup

### Prerequisites

- Node.js 20+
- macOS (required for testing with Homebrew)
- VS Code or compatible IDE
- Homebrew installed

### Project Structure

```
src/
├── extension.ts          # Entry point
├── brew/
│   ├── BrewService.ts    # CLI wrapper
│   ├── cache.ts          # Caching layer
│   └── types.ts          # TypeScript types
├── ui/
│   ├── PackageTreeProvider.ts    # Installed packages view
│   ├── OutdatedTreeProvider.ts   # Outdated packages view
│   ├── ServicesTreeProvider.ts   # Services view
│   └── PackageDetailPanel.ts     # Package info webview
└── utils/
    └── terminal.ts       # Terminal utilities
```

### Useful Commands

| Command | Description |
|---------|-------------|
| `npm run compile` | Compile TypeScript |
| `npm run watch` | Watch mode |
| `npm run lint` | Run ESLint |
| `npm run lint:fix` | Fix lint issues |
| `npm run package` | Create .vsix package |

## Code Style

- Use TypeScript strict mode
- Follow existing naming conventions
- Keep functions focused and small
- Add JSDoc comments for public APIs
- Handle errors gracefully with try/catch

## Releasing

Releases are automated via GitHub Actions when a tag is pushed:

```bash
# Create and push a tag
git tag v0.1.1
git push origin v0.1.1
```

This will:
1. Build and lint the extension
2. Publish to Open VSX

## Questions?

Open an issue if you have questions or need help getting started.

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
