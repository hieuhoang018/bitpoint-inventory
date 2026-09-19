# Contributing

## Repository workflow

We use two permanent branches:

| Branch    | Purpose                                                  |
| --------- | -------------------------------------------------------- |
| `main`    | Stable, releasable state. No direct development commits. |
| `develop` | Integration branch for ongoing development.              |

Normal flow:

```
develop
  -> feature/fix/etc. branch
  -> Pull Request
  -> review
  -> merge into develop
```

At sprint/release milestones:

```
develop
  -> Pull Request
  -> main
```

## Branch naming

Use a short prefix and a short, lowercase, hyphenated description:

| Prefix      | Use for                               | Example                                    |
| ----------- | ------------------------------------- | ------------------------------------------ |
| `feature/`  | New functionality                     | `feature/item-search`, `feature/item-crud` |
| `fix/`      | Bug fixes                             | `fix/search-validation`                    |
| `docs/`     | Documentation only                    | `docs/update-requirements`                 |
| `chore/`    | Setup, tooling, maintenance           | `chore/project-setup`                      |
| `refactor/` | Restructuring without behavior change | `refactor/search-service`                  |

## Commits

Every commit message must start with a prefix (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`) followed by a short, imperative summary. Below the summary, add a few short bullet points describing what was done.

```
feat: add item search endpoint

- Add search route for name, nickname and barcode
- Validate empty search input
- Add tests for barcode lookup
```
