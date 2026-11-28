<#
.SYNOPSIS
    Pause or resume MediKiosk 2.0 AWS compute resources to control costs between demos.

.DESCRIPTION
    Operates against the live MediKiosk 2.0 deployment in ap-southeast-2 (account 368138022407):
      - Default (Pause): Scales ECS Fargate service `MediKioskEcsStack-MediKioskService73B60233-WvmsLdLaynKo`
        in cluster `medikiosk` to desired-count 0 (suspending ECS dynamic auto-scaling if registered
        so Application Auto Scaling does not override desired-count 0), and optionally stops the
        RDS PostgreSQL instance `medikioskdatabasestack-medikioskdb98669317-hwa0bcaxtfkn` when
        `-StopRds` is passed.
      - Resume (`-Resume`): Starts RDS if stopped, re-enables ECS auto-scaling, restores ECS
        desired-count (default 1, or pass `-DesiredCount 2` for full Multi-AZ HA), waits for
        service stability, and polls the CloudFront `/api/health` endpoint until HTTP 200.

    IMPORTANT COST & OPERATIONAL NOTES:
      1. If you pass `-StopRds`, AWS automatically restarts a stopped RDS DB instance after 7 days.
      2. Pausing ECS/RDS eliminates Fargate (and temporary RDS) compute charges, but NAT Gateway
         ($0.059/hr), Internal NLB (~$0.028/hr), WAFv2, Secrets Manager, and KMS CMK base charges
         continue until you tear down all stacks with `scripts/cleanup-aws.ps1 -ConfirmDestroy`.

.EXAMPLE
    .\scripts\pause-aws.ps1
    Scales the ECS Fargate service to 0 tasks while leaving RDS running.

.EXAMPLE
    .\scripts\pause-aws.ps1 -StopRds
    Scales ECS to 0 tasks and stops the RDS PostgreSQL instance (auto-restarts after 7 days).

.EXAMPLE
    .\scripts\pause-aws.ps1 -Resume
    Starts RDS if stopped, restores ECS desired-count 1, and verifies CloudFront /api/health.
#>
[CmdletBinding()]
param(
    [switch]$Resume,
    [switch]$StopRds,
    [ValidateRange(1, 4)]
    [int]$DesiredCount = 1,
    [string]$Region = 'ap-southeast-2',
    [string]$ExpectedAccount = '368138022407',
    [string]$ClusterName = 'medikiosk',
    [string]$ServiceName = 'MediKioskEcsStack-MediKioskService73B60233-WvmsLdLaynKo',
    [string]$DbInstanceId = 'medikioskdatabasestack-medikioskdb98669317-hwa0bcaxtfkn',
    [string]$HealthUrl = 'https://d1v58tddqe8107.cloudfront.net/api/health',
    [int]$HealthTimeoutSeconds = 300
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Invoke-AwsCli {
    param(
        [Parameter(Mandatory = $true)]
        [string[]]$Arguments,
        [switch]$AllowFailure
    )
    $output = & aws @Arguments 2>&1
    $exitCode = $LASTEXITCODE
    if (-not $AllowFailure -and $exitCode -ne 0) {
        $text = ($output | Out-String).Trim()
        throw "AWS CLI command failed (exit $exitCode): aws $($Arguments -join ' ')`n$text"
    }
    return [PSCustomObject]@{
        ExitCode = $exitCode
        Output   = ($output | Out-String).Trim()
    }
}

Write-Host 'Verifying AWS CLI session and project identity...' -ForegroundColor Cyan
$accountId = (Invoke-AwsCli -Arguments @('sts', 'get-caller-identity', '--query', 'Account', '--output', 'text')).Output
if ($accountId -ne $ExpectedAccount) {
    throw "Expected AWS project account '$ExpectedAccount' but authenticated as '$accountId'. Aborting."
}
Write-Host "Authenticated to AWS project $accountId in $Region." -ForegroundColor Green

$scalableResourceId = "service/$ClusterName/$ServiceName"

if (-not $Resume) {
    # ── PAUSE MODE ──────────────────────────────────────────────────────────────
    Write-Host "`n[PAUSE] Scaling ECS service '$ServiceName' in cluster '$ClusterName' to desired-count 0..." -ForegroundColor Yellow

    # Suspend ECS Application Auto Scaling (MinCapacity=2 in Phase 3) so scaling alarms do not revert desired-count 0
    $suspendResult = Invoke-AwsCli -AllowFailure -Arguments @(
        'application-autoscaling', 'register-scalable-target',
        '--service-namespace', 'ecs',
        '--scalable-dimension', 'ecs:service:DesiredCount',
        '--resource-id', $scalableResourceId,
        '--suspended-state', '{"DynamicScalingInSuspended":true,"DynamicScalingOutSuspended":true,"ScheduledScalingSuspended":true}',
        '--region', $Region
    )
    if ($suspendResult.ExitCode -eq 0) {
        Write-Host "Suspended Application Auto Scaling on $scalableResourceId." -ForegroundColor Gray
    } else {
        Write-Host "Note: Application Auto Scaling target not modified ($($suspendResult.Output))." -ForegroundColor DarkGray
    }

    Invoke-AwsCli -Arguments @(
        'ecs', 'update-service',
        '--cluster', $ClusterName,
        '--service', $ServiceName,
        '--desired-count', '0',
        '--region', $Region,
        '--output', 'json'
    ) | Out-Null

    Write-Host 'Waiting for ECS Fargate tasks to drain cleanly...' -ForegroundColor Cyan
    Invoke-AwsCli -Arguments @(
        'ecs', 'wait', 'services-stable',
        '--cluster', $ClusterName,
        '--services', $ServiceName,
        '--region', $Region
    ) | Out-Null
    Write-Host 'ECS service scaled down to 0 running tasks (Fargate compute paused).' -ForegroundColor Green

    if ($StopRds) {
        $dbStatus = (Invoke-AwsCli -Arguments @(
            'rds', 'describe-db-instances',
            '--db-instance-identifier', $DbInstanceId,
            '--query', 'DBInstances[0].DBInstanceStatus',
            '--output', 'text',
            '--region', $Region
        )).Output

        if ($dbStatus -eq 'available') {
            Write-Host "`n[PAUSE] Stopping RDS PostgreSQL instance '$DbInstanceId'..." -ForegroundColor Yellow
            Invoke-AwsCli -Arguments @(
                'rds', 'stop-db-instance',
                '--db-instance-identifier', $DbInstanceId,
                '--region', $Region,
                '--output', 'json'
            ) | Out-Null
            Write-Warning 'AWS automatically restarts a stopped RDS DB instance after 7 days.'
        } else {
            Write-Host "RDS instance '$DbInstanceId' is currently in state '$dbStatus'; skipping stop." -ForegroundColor Gray
        }
    } else {
        Write-Host "`nRDS PostgreSQL '$DbInstanceId' left running (pass -StopRds to stop it too)." -ForegroundColor Gray
    }

    Write-Host "`n[COST REMINDER]" -ForegroundColor Magenta
    Write-Host '  - Fargate compute charges are now $0/hr.' -ForegroundColor Magenta
    Write-Host '  - However, 2x NAT Gateways (~$0.118/hr), Internal NLB (~$0.028/hr), WAFv2, Secrets Manager,' -ForegroundColor Magenta
    Write-Host '    AWS Config, and KMS CMK charges continue until full teardown via:' -ForegroundColor Magenta
    Write-Host '    .\scripts\cleanup-aws.ps1 -ConfirmDestroy' -ForegroundColor White
    Write-Host '  - Monitor spend under budget MediKiosk-Hackathon-20USD-Cap ($45.0/mo cap) in AWS Settings > Billing.' -ForegroundColor Magenta
}
else {
    # ── RESUME MODE ─────────────────────────────────────────────────────────────
    Write-Host "`n[RESUME] Checking RDS PostgreSQL instance '$DbInstanceId'..." -ForegroundColor Cyan
    $dbStatus = (Invoke-AwsCli -Arguments @(
        'rds', 'describe-db-instances',
        '--db-instance-identifier', $DbInstanceId,
        '--query', 'DBInstances[0].DBInstanceStatus',
        '--output', 'text',
        '--region', $Region
    )).Output

    if ($dbStatus -eq 'stopping') {
        Write-Host 'RDS is currently stopping; waiting for stopped state before starting...' -ForegroundColor Yellow
        Invoke-AwsCli -Arguments @(
            'rds', 'wait', 'db-instance-stopped',
            '--db-instance-identifier', $DbInstanceId,
            '--region', $Region
        ) | Out-Null
        $dbStatus = 'stopped'
    }

    if ($dbStatus -eq 'stopped') {
        Write-Host "Starting RDS PostgreSQL instance '$DbInstanceId'..." -ForegroundColor Yellow
        Invoke-AwsCli -Arguments @(
            'rds', 'start-db-instance',
            '--db-instance-identifier', $DbInstanceId,
            '--region', $Region,
            '--output', 'json'
        ) | Out-Null
    }

    if ($dbStatus -ne 'available') {
        Write-Host 'Waiting for RDS PostgreSQL instance to become available...' -ForegroundColor Cyan
        Invoke-AwsCli -Arguments @(
            'rds', 'wait', 'db-instance-available',
            '--db-instance-identifier', $DbInstanceId,
            '--region', $Region
        ) | Out-Null
    }
    Write-Host "RDS instance '$DbInstanceId' is available." -ForegroundColor Green

    Write-Host "`n[RESUME] Restoring ECS service '$ServiceName' to desired-count $DesiredCount..." -ForegroundColor Cyan
    $unsuspendResult = Invoke-AwsCli -AllowFailure -Arguments @(
        'application-autoscaling', 'register-scalable-target',
        '--service-namespace', 'ecs',
        '--scalable-dimension', 'ecs:service:DesiredCount',
        '--resource-id', $scalableResourceId,
        '--suspended-state', '{"DynamicScalingInSuspended":false,"DynamicScalingOutSuspended":false,"ScheduledScalingSuspended":false}',
        '--region', $Region
    )
    if ($unsuspendResult.ExitCode -eq 0) {
        Write-Host "Re-enabled Application Auto Scaling on $scalableResourceId (note: Phase 3 MinCapacity is 2 when scaling triggers)." -ForegroundColor Gray
    }

    Invoke-AwsCli -Arguments @(
        'ecs', 'update-service',
        '--cluster', $ClusterName,
        '--service', $ServiceName,
        '--desired-count', "$DesiredCount",
        '--region', $Region,
        '--output', 'json'
    ) | Out-Null

    Write-Host 'Waiting for ECS Fargate service to stabilize...' -ForegroundColor Cyan
    Invoke-AwsCli -Arguments @(
        'ecs', 'wait', 'services-stable',
        '--cluster', $ClusterName,
        '--services', $ServiceName,
        '--region', $Region
    ) | Out-Null

    Write-Host "Polling live health endpoint: $HealthUrl" -ForegroundColor Cyan
    $deadline = (Get-Date).AddSeconds($HealthTimeoutSeconds)
    $healthy = $false
    while ((Get-Date) -lt $deadline) {
        try {
            $response = Invoke-WebRequest -Uri $HealthUrl -Method Get -TimeoutSec 15 -UseBasicParsing
            if ($response.StatusCode -eq 200) {
                $body = $response.Content | ConvertFrom-Json
                if ($body.status -eq 'ok' -and $body.database -eq 'ok') {
                    Write-Host "LIVE HEALTHY (HTTP 200): $($response.Content)" -ForegroundColor Green
                    $healthy = $true
                    break
                }
            }
        } catch {
            Write-Host "  Waiting for NLB target registration / API health... ($($_.Exception.Message))" -ForegroundColor DarkGray
        }
        Start-Sleep -Seconds 5
    }

    if (-not $healthy) {
        throw "Timed out after $HealthTimeoutSeconds seconds waiting for $HealthUrl to report database=ok."
    }
}
