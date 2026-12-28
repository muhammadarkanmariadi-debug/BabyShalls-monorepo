<#
.SYNOPSIS
    Auto-imports BabyShalls environment variables from an .env file into GitHub Actions Secrets & Variables.
.DESCRIPTION
    Classifies each KEY=VALUE pair into a GitHub Secret or GitHub Variable without ever printing secret values.
    Supports Windows PowerShell 5.1+ and PowerShell 7+.
.EXAMPLE
    .\scripts\import-github-env.ps1 -EnvFile .env.production.example -DryRun
.EXAMPLE
    .\scripts\import-github-env.ps1 -EnvFile apps\.env.production -SshKeyFile "$HOME\.ssh\babyshalls_deploy"
#>
[CmdletBinding()]
param(
    [string]$EnvFile = "apps\.env.production",
    [string]$Repo = "",
    [string]$Environment = "production",
    [string]$SshKeyFile = "",
    [switch]$DryRun
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$ExplicitSecretKeys = @(
    "DATABASE_URL",
    "REDIS_URL",
    "JWT_SECRET",
    "CRON_SECRET",
    "IPAYMU_VA",
    "IPAYMU_API_KEY",
    "MIDTRANS_SERVER_KEY",
    "MIDTRANS_CLIENT_KEY",
    "SMTP_USER",
    "SMTP_PASS",
    "WHATSAPP_API_TOKEN",
    "RAJAONGKIR_V2_API_KEYS",
    "RAJAONGKIR_API_KEY",
    "BINDERBYTE_API_KEY",
    "KIRIMINAJA_API_KEY",
    "TURNSTILE_SECRET_KEY",
    "GOOGLE_PLACES_API_KEY",
    "SEED_ADMIN_PASSWORD",
    "SSH_PRIVATE_KEY"
)

function Test-IsSecretKey {
    param([string]$KeyName)
    if ($ExplicitSecretKeys -contains $KeyName) { return $true }
    if ($KeyName.StartsWith("NEXT_PUBLIC_")) { return $false }
    if ($KeyName -match "(SECRET|PASSWORD|PASS|TOKEN|PRIVATE_KEY|SERVER_KEY|API_KEY)") { return $true }
    return $false
}

function Resolve-GitHubRepo {
    param([string]$ExplicitRepo)
    if (-not [string]::IsNullOrWhiteSpace($ExplicitRepo)) {
        return $ExplicitRepo.Trim()
    }
    $remoteUrl = (& git remote get-url origin 2>$null)
    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($remoteUrl)) {
        throw "Could not detect GitHub repository from 'git remote get-url origin'. Pass -Repo 'owner/repo' explicitly."
    }
    $trimmed = $remoteUrl.Trim()
    if ($trimmed -match "github\.com[:/](.+?)(?:\.git)?$") {
        return $Matches[1]
    }
    throw "Unsupported origin remote URL format: $trimmed. Pass -Repo 'owner/repo' explicitly."
}

function Invoke-GhWithStdin {
    param(
        [string[]]$Arguments,
        [string]$StdinContent
    )
    $ghCmd = Get-Command gh -ErrorAction Stop
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $ghCmd.Source
    $psi.Arguments = ($Arguments | ForEach-Object {
        if ($_ -match '[\s"]') { '"' + ($_ -replace '"', '\"') + '"' } else { $_ }
    }) -join " "
    $psi.UseShellExecute = $false
    $psi.RedirectStandardInput = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.StandardOutputEncoding = [System.Text.Encoding]::UTF8
    $psi.StandardErrorEncoding = [System.Text.Encoding]::UTF8

    $proc = New-Object System.Diagnostics.Process
    $proc.StartInfo = $psi
    [void]$proc.Start()

    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    $writer = New-Object System.IO.StreamWriter($proc.StandardInput.BaseStream, $utf8NoBom)
    $writer.Write($StdinContent)
    $writer.Flush()
    $writer.Close()

    $stdout = $proc.StandardOutput.ReadToEnd()
    $stderr = $proc.StandardError.ReadToEnd()
    $proc.WaitForExit()

    if ($proc.ExitCode -ne 0) {
        throw "gh $($Arguments -join ' ') failed (exit $($proc.ExitCode)): $($stderr.Trim())"
    }
    return $stdout
}

# 1. Verify GitHub CLI & Auth
$ghInstalled = Get-Command gh -ErrorAction SilentlyContinue
if (-not $ghInstalled) {
    if ($DryRun) {
        Write-Warning "GitHub CLI ('gh') is not installed. Continuing because -DryRun is enabled."
    } else {
        throw "GitHub CLI ('gh') is required. Install from https://cli.github.com/ and run 'gh auth login'."
    }
} elseif (-not $DryRun) {
    $null = & gh auth status 2>&1
    if ($LASTEXITCODE -ne 0) {
        throw "You are not logged into GitHub CLI. Run 'gh auth login' first."
    }
}

$targetRepo = Resolve-GitHubRepo -ExplicitRepo $Repo

if (-not (Test-Path -LiteralPath $EnvFile)) {
    throw "Env file not found: $EnvFile"
}

Write-Host "============================================================"
Write-Host " BabyShalls GitHub Env Importer"
Write-Host " Repo        : $targetRepo"
Write-Host " Scope       : $(if ($Environment) { "Environment ($Environment)" } else { "Repository-wide" })"
Write-Host " EnvFile     : $EnvFile"
Write-Host " Mode        : $(if ($DryRun) { 'DRY RUN (no changes)' } else { 'LIVE IMPORT' })"
Write-Host "============================================================"

# 2. Ensure GitHub Environment exists when Environment is specified
if (-not $DryRun -and -not [string]::IsNullOrWhiteSpace($Environment)) {
    try {
        $null = & gh api -X PUT "repos/$targetRepo/environments/$Environment" 2>&1
        if ($LASTEXITCODE -ne 0) {
            Write-Warning "Could not auto-create environment '$Environment' via API. Ensure it exists under Repo Settings -> Environments."
        }
    } catch {
        Write-Warning "Environment check skipped: $($_.Exception.Message)"
    }
}

# 3. Parse .env file safely (never print values)
$secretsCount = 0
$varsCount = 0
$skippedCount = 0

$lines = Get-Content -LiteralPath $EnvFile -Encoding UTF8
foreach ($rawLine in $lines) {
    $line = $rawLine.Trim()
    if ([string]::IsNullOrWhiteSpace($line) -or $line.StartsWith("#")) {
        continue
    }

    if ($line -match "^export\s+(.+)$") {
        $line = $Matches[1].Trim()
    }

    $eqIdx = $line.IndexOf("=")
    if ($eqIdx -lt 1) {
        continue
    }

    $key = $line.Substring(0, $eqIdx).Trim()
    $val = $line.Substring($eqIdx + 1).Trim()

    if ($key -notmatch "^[A-Za-z_][A-Za-z0-9_]*$") {
        continue
    }

    # Strip matching surrounding single or double quotes
    if (($val.Length -ge 2) -and (
        ($val.StartsWith('"') -and $val.EndsWith('"')) -or
        ($val.StartsWith("'") -and $val.EndsWith("'"))
    )) {
        $val = $val.Substring(1, $val.Length - 2)
    }

    if ([string]::IsNullOrWhiteSpace($val)) {
        Write-Host ("[SKIP]   {0,-38} (empty value)" -f $key) -ForegroundColor DarkGray
        $skippedCount++
        continue
    }

    if ($key -eq "SSH_PRIVATE_KEY" -and -not [string]::IsNullOrWhiteSpace($SshKeyFile)) {
        Write-Host ("[SKIP]   {0,-38} (overridden by -SshKeyFile)" -f $key) -ForegroundColor DarkGray
        $skippedCount++
        continue
    }

    $isSecret = Test-IsSecretKey -KeyName $key
    $scopeArgs = @("--repo", $targetRepo)
    if (-not [string]::IsNullOrWhiteSpace($Environment)) {
        $scopeArgs += @("--env", $Environment)
    }

    if ($isSecret) {
        Write-Host ("[SECRET] {0}" -f $key) -ForegroundColor Yellow
        if (-not $DryRun) {
            $ghArgs = @("secret", "set", $key) + $scopeArgs
            $null = Invoke-GhWithStdin -Arguments $ghArgs -StdinContent $val
        }
        $secretsCount++
    } else {
        Write-Host ("[VAR]    {0}" -f $key) -ForegroundColor Cyan
        if (-not $DryRun) {
            $ghArgs = @("variable", "set", $key) + $scopeArgs
            $null = Invoke-GhWithStdin -Arguments $ghArgs -StdinContent $val
        }
        $varsCount++
    }
}

# 4. Optional SSH Private Key Upload
if (-not [string]::IsNullOrWhiteSpace($SshKeyFile)) {
    if (-not (Test-Path -LiteralPath $SshKeyFile)) {
        throw "SSH key file not found: $SshKeyFile"
    }
    $rawSshKey = [System.IO.File]::ReadAllText((Resolve-Path -LiteralPath $SshKeyFile).Path)
    $normalizedKey = ($rawSshKey -replace "`r`n", "`n").TrimEnd("`n") + "`n"

    Write-Host ("[SECRET] SSH_PRIVATE_KEY (from {0})" -f $SshKeyFile) -ForegroundColor Yellow
    if (-not $DryRun) {
        $scopeArgs = @("--repo", $targetRepo)
        if (-not [string]::IsNullOrWhiteSpace($Environment)) {
            $scopeArgs += @("--env", $Environment)
        }
        $ghArgs = @("secret", "set", "SSH_PRIVATE_KEY") + $scopeArgs
        $null = Invoke-GhWithStdin -Arguments $ghArgs -StdinContent $normalizedKey
    }
    $secretsCount++
}

Write-Host "------------------------------------------------------------"
Write-Host ("Summary: {0} secret(s), {1} variable(s), {2} skipped." -f $secretsCount, $varsCount, $skippedCount)
if ($DryRun) {
    Write-Host "Dry run complete. Re-run without -DryRun to upload to GitHub."
} else {
    Write-Host "Import complete! Verify under GitHub -> Settings -> Environments / Secrets and variables."
}

