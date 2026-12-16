# Run after Prepare-Arco.ps1 and the frozen install in Build-Arco.ps1.
[CmdletBinding()]
param(
    [ValidatePattern('^host-[a-zA-Z0-9][a-zA-Z0-9-]*$')]
    [string]$WorkspaceName = 'host-6329',
    [switch]$TypecheckOnly
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$workspace = Join-Path $PSScriptRoot $WorkspaceName
$manifest = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'source-manifest.json') -Raw | ConvertFrom-Json
& (Join-Path $PSScriptRoot 'Prepare-Arco.ps1') -VerifyOnly
if (-not (Test-Path -LiteralPath (Join-Path $workspace '.git'))) {
    throw 'Prepare the matching source checkout before testing.'
}
$head = git -C $workspace rev-parse --verify HEAD
if ($LASTEXITCODE -ne 0 -or $head -cne $manifest.revision) { throw 'Wrong T3 host revision.' }
foreach ($entry in $manifest.files) {
    $file = Join-Path $workspace $entry.path
    if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $entry.sha256) {
        throw "Workspace differs from the verified release: $($entry.path)"
    }
}

Push-Location -LiteralPath $workspace
try {
    $tsc = Get-ChildItem node_modules/.pnpm/@effect+tsgo-win32-x64* -Recurse -Filter tsc.exe |
        Where-Object { $_.FullName -match '7\.1\.1-rc' } | Select-Object -First 1
    if (-not $tsc) { throw 'Install frozen dependencies first. This verifier targets Windows x64.' }
    & $tsc.FullName --noEmit --pretty false -p apps/web/tsconfig.json
    if ($LASTEXITCODE -ne 0) { throw 'Web TypeScript check failed.' }
    Write-Output 'Web TypeScript check passed.'
    if ($TypecheckOnly) { return }
    Set-Location -LiteralPath 'apps\web'
    $cases = @(
        'src/desktopFrontend.test.ts'
        'src/environments/primary/bootstrap.test.ts'
        'src/components/preview/usePreviewBridge.test.ts'
        'src/components/chat/ComposerPermissionsSection.browser.test.tsx'
        'src/components/chat/ChildThreadApprovals.browser.test.tsx'
        'src/components/chat/ArcoComposerContext.browser.test.tsx'
        'src/components/ComposerPromptEditorTiptap.input.browser.test.tsx'
        'src/components/composerInlineTokenPaste.test.ts'
        'src/components/chat/ComposerAttachmentStrip.browser.test.tsx'
        'src/components/chat/ComposerPrimaryActions.browser.test.tsx'
        'src/components/chat/QueuedRunsControl.browser.test.tsx'
        'src/components/chat/useComposerAttachmentIntake.browser.test.tsx'
        'src/components/chat/useComposerContextImport.browser.test.tsx'
        'src/components/Sidebar.logic.test.ts'
        'src/components/Sidebar.search.browser.test.tsx'
        'src/components/Sidebar.shortcuts.browser.test.tsx'
        'src/components/Sidebar.shiftGuard.browser.test.ts'
        'src/components/Sidebar.drag.test.ts'
        'src/components/CommandPalette.logic.test.ts'
        'src/components/CommandPalette.composition.browser.test.tsx'
        'src/components/CommandPaletteContent.browser.test.tsx'
        'src/components/chat/ChatHeader.browser.test.tsx'
        'src/components/chat/ThreadDetailsCard.browser.test.tsx'
        'src/components/chat/ThreadDetailsPanel.browser.test.tsx'
        'src/components/AppSidebarLayout.browser.test.tsx'
        'src/components/BranchToolbar.logic.test.ts'
        'src/components/chat/canvasStore.test.ts'
        'src/state/vcs.test.ts'
        'src/components/diffs/diffFileTree.logic.test.ts'
        'src/components/ChatView.logic.test.ts'
        'src/components/chat/MessagesTimeline.browser.test.tsx'
        'src/components/chat/MessagesTimeline.logic.test.ts'
        'src/components/chat/MessagesTimeline.active-tools.test.ts'
        'src/components/chat/useTimelinePositionRestore.test.ts'
        'src/components/chat/timelineScrollAnchoring.test.tsx'
        'src/components/chat/timelineScrollTarget.test.ts'
        'src/components/chat/timelineViewport.browser.test.tsx'
        'src/components/chat/timelineViewport.test.ts'
        'src/components/chat/timelineMinimapItems.test.ts'
        'src/components/DiffPanel.browser.test.tsx'
        'src/components/chat/OpenInPicker.browser.test.tsx'
        'src/components/Sidebar.pointer.browser.test.tsx'
        'src/components/Sidebar.logic.browser.test.tsx'
        'src/components/Sidebar.browser.test.tsx'
    )
    vp test run @cases
    if ($LASTEXITCODE -ne 0) { throw 'Targeted unit or browser tests failed.' }
} finally {
    Pop-Location
}
