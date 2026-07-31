# Contributing

Thank you for helping improve Guagua.

## Before starting

1. Search existing Issues and discussions.
2. Open an Issue before large behavioral or architectural changes.
3. Keep changes focused and avoid mixing unrelated refactors.
4. Do not submit copyrighted divination databases, private prompts, user data or credentials.

## Development checks

```bash
cd apps/api
./.venv/bin/python -m unittest discover -s tests -v
cd ../..
pnpm lint:web
pnpm build:web
```

Pull requests should explain the user-facing change, testing performed, privacy impact and any new dependencies or data sources.

## Content and safety

New prompts and skills must preserve the entertainment disclaimer and refusal boundaries. Do not add medical diagnosis, identity recognition, sensitive-trait inference, criminal guidance or guaranteed-outcome claims.

By contributing, you agree that your contribution is licensed under the Apache License 2.0.

