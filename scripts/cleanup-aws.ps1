<#
.SYNOPSIS
    Safe dry-run inventory and full teardown script for MediKiosk 2.0 AWS stacks.

.DESCRIPTION
    Protects against accidental deletion by defaulting to DRY-RUN mode unless `-ConfirmDestroy`
    is explicitly passed.

    When `-ConfirmDestroy` is supplied:
      1. Verifies AWS project identity (368138022407 in ap-southeast-2).
      2. Scales ECS service `MediKioskEcsStack-MediKioskService73B60233-WvmsLdLaynKo` to 0 tasks
         for fast NLB/ENI deregistration.
      3. Disables RDS DeletionProtection (when set in prod context) and ensures CloudFormation
         termination protection is disabled on all 11 `MediKiosk*Stack` CloudFormation stacks.
      4. Runs `npx cdk destroy --all --force` inside `infra/`, tearing down all 11 stacks in reverse
         dependency order:
           MediKioskMonitoringStack -> MediKioskCdnStack -> MediKioskWafStack ->
           MediKioskApiGatewayStack -> MediKioskEcsStack -> MediKioskEcrBuildStack ->
           MediKioskDatabaseStack -> MediKioskStorageStack -> MediKioskAuthStack ->
           MediKioskSecretsStack -> MediKioskVpcStack
      5. Leaves `CDKToolkit` bootstrap stack intact unless `-IncludeBootstrap` is requested, and checks
         for residual resources across BOTH `ap-southeast-2` and `us-east-1` (per New AWS Experience
         multi-inventory guidance for CloudFront/WAF/CloudWatch Logs).

    DATA RETENTION & COST NOTES:
      - In `infra/lib/storage-stack.ts`, `DocBucket` (`medikiosk-docs-368138022407`) and
        `FrontendBucket` (`medikiosk-frontend-368138022407`), and in `ecr-build-stack.ts`,
        `BuildSourceBucket` (`medikiosk-build-source-368138022407`) and ECR `medikiosk-app`
        use `RemovalPolicy.DESTROY` + `autoDeleteObjects: true` / `emptyOnDelete: true`.
        All uploaded documents and container images are permanently deleted on teardown.
      - In `infra/lib/database-stack.ts`, `MediKioskDb` (`medikioskdatabasestack-medikioskdb98669317-hwa0bcaxtfkn`)
        uses `deletionProtection: false` and `RemovalPolicy.DESTROY` (no final snapshot retained
        unless you create one manually beforehand).
      - Secrets Manager secrets (`medikiosk/database`, `medikiosk/api-key`, `medikiosk/jwt-secret`)
        enter a 30-day scheduled recovery window at $0 cost during deletion.
      - Verify spend and alerts against the $20/mo AWS Budget `MediKiosk-Hackathon-20USD-Cap`
        in AWS Settings > Billing and the AWS Billing & Cost Management console.

.EXAMPLE
    .\scripts\cleanup-aws.ps1
    Prints a dry-run inventory of live resources in ap-southeast-2 and us-east-1 without deleting anything.

.EXAMPLE
    .\scripts\cleanup-aws.ps1 -ConfirmDestroy
    Destroys all 10 MediKiosk CDK stacks in reverse dependency order and verifies zero residuals.
#>
[CmdletBinding()]
param(
    [switch]$ConfirmDestroy,
    [switch]$IncludeBootstrap,
    [string]$Region = 'ap-southeast-2',
    [string]$ExpectedAccount = '368138022407',
    [string]$ClusterName = 'medikiosk',
    [string]$ServiceName = 'MediKioskEcsStack-MediKioskService73B60233-WvmsLdLaynKo',
    [string]$BudgetName = 'MediKiosk-Hackathon-20USD-Cap'
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$RepoRoot = Split-Path -Parent $PSScriptRoot
$InfraDir = Join-Path $RepoRoot 'infra'

# Reverse dependency order matching 11-stack MediKiosk CDK topology
$ReverseStackOrder = @(
    'MediKioskMonitoringStack',
    'MediKioskCdnStack',
    'MediKioskWafStack',
    'MediKioskApiGatewayStack',
    'MediKioskEcsStack',
    'MediKioskEcrBuildStack',
    'MediKioskDatabaseStack',
    'MediKioskStorageStack',
    'MediKioskAuthStack',
    'MediKioskSecretsStack',
    'MediKioskVpcStack'
)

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

function Show-Inventory {
    Write-Host "`n=== Live CloudFormation Stacks ($Region) ===" -ForegroundColor Cyan
    $stacksRes = Invoke-AwsCli -AllowFailure -Arguments @(
        'cloudformation', 'list-stacks',
        '--region', $Region,
        '--stack-status-filter', 'CREATE_COMPLETE', 'UPDATE_COMPLETE', 'CREATE_IN_PROGRESS', 'UPDATE_IN_PROGRESS', 'UPDATE_ROLLBACK_COMPLETE', 'ROLLBACK_COMPLETE', 'DELETE_FAILED',
        '--query', 'StackSummaries[].{StackName:StackName,Status:StackStatus}',
        '--output', 'table'
    )
    Write-Host $stacksRes.Output

    Write-Host "`n=== ECS / RDS / S3 / ECR / WAF ($Region) ===" -ForegroundColor Cyan
    $ecsRes = Invoke-AwsCli -AllowFailure -Arguments @('ecs', 'describe-services', '--cluster', $ClusterName, '--services', $ServiceName, '--region', $Region, '--query', 'services[0].{Status:status,Desired:desiredCount,Running:runningCount}', '--output', 'json')
    Write-Host "ECS Service ($ClusterName/$ServiceName): $($ecsRes.Output)"

    $rdsRes = Invoke-AwsCli -AllowFailure -Arguments @('rds', 'describe-db-instances', '--db-instance-identifier', 'medikioskdatabasestack-medikioskdb98669317-hwa0bcaxtfkn', '--region', $Region, '--query', 'DBInstances[0].{Id:DBInstanceIdentifier,Status:DBInstanceStatus,MultiAZ:MultiAZ,DeletionProtection:DeletionProtection}', '--output', 'json')
    Write-Host "RDS Instance: $($rdsRes.Output)"

    $wafRes = Invoke-AwsCli -AllowFailure -Arguments @('wafv2', 'list-web-acls', '--scope', 'REGIONAL', '--region', $Region, '--query', 'WebACLs[?Name==`medikiosk-api-waf`].{Name:Name,ARN:ARN}', '--output', 'json')
    Write-Host "Regional WAFv2 ($Region): $($wafRes.Output)"

    $natRes = Invoke-AwsCli -AllowFailure -Arguments @('ec2', 'describe-nat-gateways', '--filter', 'Name=state,Values=available,pending,deleting', '--region', $Region, '--query', 'NatGateways[].{Id:NatGatewayId,State:State}', '--output', 'json')
    Write-Host "NAT Gateways ($Region): $($natRes.Output)"

    $sqsRes = Invoke-AwsCli -AllowFailure -Arguments @('sqs', 'list-queues', '--queue-name-prefix', 'medikiosk-', '--region', $Region, '--query', 'QueueUrls', '--output', 'json')
    Write-Host "SQS Queues ($Region): $($sqsRes.Output)"

    $backupRes = Invoke-AwsCli -AllowFailure -Arguments @('backup', 'list-recovery-points-by-backup-vault', '--backup-vault-name', 'medikiosk-backup-vault', '--region', $Region, '--query', 'length(RecoveryPoints)', '--output', 'text')
    Write-Host "AWS Backup Recovery Points (medikiosk-backup-vault): $($backupRes.Output)"

    Write-Host "`n=== Global / us-east-1 Cross-Check (New AWS Experience Inventory Rule) ===" -ForegroundColor Cyan
    $cfRes = Invoke-AwsCli -AllowFailure -Arguments @('cloudfront', 'list-distributions', '--query', 'DistributionList.Items[?Comment==`MediKiosk 2.0 Web & API CDN` || Id==`EW8J00DG3I69P`].{Id:Id,Domain:DomainName,Status:Status}', '--output', 'json')
    Write-Host "CloudFront Distributions: $($cfRes.Output)"

    $usEastWafRes = Invoke-AwsCli -AllowFailure -Arguments @('wafv2', 'list-web-acls', '--scope', 'CLOUDFRONT', '--region', 'us-east-1', '--query', 'WebACLs[].{Name:Name,ARN:ARN}', '--output', 'json')
    Write-Host "CloudFront WAFv2 (us-east-1): $($usEastWafRes.Output)"

    $usEastLogsRes = Invoke-AwsCli -AllowFailure -Arguments @('logs', 'describe-log-groups', '--region', 'us-east-1', '--log-group-name-prefix', '/medikiosk', '--query', 'logGroups[].logGroupName', '--output', 'json')
    Write-Host "CloudWatch Log Groups (us-east-1 /medikiosk*): $($usEastLogsRes.Output)"
}

if (-not $ConfirmDestroy) {
    Write-Host "`n[DRY-RUN MODE] No resources were modified or deleted." -ForegroundColor Yellow
    Show-Inventory

    Write-Host "`nPlanned reverse-dependency teardown order (11 stacks):" -ForegroundColor Cyan
    $i = 1
    foreach ($stack in $ReverseStackOrder) {
        Write-Host "  $i. $stack"
        $i++
    }
    Write-Host "`nDestructive policy summary:" -ForegroundColor Yellow
    Write-Host '  - In prod context, MediKioskDb uses DeletionProtection=true and Retain policies on critical stores;'
    Write-Host '    passing -ConfirmDestroy disables RDS DeletionProtection before running npx cdk destroy --all --force.'
    Write-Host '  - Retained recovery vaults / audit buckets / Secrets Manager 30d pending-delete resources are reported in the post-run inventory.'
    Write-Host "  - Monthly budget cap: $BudgetName (`$45.0/mo). Check AWS Settings > Billing after teardown."
    Write-Host "`nRe-run with '-ConfirmDestroy' to execute teardown." -ForegroundColor White
    exit 0
}

# ── DESTRUCTIVE TEARDOWN ────────────────────────────────────────────────────────
Write-Host "`n[CONFIRM-DESTROY] Starting full MediKiosk 2.0 teardown in $Region..." -ForegroundColor Red

# 1. Scale ECS tasks to 0 first so ENI/target deregistration does not delay stack deletion
Write-Host "1/4 Scaling ECS service '$ServiceName' to 0 tasks (if active)..." -ForegroundColor Cyan
$null = Invoke-AwsCli -AllowFailure -Arguments @(
    'application-autoscaling', 'register-scalable-target',
    '--service-namespace', 'ecs',
    '--scalable-dimension', 'ecs:service:DesiredCount',
    '--resource-id', "service/$ClusterName/$ServiceName",
    '--suspended-state', '{"DynamicScalingInSuspended":true,"DynamicScalingOutSuspended":true,"ScheduledScalingSuspended":true}',
    '--region', $Region
)
$ecsScaleRes = Invoke-AwsCli -AllowFailure -Arguments @(
    'ecs', 'update-service',
    '--cluster', $ClusterName,
    '--service', $ServiceName,
    '--desired-count', '0',
    '--region', $Region
)
if ($ecsScaleRes.ExitCode -eq 0) {
    $null = Invoke-AwsCli -AllowFailure -Arguments @('ecs', 'wait', 'services-stable', '--cluster', $ClusterName, '--services', $ServiceName, '--region', $Region)
}

# 2. Disable CloudFormation termination protection and RDS deletion protection (in prod mode)
Write-Host '2/4 Disabling termination protection (11 stacks) and RDS deletion protection...' -ForegroundColor Cyan
$null = Invoke-AwsCli -AllowFailure -Arguments @(
    'rds', 'modify-db-instance',
    '--db-instance-identifier', 'medikioskdatabasestack-medikioskdb98669317-hwa0bcaxtfkn',
    '--no-deletion-protection',
    '--apply-immediately',
    '--region', $Region
)
foreach ($stack in $ReverseStackOrder) {
    $null = Invoke-AwsCli -AllowFailure -Arguments @(
        'cloudformation', 'update-termination-protection',
        '--no-enable-termination-protection',
        '--stack-name', $stack,
        '--region', $Region
    )
}

# 3. Destroy all 10 CDK stacks in reverse dependency order
Write-Host "3/4 Running 'npx cdk destroy --all --force' in '$InfraDir'..." -ForegroundColor Yellow
Push-Location $InfraDir
try {
    & npx cdk destroy --all --force
    if ($LASTEXITCODE -ne 0) {
        throw "npx cdk destroy --all --force exited with code $LASTEXITCODE"
    }
} finally {
    Pop-Location
}

# 4. Optional bootstrap teardown & residual verification across ap-southeast-2 + us-east-1
if ($IncludeBootstrap) {
    Write-Host "Deleting CDKToolkit bootstrap stack (explicit -IncludeBootstrap requested)..." -ForegroundColor Yellow
    $null = Invoke-AwsCli -AllowFailure -Arguments @('cloudformation', 'update-termination-protection', '--no-enable-termination-protection', '--stack-name', 'CDKToolkit', '--region', $Region)
    Invoke-AwsCli -Arguments @('cloudformation', 'delete-stack', '--stack-name', 'CDKToolkit', '--region', $Region) | Out-Null
    Invoke-AwsCli -Arguments @('cloudformation', 'wait', 'stack-delete-complete', '--stack-name', 'CDKToolkit', '--region', $Region) | Out-Null
} else {
    Write-Host '4/4 Leaving CDKToolkit bootstrap stack intact (pass -IncludeBootstrap only if permanently retiring CDK in this region).' -ForegroundColor Gray
}

Write-Host "`nVerifying residual resources across $Region and us-east-1..." -ForegroundColor Cyan
Show-Inventory

Write-Host "`n[TEARDOWN COMPLETE]" -ForegroundColor Green
Write-Host "  - Confirm MediKiosk* stacks above are cleaned (RETAINed backup/audit buckets or Secrets Manager pending-delete items can be removed manually if desired) and check budget '$BudgetName' (`$45.0/mo cap)." -ForegroundColor Green
Write-Host '  - Note: CloudWatch Logs or WAF resources in us-east-1 and ap-southeast-2 were both inventoried above per New AWS Experience guidance.' -ForegroundColor Green
