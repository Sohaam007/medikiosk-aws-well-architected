# Step 5c Spot-Check Verification — run `20261128T103500Z-p3wa`

Sampled **10** best practices across shards `S01`–`S29` against their live `aws___read_documentation` JSON pages (`wa-live-corpus/pages/<BP_ID>.json`):

| # | Shard | BP ID | Live URL Verified | Page Length Match | Outcome Quote Exact Match | Tail Quote Exact Match | Status / Evidence Check | Result |
|---|-------|-------|-------------------|-------------------|---------------------------|------------------------|-----------------------|--------|
| 1 | `S01` | `SEC02-BP01` | `https://docs.aws.amazon.com/wellarchitected/latest/framework/sec02-bp01.html` | `8083` == `8083` | Yes | `"Amazon Cognito Amazon Verified Access IAM Identity Center"` | Exact match | **PASS** |
| 2 | `S06` | `SEC04-BP01` | `https://docs.aws.amazon.com/wellarchitected/latest/framework/sec04-bp01.html` | `8573` == `8573` | Yes | `"How Amazon CloudWatch Logs data protection..."` | Exact match | **PASS** |
| 3 | `S09` | `SEC06-BP01` | `https://docs.aws.amazon.com/wellarchitected/latest/framework/sec06-bp01.html` | `8018` == `8018` | Yes | `"Amazon Inspector EC2 Image Builder AWS Systems Manager Amazon ECR"` | Exact match | **PASS** |
| 4 | `S12` | `SEC11-BP01` | `https://docs.aws.amazon.com/wellarchitected/latest/framework/sec11-bp01.html` | `7217` == `7217` | Yes | `"AWS CloudFormation AWS Cloud Development Kit (AWS CDK) (AWS CDK) Service Catalog"` | Exact match | **PASS** |
| 5 | `S15` | `REL06-BP01` | `https://docs.aws.amazon.com/wellarchitected/latest/framework/rel06-bp01.html` | `6580` == `6580` | Yes | `"One Observability Workshop"` | Exact match | **PASS** |
| 6 | `S18` | `REL11-BP05` | `https://docs.aws.amazon.com/wellarchitected/latest/framework/rel11-bp05.html` | `6228` == `6228` | Yes | `"Guidance for Cross Region Failover & Graceful Failback on AWS"` | Exact match | **PASS** |
| 7 | `S21` | `REL05-BP05` | `https://docs.aws.amazon.com/wellarchitected/latest/framework/rel05-bp05.html` | `6190` == `6190` | Yes | `"AWS SDKs AWS Lambda Amazon SQS AWS Step Functions AWS Command Line Interface"` | Exact match | **PASS** |
| 8 | `S24` | `REL02-BP01` | `https://docs.aws.amazon.com/wellarchitected/latest/framework/rel02-bp01.html` | `8547` == `8547` | Yes | `"Amazon Application Recovery Controller in Practice AWS Global Accelerator Workshop"` | Exact match | **PASS** |
| 9 | `S27` | `REL08-BP01` | `https://docs.aws.amazon.com/wellarchitected/latest/framework/rel08-bp01.html` | `6937` == `6937` | Yes | `"AWS Systems Manager change management tools What is CloudFormation? AWS Config"` | Exact match | **PASS** |
| 10 | `S29` | `REL13-BP01` | `https://docs.aws.amazon.com/wellarchitected/latest/framework/rel13-bp01.html` | `6340` == `6340` | Yes | `"AWS re:Invent 2024 - Backup and disaster recovery strategies..."` | Exact match | **PASS** |

- **Summary**: `10 sampled, 10 passed, 0 shards redone`.
