# Contributing

Issues and PRs are welcome. If you're planning something bigger than a fix, open an issue first so we can agree on it before you spend the time.

## Setup

You need Node 22 or newer (CI uses 24) and pnpm 10.

```bash
pnpm install
pnpm build
node dist/index.cjs my-bot   # try the CLI you just built
```

## How it's put together

- `src/` is the CLI: prompts, then `scaffold.ts` copies the base template and runs the installers for the options you picked.
- `template/base/<language>/` is the bot every option starts from.
- `template/extras/<feature>/<language>/` holds the files a feature adds (`slash`, `prefix`, `both`, `database-mongodb`, `helpers`).
- `src/installers/` copies those extras in and edits `index` / `client` to wire them up.

Installers edit template files with `patch()`, which looks for an exact line and throws if it isn't there. So if you reword a line in a template, check whether an installer uses it as an anchor (search `src/installers` for it) and update both.

## Changing templates

Every template exists twice, TypeScript and JavaScript. Change both, and keep them doing the same thing.

The TypeScript template is an ES module, so relative imports need the `.js` extension (`./handlers/events.js`), even though the file on disk is `.ts`.

## Tests

```bash
pnpm test
```

This scaffolds all 24 option combinations into `.smoke/`, builds the TypeScript ones with `tsc`, and boots every bot without a token. A combination passes when the bot gets as far as login. If you add a new prompt option, add it to the loops in `test/smoke.cts` too.

CI runs the same test on every PR.

## Commits

Releases are automatic: every push to `main` runs semantic-release, which reads the commit messages to pick the next version. So use [Conventional Commits](https://www.conventionalcommits.org/):

| prefix | release |
|---|---|
| `fix:` | patch (1.0.7 → 1.0.8) |
| `feat:` | minor (1.0.7 → 1.1.0) |
| `feat!:` or a `BREAKING CHANGE:` footer | major |
| `docs:`, `test:`, `ci:`, `chore:`, `refactor:` | none |

Keep each commit to one change. Don't bump the version in `package.json`, the release does that.

## Pull requests

- Branch off `main`.
- `pnpm build && pnpm test` passes.
- Say what changed and why. If it changes the generated bot, paste the relevant part of what it now generates.
