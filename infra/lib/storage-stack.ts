import * as cdk from 'aws-cdk-lib';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { NagSuppressions } from 'cdk-nag';
import { Construct } from 'constructs';
import { AWS_ACCOUNT, StorageStackOutputs, StorageStackProps } from './types';

function readEnvironment(scope: Construct): string {
  const raw: unknown = scope.node.tryGetContext('environment');
  return typeof raw === 'string' && raw.trim().length > 0
    ? raw.trim().toLowerCase()
    : 'dev';
}

/**
 * S3 storage stack for MediKiosk 2.0 clinical documents, frontend SPA assets,
 * centralized S3/CloudFront access logs, and immutable CloudTrail/Config audit logs.
 */
export class StorageStack extends cdk.Stack implements StorageStackOutputs {
  public readonly documentBucket?: s3.IBucket;
  public readonly frontendBucket: s3.IBucket;
  public readonly accessLogsBucket: s3.IBucket;
  public readonly auditBucket?: s3.IBucket;

  constructor(scope: Construct, id: string, props?: StorageStackProps) {
    super(scope, id, props);

    const isProd = readEnvironment(this) === 'prod';
    const isStaticOnly = props?.staticOnly === true;

    const accessLogsBucket = new s3.Bucket(this, 'AccessLogsBucket', {
      bucketName: `medikiosk-access-logs-${AWS_ACCOUNT}`,
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_PREFERRED,
      lifecycleRules: [
        {
          id: 'ExpireAccessLogsAfter90Days',
          expiration: cdk.Duration.days(90),
        },
      ],
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });
    this.accessLogsBucket = accessLogsBucket;

    NagSuppressions.addResourceSuppressions(accessLogsBucket, [
      {
        id: 'AwsSolutions-S1',
        reason:
          'Dedicated centralized S3 and CloudFront server access log sink bucket; enabling access logging on the log destination itself would create recursive log amplification.',
      },
    ]);

    let docBucket: s3.Bucket | undefined;
    if (!isStaticOnly) {
      docBucket = new s3.Bucket(this, 'DocBucket', {
        bucketName: `medikiosk-docs-${AWS_ACCOUNT}`,
        encryption: props?.dataKey
          ? s3.BucketEncryption.KMS
          : s3.BucketEncryption.S3_MANAGED,
        encryptionKey: props?.dataKey,
        bucketKeyEnabled: props?.dataKey ? true : undefined,
        blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
        enforceSSL: true,
        versioned: true,
        serverAccessLogsBucket: accessLogsBucket,
        serverAccessLogsPrefix: 'doc-bucket-logs/',
        lifecycleRules: [
          {
            id: 'ExpireOldDocVersions',
            noncurrentVersionExpiration: cdk.Duration.days(30),
          },
        ],
        removalPolicy: isProd ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY,
        autoDeleteObjects: !isProd,
      });
      this.documentBucket = docBucket;
    }

    const frontendBucket = new s3.Bucket(this, 'FrontendBucket', {
      bucketName: `medikiosk-frontend-${AWS_ACCOUNT}`,
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      versioned: false,
      serverAccessLogsBucket: accessLogsBucket,
      serverAccessLogsPrefix: 'frontend-bucket-logs/',
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // Option A: Scoped CloudFront OAC read policy placed here to avoid StorageStack <-> CdnStack cycle
    frontendBucket.addToResourcePolicy(
      new iam.PolicyStatement({
        sid: 'AllowCloudFrontServicePrincipalReadOnly',
        effect: iam.Effect.ALLOW,
        principals: [new iam.ServicePrincipal('cloudfront.amazonaws.com')],
        actions: ['s3:GetObject'],
        resources: [frontendBucket.arnForObjects('*')],
        conditions: {
          StringEquals: {
            'AWS:SourceAccount': AWS_ACCOUNT,
          },
          ArnLike: {
            'AWS:SourceArn': `arn:aws:cloudfront::${AWS_ACCOUNT}:distribution/*`,
          },
        },
      }),
    );
    this.frontendBucket = frontendBucket;

    let auditBucket: s3.Bucket | undefined;
    if (!isStaticOnly) {
      auditBucket = new s3.Bucket(this, 'AuditBucket', {
        bucketName: `medikiosk-audit-trail-${AWS_ACCOUNT}`,
        encryption: s3.BucketEncryption.S3_MANAGED,
        blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
        enforceSSL: true,
        objectLockEnabled: true,
        serverAccessLogsBucket: accessLogsBucket,
        serverAccessLogsPrefix: 'audit-bucket-logs/',
        lifecycleRules: [
          {
            id: 'ExpireAuditLogsAfterOneYear',
            expiration: cdk.Duration.days(365),
          },
        ],
        removalPolicy: isProd ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY,
        autoDeleteObjects: !isProd,
      });

      // CloudTrail and AWS Config bucket policies reside here in StorageStack to avoid MonitoringStack <-> StorageStack cycles
      auditBucket.addToResourcePolicy(
        new iam.PolicyStatement({
          sid: 'AWSCloudTrailAclCheck',
          effect: iam.Effect.ALLOW,
          principals: [new iam.ServicePrincipal('cloudtrail.amazonaws.com')],
          actions: ['s3:GetBucketAcl'],
          resources: [auditBucket.bucketArn],
          conditions: {
            StringEquals: {
              'AWS:SourceAccount': AWS_ACCOUNT,
            },
          },
        }),
      );
      auditBucket.addToResourcePolicy(
        new iam.PolicyStatement({
          sid: 'AWSCloudTrailWrite',
          effect: iam.Effect.ALLOW,
          principals: [new iam.ServicePrincipal('cloudtrail.amazonaws.com')],
          actions: ['s3:PutObject'],
          resources: [auditBucket.arnForObjects(`AWSLogs/${AWS_ACCOUNT}/*`)],
          conditions: {
            StringEquals: {
              's3:x-amz-acl': 'bucket-owner-full-control',
              'AWS:SourceAccount': AWS_ACCOUNT,
            },
          },
        }),
      );
      auditBucket.addToResourcePolicy(
        new iam.PolicyStatement({
          sid: 'AWSConfigBucketPermissionsCheck',
          effect: iam.Effect.ALLOW,
          principals: [new iam.ServicePrincipal('config.amazonaws.com')],
          actions: ['s3:GetBucketAcl', 's3:ListBucket'],
          resources: [auditBucket.bucketArn],
          conditions: {
            StringEquals: {
              'AWS:SourceAccount': AWS_ACCOUNT,
            },
          },
        }),
      );
      auditBucket.addToResourcePolicy(
        new iam.PolicyStatement({
          sid: 'AWSConfigBucketDelivery',
          effect: iam.Effect.ALLOW,
          principals: [new iam.ServicePrincipal('config.amazonaws.com')],
          actions: ['s3:PutObject'],
          resources: [auditBucket.arnForObjects(`AWSLogs/${AWS_ACCOUNT}/Config/*`)],
          conditions: {
            StringEquals: {
              's3:x-amz-acl': 'bucket-owner-full-control',
              'AWS:SourceAccount': AWS_ACCOUNT,
            },
          },
        }),
      );
      this.auditBucket = auditBucket;
    }

    if (docBucket) {
      new cdk.CfnOutput(this, 'DocumentBucketName', {
        value: docBucket.bucketName,
        description: 'S3 bucket for MediKiosk clinical uploads and documents',
      });
    }
    new cdk.CfnOutput(this, 'FrontendBucketName', {
      value: frontendBucket.bucketName,
      description: 'S3 bucket for MediKiosk React SPA static assets',
    });
    new cdk.CfnOutput(this, 'AccessLogsBucketName', {
      value: accessLogsBucket.bucketName,
      description: 'Central S3 bucket for server and CloudFront access logs',
    });
    if (auditBucket) {
      new cdk.CfnOutput(this, 'AuditBucketName', {
        value: auditBucket.bucketName,
        description: 'Object-locked S3 bucket for CloudTrail and AWS Config audit logs',
      });
    }
  }
}
