# ⑂ Git Branch Diff Studio

> A fast, local web UI for comparing files across Git branches — powered by Monaco Editor (the same engine behind VS Code).

![Git Branch Diff Studio](https://img.shields.io/badge/version-1.0.0-blue?style=flat-square) ![Node.js](https://img.shields.io/badge/node-%3E%3D18-green?style=flat-square) ![License](https://img.shields.io/badge/license-MIT-orange?style=flat-square)

---

## Features

- **Side-by-side or inline diff** — Monaco Editor with full syntax highlighting
- **Branch selector** — compare any two local or remote-tracking branches
- **File tree** — collapsible folder tree with changed/unchanged indicators
- **Search** — filter files by name in real time
- **Diffs Only mode** — hide unchanged files to focus on what matters
- **Splitter** — drag to resize the sidebar
- **Help panel** — press `F1` or click **Help** for quick reference
- **Language detection** — JS, TS, Python, Apex, SQL, YAML, and 20+ more

---

## Requirements

- **Node.js** 18 or later
- A local Git repository with at least two branches

---

## Installation

### From source

```bash
git clone <this-repo>
cd git-branch-diff-ui
npm install
```

### Global install (npm link)

```bash
npm install
npm link
# Now 'gitdiff' is available globally
```

---

## Usage

```bash
# Basic — opens browser at http://localhost:3000
gitdiff -g /path/to/your/repo

# Custom port
gitdiff -g /path/to/your/repo -p 8080

# Or via npm start (edit the path in package.json scripts)
npm start -- -g /path/to/your/repo
```

### CLI Options

| Flag | Description | Default |
|------|-------------|---------|
| `-g, --git-folder <path>` | Path to git repository **(required)** | — |
| `-p, --port <port>` | HTTP port to listen on | `3000` |
| `-h, --help` | Show help | — |

---

## How to Use

1. Launch the server with `-g` pointing at your repo
2. Open `http://localhost:<port>` in your browser
3. Select **FROM** and **TO** branches in the header
4. The badge shows how many files differ between the branches
5. Click any file in the sidebar to open its diff
6. Toggle **Diffs Only** to hide unchanged files
7. Drag the splitter to resize the sidebar
8. Switch between **Split** (side-by-side) and **Inline** views

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `F1` | Open Help panel |
| `Escape` | Close Help panel |
| `Ctrl+F` | Find in diff editor |
| `Alt+F5` | Jump to next diff hunk |
| `Shift+Alt+F5` | Jump to previous diff hunk |
| `Ctrl+\` | Toggle split / inline mode (in editor) |

---

## Project Structure

```
git-branch-diff-ui/
├── bin/
│   └── gitdiff.js          # CLI entry point (commander)
├── server/
│   ├── app.js              # Express app setup
│   ├── routes.js           # API route handlers
│   └── git.js              # simple-git wrappers
├── public/
│   ├── index.html          # Single-page app shell + Help panel
│   ├── styles.css          # Dark theme, animations, layout
│   └── app.js              # Monaco init, tree render, diff logic
├── package.json
└── README.md
```

---

## API Endpoints

The Express server exposes these endpoints (consumed by `app.js`):

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/branches` | List all local and remote-tracking branches |
| `GET` | `/api/files` | List all files in the repo (excluding `.git`) |
| `GET` | `/api/content?branch=&file=` | Get file content at a specific branch |
| `GET` | `/api/diffs?left=&right=` | List files that differ between two branches |

---

## Supported Languages (syntax highlighting)

JavaScript · TypeScript · JSX/TSX · JSON · HTML · CSS/SCSS · YAML · Markdown · Apex (`.cls`, `.trigger`) · Java · SQL · Python · Shell · Go · Rust · Ruby · PHP · C/C++ · C# · Swift · Kotlin · HCL/Terraform · TOML · Dockerfile · XML · …and plaintext fallback

---

## Dependencies

| Package | Purpose |
|---------|---------|
| [`express`](https://expressjs.com) | HTTP server |
| [`simple-git`](https://github.com/steveukx/git-js) | Git operations |
| [`commander`](https://github.com/tj/commander.js) | CLI argument parsing |
| [Monaco Editor](https://microsoft.github.io/monaco-editor/) | Diff viewer (loaded from CDN) |

---

## License

MIT (c) Mohan Chinnappan