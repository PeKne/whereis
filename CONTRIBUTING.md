# Contributing to whereis

Thanks for your interest! This project is in an early stage — issues and PRs are
very welcome.

## Workflow

1. Find an issue on the [project board](https://github.com/PeKne/whereis) (or open
   one to discuss a new idea first).
2. Fork and create a branch: `git checkout -b feat/short-description`.
3. Make your change. Keep it focused and match the surrounding code style.
4. Ensure checks pass locally:
   ```bash
   npm run lint
   npm run typecheck
   npm run build
   ```
5. Open a pull request describing the change and linking the issue.

## Code style

- TypeScript, strict mode.
- Keep the LLM boundary safe: the model returns a **structured spec**, and the
  server assembles Overpass QL — never execute raw model output as a query.

## Contributor License Agreement (CLA)

To keep the option of dual-licensing the project open, contributors may in the
future be asked to sign a lightweight CLA granting the maintainer the right to
relicense contributions. This is not yet enforced; it is noted here so the
intent is clear. Nothing here changes the AGPL-3.0 license of the project.
