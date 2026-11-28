import * as cdk from 'aws-cdk-lib';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as kms from 'aws-cdk-lib/aws-kms';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import { NagSuppressions } from 'cdk-nag';
import { Construct } from 'constructs';
import {
  AWS_ACCOUNT,
  AWS_REGION,
  SecretsStackOutputs,
  SecretsStackProps,
} from './types';

function readEnvironment(scope: Construct): string {
  const raw: unknown = scope.node.tryGetContext('environment');
  return typeof raw === 'string' && raw.trim().length > 0
    ? raw.trim().toLowerCase()
    : 'dev';
}

/**
 * Secrets Manager and customer-managed KMS encryption stack for MediKiosk 2.0.
 *
 * Provisions the central CMK (`alias/medikiosk-data`) with automatic annual key
 * rotation, encrypts database/API/JWT secrets at rest, and imports the
 * externally provisioned Gemini API key secret without hardcoding credentials.
 */
export class SecretsStack extends cdk.Stack implements SecretsStackOutputs {
  public readonly dbSecret: secretsmanager.ISecret;
  public readonly apiKeySecret: secretsmanager.ISecret;
  public readonly jwtSecret: secretsmanager.ISecret;
  public readonly dataKey: kms.IKey;
  public readonly geminiSecret: secretsmanager.ISecret;

  constructor(scope: Construct, id: string, props?: SecretsStackProps) {
    super(scope, id, props);

    const isProd = readEnvironment(this) === 'prod';
    const retentionPolicy = isProd ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY;

    const dataKey = new kms.Key(this, 'MediKioskDataKey', {
      alias: 'alias/medikiosk-data',
      description:
        'Customer-managed KMS key for MediKiosk secrets, S3 documents, SQS queues, logs, and backups',
      enableKeyRotation: true,
      pendingWindow: cdk.Duration.days(7),
      removalPolicy: retentionPolicy,
    });

    // CloudWatch Logs encryption requires encryption-context authorization on the CMK
    dataKey.addToResourcePolicy(
      new iam.PolicyStatement({
        sid: 'AllowCloudWatchLogsUseOfKey',
        effect: iam.Effect.ALLOW,
        principals: [new iam.ServicePrincipal(`logs.${AWS_REGION}.amazonaws.com`)],
        actions: [
          'kms:Encrypt*',
          'kms:Decrypt*',
          'kms:ReEncrypt*',
          'kms:GenerateDataKey*',
          'kms:Describe*',
        ],
        resources: ['*'],
        conditions: {
          ArnLike: {
            'kms:EncryptionContext:aws:logs:arn': `arn:aws:logs:${AWS_REGION}:${AWS_ACCOUNT}:log-group:*`,
          },
        },
      }),
    );

    // CloudTrail service principal key permissions scoped to trails in this account
    dataKey.addToResourcePolicy(
      new iam.PolicyStatement({
        sid: 'AllowCloudTrailGenerateDataKey',
        effect: iam.Effect.ALLOW,
        principals: [new iam.ServicePrincipal('cloudtrail.amazonaws.com')],
        actions: ['kms:GenerateDataKey*', 'kms:Decrypt'],
        resources: ['*'],
        conditions: {
          StringEquals: {
            'aws:SourceAccount': AWS_ACCOUNT,
          },
          StringLike: {
            'kms:EncryptionContext:aws:cloudtrail:arn': `arn:aws:cloudtrail:*:${AWS_ACCOUNT}:trail/*`,
          },
        },
      }),
    );
    dataKey.addToResourcePolicy(
      new iam.PolicyStatement({
        sid: 'AllowCloudTrailDescribeKey',
        effect: iam.Effect.ALLOW,
        principals: [new iam.ServicePrincipal('cloudtrail.amazonaws.com')],
        actions: ['kms:DescribeKey'],
        resources: ['*'],
        conditions: {
          StringEquals: {
            'aws:SourceAccount': AWS_ACCOUNT,
          },
        },
      }),
    );

    // AWS Backup vault & backup jobs key permissions scoped to this account
    dataKey.addToResourcePolicy(
      new iam.PolicyStatement({
        sid: 'AllowAwsBackupUseOfKey',
        effect: iam.Effect.ALLOW,
        principals: [new iam.ServicePrincipal('backup.amazonaws.com')],
        actions: [
          'kms:Encrypt*',
          'kms:Decrypt*',
          'kms:ReEncrypt*',
          'kms:GenerateDataKey*',
          'kms:DescribeKey',
          'kms:CreateGrant',
        ],
        resources: ['*'],
        conditions: {
          StringEquals: {
            'aws:SourceAccount': AWS_ACCOUNT,
          },
        },
      }),
    );

    // SNS & CloudWatch alarms/events encryption support scoped to this account
    dataKey.addToResourcePolicy(
      new iam.PolicyStatement({
        sid: 'AllowMessagingAndMonitoringServicesUseOfKey',
        effect: iam.Effect.ALLOW,
        principals: [
          new iam.ServicePrincipal('sns.amazonaws.com'),
          new iam.ServicePrincipal('cloudwatch.amazonaws.com'),
          new iam.ServicePrincipal('events.amazonaws.com'),
        ],
        actions: ['kms:Decrypt', 'kms:GenerateDataKey*'],
        resources: ['*'],
        conditions: {
          StringEquals: {
            'aws:SourceAccount': AWS_ACCOUNT,
          },
        },
      }),
    );

    // Wrap as an imported IKey after configuring resource policies so cross-stack
    // Secrets Manager / ECS / CodeBuild grants attach IAM policies cleanly in
    // downstream stacks instead of mutating MediKioskDataKey's KeyPolicy backwards.
    const dataKeyRef = kms.Key.fromKeyArn(this, 'DataKeyRef', dataKey.keyArn);
    this.dataKey = dataKeyRef;

    const dbSecret = new secretsmanager.Secret(this, 'DbSecret', {
      secretName: 'medikiosk/database',
      description: 'RDS PostgreSQL master credentials for MediKiosk 2.0',
      encryptionKey: dataKeyRef,
      removalPolicy: retentionPolicy,
      generateSecretString: {
        secretStringTemplate: JSON.stringify({ username: 'medikiosk' }),
        generateStringKey: 'password',
        excludePunctuation: true, // Keep connection URL safe without percent-encoding
        passwordLength: 30,
      },
    });
    this.dbSecret = dbSecret;

    const apiKeySecret = new secretsmanager.Secret(this, 'ApiKeySecret', {
      secretName: 'medikiosk/api-key',
      description: 'Internal API key for MediKiosk 2.0 kiosk-to-backend auth',
      encryptionKey: dataKeyRef,
      removalPolicy: retentionPolicy,
      generateSecretString: {
        excludePunctuation: true,
        passwordLength: 48, // Satisfies production >= 32 char entropy check
      },
    });
    this.apiKeySecret = apiKeySecret;

    const jwtSecret = new secretsmanager.Secret(this, 'JwtSecret', {
      secretName: 'medikiosk/jwt-secret',
      description: 'JWT signing key for MediKiosk 2.0 auth tokens',
      encryptionKey: dataKeyRef,
      removalPolicy: retentionPolicy,
      generateSecretString: {
        excludePunctuation: true,
        passwordLength: 64,
      },
    });
    this.jwtSecret = jwtSecret;

    // Import pre-provisioned Gemini API key secret by name (never store key literals in code)
    this.geminiSecret = secretsmanager.Secret.fromSecretNameV2(
      this,
      'GeminiSecret',
      'medikiosk/gemini-api-key',
    );

    // RotationSchedule for dbSecret lives in MediKioskDatabaseStack to avoid SecretsStack <-> DatabaseStack cycle;
    // apiKeySecret and jwtSecret require coordinated client/session rollout on rotation.
    NagSuppressions.addResourceSuppressions(dbSecret, [
      {
        id: 'AwsSolutions-SMG4',
        reason:
          '30-day automatic single-user rotation schedule and SecretTargetAttachment are attached to MediKioskDb in MediKioskDatabaseStack (stack boundary prevents placing CfnRotationSchedule inside SecretsStack without creating a dependency cycle).',
      },
    ]);
    NagSuppressions.addResourceSuppressions(apiKeySecret, [
      {
        id: 'AwsSolutions-SMG4',
        reason:
          'Internal kiosk API key rotation is managed out-of-band during coordinated kiosk client deployments so active patient check-in sessions are not invalidated mid-flow.',
      },
    ]);
    NagSuppressions.addResourceSuppressions(jwtSecret, [
      {
        id: 'AwsSolutions-SMG4',
        reason:
          'JWT signing key is rotated manually via scheduled key rollovers alongside Cognito JWKS verification to avoid abrupt invalidation of active clinical tokens.',
      },
    ]);

    new cdk.CfnOutput(this, 'DataKeyArn', {
      value: dataKey.keyArn,
      description: 'ARN of MediKiosk customer-managed KMS key',
    });
    new cdk.CfnOutput(this, 'DbSecretArn', {
      value: dbSecret.secretArn,
      description: 'ARN of MediKiosk RDS database secret',
    });
    new cdk.CfnOutput(this, 'ApiKeySecretArn', {
      value: apiKeySecret.secretArn,
      description: 'ARN of MediKiosk API key secret',
    });
    new cdk.CfnOutput(this, 'JwtSecretArn', {
      value: jwtSecret.secretArn,
      description: 'ARN of MediKiosk JWT secret',
    });
  }
}
