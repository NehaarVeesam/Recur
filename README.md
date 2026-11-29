# Recur

A local-first journal for tracking Data Structures and Algorithms practice — approaches, mistakes, revisions, and Python solutions, stored as plain text files you own.

---
## Features

- Structured problem logs with overview, approaches, learning, mistakes, and code sections
- Revision queue for problems marked *Need Revision*
- Python editor with syntax highlighting and optional formatting via [Black](https://black.readthedocs.io/)
- Search, sort, and filter by difficulty, tags, favorites, and recency
- Analytics dashboard for progress and topic coverage

## Getting Started

**Requirements:** Node.js 20.19+ on the 20.x line, or 22.12+. Python 3 and Black are optional for code formatting.

```bash
git clone <your-repo-url>
cd recur
npm install
```

Copy `.env.example` to `.env` in the project root, then fill in `R_Username` and
`R_Password` with the credentials you want to use. In PowerShell, run
`Copy-Item .env.example .env` if you don't already have a `.env` file. You can also
set the two variables in the server environment. Restart the server after changing
either value.

Run `npm run dev` and sign in at [http://localhost:3000](http://localhost:3000).

### Production build

```bash
npm run build
npm start
```

Use the `PORT` environment variable to change the listen port (default `3000`).
The build writes the frontend to `dist/` and the Node server to `build/`.
For Vercel, set `R_Username` and `R_Password` in the project's environment
variables and redeploy.

## Data Storage

Problem logs are saved in the `problems/` directory at the project root. The app starts with an empty journal — add problems from the UI or by creating `.txt` files yourself. To load optional demo entries, run `npm run restore-seed`.

Files use a simple key–section format (`Title:`, `Statement:`, `Approach:`, `Learning:`, `Mistakes:`, `Code:`, etc.). See [`template.txt`](template.txt) for a complete example.

External edits to `.txt` files are supported — refresh the browser to load changes made outside the app.

## Development

| Command | Description |
| :------ | :---------- |
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm start` | Run production server |
| `npm run lint` | Type-check the project |
| `npm run verify` | Run parser and authenticated API smoke tests against the running server |

## License

Personal project. Use and modify freely for your own learning workflow.
