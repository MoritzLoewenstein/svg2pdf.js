# Publishing @moritzloewenstein/svg2pdf

Only pushes to `master` in `MoritzLoewenstein/svg2pdf.js` can publish. CI tests the build, installs the packed module without peers, and hands that exact archive to the publish job. Already published versions are skipped. Manual runs and pull requests only test and pack.

## Bootstrap 3.0.0

1. Create the [GitHub environment](https://github.com/MoritzLoewenstein/svg2pdf.js/settings/environments) `npm` and restrict deployments to `master`. Add `NPM_TOKEN` as an environment secret. Use a short-lived granular token with read/write permission to create packages in `@moritzloewenstein` and bypass 2FA for automated publishing.
2. Push the approved release commit to `master`. Check `npm view @moritzloewenstein/svg2pdf@3.0.0 version dist.integrity dist.attestations` against the workflow artifact and provenance. Revoke the token and remove the secret once verified.
3. In the npm package settings, add a GitHub Actions trusted publisher: owner `MoritzLoewenstein`, repository `svg2pdf.js`, workflow `continuous-integration.yml`, environment `npm`. Disallow traditional publishing tokens.

## Subsequent releases

Use Node 26. Update the stable version in the manifest and lockfile with `npm version patch --no-git-tag-version` or the appropriate increment. Run `npm ci`, `npx playwright install chromium --only-shell`, `npm test` and `npm pack --dry-run`. Push the approved commit to `master`. The workflow uses OIDC with provenance and no token fallback. Verify the registry integrity and attestations before updating consumers.
