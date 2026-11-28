# Rejected or adjusted AI suggestions

## Branch 1: walking skeleton

### 1. Keep the originally selected Next.js 15 patch

- **Originally selected:** Next.js 15.5.6.
- **Why changed:** Installation reported that this release had a known security vulnerability, and the production dependency audit identified vulnerable PostCSS and Sharp dependency paths.
- **Replacement:** Next.js 16.4.6, the current stable major available during this slice; production dependency audit then reported zero vulnerabilities.

### 2. Keep the originally selected Vitest 3 patch

- **Originally selected:** Vitest 3.2.4.
- **Why changed:** The full dependency audit reported critical and moderate advisories in Vitest and its transitive dependencies. Updating to 3.2.7 still left the advisories unresolved.
- **Replacement:** Vitest 5.1.2, the patched release compatible with the repository's Node.js 26 runtime; the full dependency audit then reported zero vulnerabilities.

### 3. Configure JSX through Vite's esbuild option

- **Originally selected:** Set `esbuild.jsx` to `"automatic"` in `vitest.config.ts`.
- **Why changed:** With the selected current Vite/Vitest stack, that option was unsupported by the types and was ignored by the active Oxc transform, so the page smoke test could not parse JSX.
- **Replacement:** Configure the Vite React plugin in the Vitest configuration and mark the package as ESM. This keeps the root-page render test passing without a custom or untyped transformer option.
