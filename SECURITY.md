# Trust and verification

## What runs where

Arco replaces the **renderer** of a compatible T3 Code desktop installation. It is not a sandbox, and installing it does not reduce your permissions. It can access whatever the connected host exposes to the frontend, including private transcripts, changes, connected environments and command execution. A local folder can change after you select it. Protect its contents and use a separate test environment before trusting a new revision.

- Review the [upstream security model](https://github.com/pingdotgg/t3code/blob/9bb27ecf608bc87096d985f44abdd5e7f2389ac2/SECURITY.md) and [custom frontend warning](https://github.com/pingdotgg/t3code/blob/9bb27ecf608bc87096d985f44abdd5e7f2389ac2/docs/user/custom-frontends.md). Accounts, permissions, credentials, approvals and provider execution continue to belong to the host.
- This project does not ship a desktop executable, backend, credentials, telemetry service or hosted proxy. The host can still use its own login, relay, provider, update and telemetry services. A local build is not a promise of zero network traffic.
- Do not enter credentials into a page opened directly from a build folder. Select the local folder from the trusted desktop app. Do not select a URL supplied by a stranger.
- A digest in the same checkout as the source is for checking consistency, not for authenticating the publisher. Review the changes, scripts, upstream revision and package provenance independently.

## Verification before switching

1. Inspect `source-manifest.json`. Verify the declared files with `.\Prepare-Arco.ps1 -VerifyOnly`. Reject unexpected files, symlinks, credentials, machine-specific paths, history exports, private captures or executable release artifacts. Make sure a fresh checkout preserves LF line endings.
2. Prepare a clean workspace. Confirm its Git HEAD matches the pinned upstream commit, and confirm the registry lock digest. Review new and modified files, not just tracked diffs. The overlay should not change host authentication, server code, desktop preload, permission policy, providers or the dependency lockfile.
3. Build from the prepared directory in a clean shell. Reject a local `.env` file or injected build endpoints. The output must be new and contain the HTML entry point, original Arco icon, manifest, attribution and third-party notices. Do not ship the locally generated bundle on the strength of the source license.
4. Run `.\Test-Arco.ps1`. Its focused checks cover host selection and bootstrap, preview bridge, permissions, approvals, composer, queue, navigation, transcript and change review. This is not a complete assessment of the upstream software or its dependency graph.
5. In an isolated host with synthetic content, check startup and reload. Open two threads, filter and clear the sidebar, then navigate using the keyboard. Paste and edit a URL without visiting it. Verify literal paste and check that a queued file keeps its name.
6. Replay a reply with multiple tools. Expand details, keep focus on the disclosure, inspect the final reply and ensure it stays put on completion. Scroll back during another reply; new content must not drag you to the end. Repeat in narrow and wide layouts. Confirm the progress indicator stops and focus remains readable with reduced motion.
7. Test a read-only diff with a disposable project. Check that viewing it does not modify the working tree. Verify the host still owns its permission prompts and native recovery menu. Save unsent work and restore the bundled frontend before deleting a selected local build.

## Reporting concerns

For suspected privacy or trust issues, return to **View > Restore Bundled Frontend** and stop using the affected output. Report the affected revision, host version and a minimal synthetic example privately to the maintainer. Never post credentials, environment files, private code, pairing URLs, trace dumps or real chat screenshots. For issues in the host itself, follow [T3 Code's disclosure guidance](https://github.com/pingdotgg/t3code/blob/9bb27ecf608bc87096d985f44abdd5e7f2389ac2/SECURITY.md).
