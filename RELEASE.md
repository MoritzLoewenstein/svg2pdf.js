# Publishing @moritzloewenstein/svg2pdf

Only pushes to `master` in `MoritzLoewenstein/svg2pdf.js` can publish. CI tests the build, installs the packed module without peers, and hands that exact archive to the publish job. Already published versions are skipped. Manual runs and pull requests only test and pack.

## Trusted publisher

The npm trusted publisher must match GitHub owner `MoritzLoewenstein`, repository `svg2pdf.js`, workflow `continuous-integration.yml` and environment `npm`. Restrict the [GitHub environment](https://github.com/MoritzLoewenstein/svg2pdf.js/settings/environments) to `master`. No npm secret is required.

## Releases

Use Node 26. Update the stable version in the manifest and lockfile with `npm version patch --no-git-tag-version` or the appropriate increment. Run `npm ci`, `npx playwright install chromium --only-shell`, `npm test` and `npm pack --dry-run`. Push the approved commit to `master`. The workflow uses OIDC with provenance and no token fallback. Verify the registry integrity and attestations before updating consumers.
