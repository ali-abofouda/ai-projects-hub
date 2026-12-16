param(
    [switch]$Publish
)

$ErrorActionPreference = "Stop"
$RepoRoot = $PSScriptRoot
$WorkspaceRoot = "D:\Code\ai-ml"

function Sync-MarkdownFiles {
    param(
        [string]$SourceDir,
        [string]$TargetDir,
        [switch]$Recurse,
        [switch]$CleanTarget
    )

    if (-not (Test-Path $SourceDir)) {
        Write-Host "[SKIP] Source not found: $SourceDir"
        return
    }

    if ($CleanTarget -and (Test-Path $TargetDir)) {
        Remove-Item -Path $TargetDir -Recurse -Force
    }
    New-Item -ItemType Directory -Force -Path $TargetDir | Out-Null

    if ($Recurse) {
        Copy-Item -Path (Join-Path $SourceDir "*") -Destination $TargetDir -Recurse -Force
    } else {
        Copy-Item -Path (Join-Path $SourceDir "*.md") -Destination $TargetDir -Force
    }

    Write-Host "[SYNCED] $SourceDir -> $TargetDir"
}

function Sync-RootReadme {
    param(
        [string]$SourceFile,
        [string]$TargetFile,
        [string]$GithubBlobBase = ""
    )

    if (-not (Test-Path $SourceFile)) {
        Write-Host "[SKIP] File not found: $SourceFile"
        return
    }

    $parent = Split-Path -Parent $TargetFile
    New-Item -ItemType Directory -Force -Path $parent | Out-Null

    $raw = Get-Content -Path $SourceFile -Raw -Encoding UTF8
    $text = $raw -replace '\]\(\./docs/', '](./'
    if ($GithubBlobBase -ne "") {
        $text = $text -replace '\]\(\./AGENTS\.md\)', "]($GithubBlobBase/AGENTS.md)"
    } else {
        $text = $text -replace '\[([^\]]+)\]\(\./AGENTS\.md\)', '`$1`'
    }

    [System.IO.File]::WriteAllText($TargetFile, $text, [System.Text.UTF8Encoding]::new($false))
    Write-Host "[SYNCED] $SourceFile -> $TargetFile"
}

Write-Host "Starting projects & experiments sync into career/projects-hub..."

# ==========================================================
# 1. Core CV Projects (D:\Code\ai-ml\projects\*)
# ==========================================================
Sync-MarkdownFiles `
    -SourceDir (Join-Path $WorkspaceRoot "projects\hr-policy-rag-assistant\docs") `
    -TargetDir (Join-Path $RepoRoot "project-docs\hr-policy-rag") `
    -CleanTarget

Sync-MarkdownFiles `
    -SourceDir (Join-Path $WorkspaceRoot "projects\ai-fde-ecommerce-automation\docs") `
    -TargetDir (Join-Path $RepoRoot "project-docs\ai-fde-ecommerce") `
    -CleanTarget

Sync-MarkdownFiles `
    -SourceDir (Join-Path $WorkspaceRoot "projects\smart-fitness-coach\docs") `
    -TargetDir (Join-Path $RepoRoot "project-docs\smart-fitness-coach") `
    -CleanTarget
Sync-RootReadme `
    -SourceFile (Join-Path $WorkspaceRoot "projects\smart-fitness-coach\README.md") `
    -TargetFile (Join-Path $RepoRoot "project-docs\smart-fitness-coach\README.md")

# ==========================================================
# 2. Experiments & Focused Demos (D:\Code\ai-ml\experiments\*)
# ==========================================================
Sync-MarkdownFiles `
    -SourceDir (Join-Path $WorkspaceRoot "experiments\sql-data-explorer-agent\docs") `
    -TargetDir (Join-Path $RepoRoot "experiments\sql-data-explorer-agent") `
    -CleanTarget
Sync-RootReadme `
    -SourceFile (Join-Path $WorkspaceRoot "experiments\sql-data-explorer-agent\README.md") `
    -TargetFile (Join-Path $RepoRoot "experiments\sql-data-explorer-agent\README.md")

Sync-MarkdownFiles `
    -SourceDir (Join-Path $WorkspaceRoot "experiments\task-notes-agent\docs") `
    -TargetDir (Join-Path $RepoRoot "experiments\task-notes-agent") `
    -CleanTarget
Sync-RootReadme `
    -SourceFile (Join-Path $WorkspaceRoot "experiments\task-notes-agent\README.md") `
    -TargetFile (Join-Path $RepoRoot "experiments\task-notes-agent\README.md")

Sync-MarkdownFiles `
    -SourceDir (Join-Path $WorkspaceRoot "experiments\repomind-agent\docs") `
    -TargetDir (Join-Path $RepoRoot "experiments\repomind-agent") `
    -CleanTarget
Sync-RootReadme `
    -SourceFile (Join-Path $WorkspaceRoot "experiments\repomind-agent\README.md") `
    -TargetFile (Join-Path $RepoRoot "experiments\repomind-agent\README.md")

Sync-RootReadme `
    -SourceFile (Join-Path $WorkspaceRoot "experiments\adaptive-tech-assistant\README.md") `
    -TargetFile (Join-Path $RepoRoot "experiments\adaptive-tech-assistant\README.md")

Sync-RootReadme `
    -SourceFile (Join-Path $WorkspaceRoot "experiments\multimodal-vision-rag\README.md") `
    -TargetFile (Join-Path $RepoRoot "experiments\multimodal-vision-rag\README.md")

if ($Publish) {
    Push-Location $RepoRoot
    try {
        Write-Host "Building VitePress Projects Hub..."
        npm run docs:build
        if ($LASTEXITCODE -ne 0) { throw "VitePress build failed." }

        $status = git status --porcelain
        if ([string]::IsNullOrWhiteSpace($status)) {
            Write-Host "No changes detected. Nothing to commit."
        } else {
            git add .
            $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm"
            git commit -m "chore: sync project docs and deep dives ($timestamp)"
            git push origin main
            Write-Host "Published Projects Hub to GitHub!"
        }
    }
    finally {
        Pop-Location
    }
}
