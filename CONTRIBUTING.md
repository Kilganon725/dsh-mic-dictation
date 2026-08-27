# Contributing

Thanks for considering a contribution to dsh-mic-dictation.

## Project layout

```text
lib/index.js          host half (empty apply)
lib/client.js         browser half (lazy-CJS factory bundle)
cordis.patch.yml      bundle patch that inserts the plugin entry
scripts/validate.mjs  package validation used by CI
```

## Validate your changes

No build step is required. Run:

```bash
npm test
```

or:

```bash
node scripts/validate.mjs
```

## Release checklist

1. Update CHANGELOG.md.
2. Bump the version with npm version patch.
3. Push the commit and tag with git push origin main --tags.
4. Publish to npm with npm publish --access public.

Before opening a PR, make sure npm test passes and that you only changed the files relevant to your change.
