# Arco

An unofficial, desktop-first frontend for **T3 Code**. Follow several coding agents, review changes and keep your place in a long conversation without changing your agent backend.

**Windows preview · T3 Code Nightly `0.1.17-nightly.20261216.6329`**. Check **About T3 Code** first. The frontend and host use the same source revision; other versions are not certified. Arco is independent of T3 Tools, Cursor and xAI. It does not provide a model subscription, a server or a copy of another application.

> **Trust this as desktop code, not as a theme.** A custom frontend can see connected conversations and workspaces, request actions and run commands through your host. Review the [trust model](SECURITY.md) and source before you load a build. Save unsent drafts before switching.

## What changes

- **Agent navigation.** Group chats by project or use a flat list, then filter by status, pull request, environment and source. Search and keyboard navigation follow the filtered list. Clear filters to return to the full view.
- **Transcript.** Inspect live commands, grouped tool activity and results. Opening details is a choice: finishing a reply should not close them, move keyboard focus to the body or pull you away from older messages.
- **Composer.** Pasting a single web URL shows a compact, editable label. The actual URL stays in the message. Use **Ctrl+Shift+V** for literal paste. The label does not fetch link previews. The queue tray keeps pending messages and attachment names together.
- **Workspace.** Use the command palette, workspace editor picker and change-review panel with the actions and permissions the host makes available. The desktop app retains control of the connection and native recovery menu.

Arco follows the host's data rather than simulating another service. A filter cannot discover a pull request your host has not associated with a thread. Provider-specific features, cloud reactions and exact motion matching are not implied. Device previews use the generic fallback instead of bundled 3D models.

## Build locally

Use a short Windows x64 checkout path, PowerShell, Git, [Vite+](https://viteplus.dev/) (`vp` on PATH) and a clean shell. The host pins Node **26.14.0** and pnpm **12.26.0**. GitHub and package registry access are required for an uncached first build. Do not copy credentials or environment files into this checkout.

From the directory containing this README:

```powershell
.\Prepare-Arco.ps1 -VerifyOnly
.\Prepare-Arco.ps1
.\host-6329\Build-Arco.ps1 -Install
```

1. **Verify** checks the declared local overlay files against [the manifest](source-manifest.json) without fetching anything. It catches accidental changes, not a maliciously replaced repository.
2. **Prepare** downloads the [pinned upstream checkout](https://github.com/pingdotgg/t3code/tree/9bb27ecf608bc87096d985f44abdd5e7f2389ac2) into a new, ignored `host-6329` directory. It verifies the commit and lockfile, then installs the complete replacement and additional source files. It does not change your installed app.
3. **Build** installs only the selected host workspaces with the frozen lockfile and lifecycle scripts disabled, compiles the renderer and checks the output. Use the script **inside the prepared checkout**, not the source copy at the top level.

Run [the verification steps](#verify-the-build) before loading a candidate. For another build, keep the old folder intact and run `.\host-6329\Build-Arco.ps1 -OutputName dist-arco-next`. To start with a clean host, use `.\Prepare-Arco.ps1 -WorkspaceName host-review` and substitute that name above. Existing workspaces and output folders are never reused by the preparation and build steps respectively.

## Load or roll back

1. Save drafts. In T3 Code, tap **Alt** on Windows to expose the native menu.
2. Choose **View > Use Custom Frontend**. Select **`host-6329\apps\web\dist-arco`**, the folder containing `index.html`. Do not select the file or a source directory.
3. Only if you trust that build, choose **Trust and Use**. The window reloads and the selection persists on this device.
4. To return to the stock interface, use the native **View > Restore Bundled Frontend**. Restore first if you need to move or remove the selected directory.

Opening `index.html` in a browser is not a substitute for the host. See the [official desktop instructions](https://github.com/pingdotgg/t3code/blob/9bb27ecf608bc87096d985f44abdd5e7f2389ac2/docs/user/custom-frontends.md) for what happens during a reload.

## Verify the build

After the frozen install, run the web typecheck and selected unit and browser tests. The browser test runner needs the matching Playwright Chromium headless shell; the first command downloads it if it is missing.

```powershell
.\host-6329\apps\web\node_modules\.bin\playwright.cmd install chromium --only-shell
.\Test-Arco.ps1
```

For a typecheck only, use `.\Test-Arco.ps1 -TypecheckOnly`. The verifier compares staged overlay files against the manifest and expects a fresh unmodified candidate. This is a focused suite, not a claim that every upstream test or provider was exercised. A [manual release checklist](SECURITY.md#verification-before-switching) covers the host-specific checks.

## Source and attribution

This repository contains the complete readable files that implement Arco, their tests, branding, build scripts and a pinned materializer. It is not a binary release or a patch requiring a preexisting fork. Unchanged T3 Code files come from the pinned official checkout rather than being duplicated here. Review changes there with `git -C host-6329 status --short` and `git -C host-6329 diff -- apps/web`; Git diffs omit new files, so also review the new paths listed in the manifest.

The [MIT license](LICENSE) covers the included T3 Code source and Arco modifications. See the [upstream trademark policy](https://github.com/pingdotgg/t3code/blob/9bb27ecf608bc87096d985f44abdd5e7f2389ac2/TRADEMARK.md) and [renderer notice](apps/web/public/ARCO-NOTICE.txt). Arco's identity is its own. Third-party dependencies and media retain their own terms. Build for local use; do not assume the source license covers redistribution of the compiled application.
