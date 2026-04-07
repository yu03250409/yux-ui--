# Changesets Release Flow

This repository uses Changesets for independent versioning and publishing.

## Local Workflow

1. Create a changeset after feature/fix changes:

```bash
pnpm changeset
```

2. Commit the generated markdown file in `.changeset/`.

3. Update package versions (maintainers/CI):

```bash
pnpm version-packages
```

4. Publish packages:

```bash
pnpm release
```

## CI Workflow

On `main`, `.github/workflows/release.yml` will:

- open/update a "Version Packages" PR when changesets exist
- publish to npm with `NPM_TOKEN` after version PR is merged
