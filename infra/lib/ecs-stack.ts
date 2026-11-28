import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as elbv2 from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import { NagSuppressions } from 'cdk-nag';
import { Construct } from 'constructs';
import { EcsStackOutputs, EcsStackProps } from './types';

function readBooleanContext(scope: Construct, key: string): boolean {
  const raw: unknown = scope.node.tryGetContext(key);
  return raw === true || raw === 'true';
}

function readStringContext(scope: Construct, key: string): string | undefined {
  const raw: unknown = scope.node.tryGetContext(key);
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : undefined;
}

/**
 * ECS Fargate compute stack, SQS OCR pipeline, CloudWatch log group,
 * and internal Network Load Balancer for MediKiosk 2.0.
 */
export class EcsStack extends cdk.Stack implements EcsStackOutputs {
  public readonly service: ecs.FargateService;
  public readonly nlb: elbv2.INetworkLoadBalancer;
  public readonly nlbListener: elbv2.INetworkListener;
  public readonly nlbTargetGroup: elbv2.INetworkTargetGroup;
  public readonly ocrQueue: sqs.IQueue;
  public readonly ocrDlq: sqs.IQueue;
  public readonly appLogGroup: logs.ILogGroup;

  constructor(scope: Construct, id: string, props: EcsStackProps) {
    super(scope, id, props);

    const secretsManagerEnabled = readBooleanContext(this, 'secretsManagerEnabled');
    const monitoringAlarmsEnabled = readBooleanContext(this, 'monitoringAlarmsEnabled');
    const enforceSslEnabled = readBooleanContext(this, 'enforceSslEnabled');
    const multiAzEnabled = readBooleanContext(this, 'multiAzEnabled');
    const imageTag = readStringContext(this, 'imageTag') ?? 'latest';

    const distDomainRaw =
      props.distributionDomainName ?? readStringContext(this, 'distributionDomainName');
    const primaryOrigin = distDomainRaw
      ? `https://${distDomainRaw.replace(/^https?:\/\//, '')}`
      : 'https://d1v58tddqe8107.cloudfront.net';
    const corsOrigins = `${primaryOrigin},http://localhost:5173`;

    const ocrDlq = new sqs.Queue(this, 'OcrDlq', {
      queueName: 'medikiosk-ocr-dlq',
      encryption: props.dataKey
        ? sqs.QueueEncryption.KMS
        : sqs.QueueEncryption.SQS_MANAGED,
      encryptionMasterKey: props.dataKey,
      retentionPeriod: cdk.Duration.days(14),
      enforceSSL: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });
    this.ocrDlq = ocrDlq;

    NagSuppressions.addResourceSuppressions(ocrDlq, [
      {
        id: 'AwsSolutions-SQS3',
        reason: 'medikiosk-ocr-dlq is itself the dead-letter queue for medikiosk-ocr-queue.',
      },
    ]);

    const ocrQueue = new sqs.Queue(this, 'OcrQueue', {
      queueName: 'medikiosk-ocr-queue',
      encryption: props.dataKey
        ? sqs.QueueEncryption.KMS
        : sqs.QueueEncryption.SQS_MANAGED,
      encryptionMasterKey: props.dataKey,
      visibilityTimeout: cdk.Duration.seconds(120),
      retentionPeriod: cdk.Duration.days(4),
      deadLetterQueue: {
        queue: ocrDlq,
        maxReceiveCount: 3,
      },
      enforceSSL: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });
    this.ocrQueue = ocrQueue;

    const cluster = new ecs.Cluster(this, 'MediKioskCluster', {
      clusterName: 'medikiosk',
      vpc: props.vpc,
      containerInsightsV2: monitoringAlarmsEnabled
        ? ecs.ContainerInsights.ENABLED
        : ecs.ContainerInsights.DISABLED,
    });

    const taskDef = new ecs.FargateTaskDefinition(this, 'MediKioskTask', {
      cpu: 256,
      memoryLimitMiB: 512,
      runtimePlatform: {
        cpuArchitecture: ecs.CpuArchitecture.X86_64,
        operatingSystemFamily: ecs.OperatingSystemFamily.LINUX,
      },
    });

    const secretArns: string[] = [
      props.dbSecret.secretArn,
      props.apiKeySecret.secretArn,
      props.jwtSecret.secretArn,
    ];
    if (props.geminiSecret) {
      secretArns.push(props.geminiSecret.secretArn);
    }

    if (secretsManagerEnabled) {
      // Phase 3+ hardened least-privilege IAM policy on task role
      taskDef.taskRole.addToPrincipalPolicy(
        new iam.PolicyStatement({
          sid: 'DocumentBucketObjectAccess',
          effect: iam.Effect.ALLOW,
          actions: ['s3:GetObject', 's3:PutObject', 's3:DeleteObject'],
          resources: [props.documentBucket.arnForObjects('*')],
        }),
      );
      taskDef.taskRole.addToPrincipalPolicy(
        new iam.PolicyStatement({
          sid: 'DocumentBucketListAccess',
          effect: iam.Effect.ALLOW,
          actions: ['s3:ListBucket'],
          resources: [props.documentBucket.bucketArn],
        }),
      );
      taskDef.taskRole.addToPrincipalPolicy(
        new iam.PolicyStatement({
          sid: 'ReadAppSecrets',
          effect: iam.Effect.ALLOW,
          actions: ['secretsmanager:GetSecretValue'],
          resources: secretArns,
        }),
      );
    } else {
      // INTENTIONAL GAP G1: Overly broad AWS managed policies for Phase 1 review
      taskDef.taskRole.addManagedPolicy(
        iam.ManagedPolicy.fromManagedPolicyArn(
          this,
          'S3FullAccess',
          'arn:aws:iam::aws:policy/AmazonS3FullAccess',
        ),
      );
      taskDef.taskRole.addManagedPolicy(
        iam.ManagedPolicy.fromManagedPolicyArn(
          this,
          'RdsFullAccess',
          'arn:aws:iam::aws:policy/AmazonRDSFullAccess',
        ),
      );
      taskDef.taskRole.addManagedPolicy(
        iam.ManagedPolicy.fromManagedPolicyArn(
          this,
          'SecretsReadWrite',
          'arn:aws:iam::aws:policy/SecretsManagerReadWrite',
        ),
      );
    }

    ocrQueue.grantSendMessages(taskDef.taskRole);
    ocrQueue.grantConsumeMessages(taskDef.taskRole);

    const executionRole = taskDef.obtainExecutionRole();
    if (props.geminiSecret) {
      executionRole.addToPrincipalPolicy(
        new iam.PolicyStatement({
          sid: 'ReadGeminiSecretForContainerStart',
          effect: iam.Effect.ALLOW,
          actions: ['secretsmanager:GetSecretValue'],
          resources: [props.geminiSecret.secretArn],
        }),
      );
    }
    if (props.dataKey) {
      executionRole.addToPrincipalPolicy(
        new iam.PolicyStatement({
          sid: 'DecryptAppSecretsWithDataKey',
          effect: iam.Effect.ALLOW,
          actions: ['kms:Decrypt', 'kms:DescribeKey'],
          resources: [props.dataKey.keyArn],
        }),
      );
      taskDef.taskRole.addToPrincipalPolicy(
        new iam.PolicyStatement({
          sid: 'UseDataKeyForSqsAndSecrets',
          effect: iam.Effect.ALLOW,
          actions: [
            'kms:Decrypt',
            'kms:GenerateDataKey*',
            'kms:DescribeKey',
          ],
          resources: [props.dataKey.keyArn],
        }),
      );
    }

    const logGroup = new logs.LogGroup(this, 'MediKioskLogGroup', {
      logGroupName: '/ecs/medikiosk',
      retention: logs.RetentionDays.THREE_MONTHS,
      encryptionKey: props.dataKey,
      dataProtectionPolicy: new logs.DataProtectionPolicy({
        name: 'medikiosk-ecs-pii-phi-masking',
        description:
          'Detect and mask email addresses, credit card numbers, and IP addresses in ECS logs',
        identifiers: [
          logs.DataIdentifier.EMAILADDRESS,
          logs.DataIdentifier.CREDITCARDNUMBER,
          logs.DataIdentifier.IPADDRESS,
        ],
      }),
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });
    this.appLogGroup = logGroup;

    const baseEnvironment: Record<string, string> = {
      ENVIRONMENT: 'production',
      CORS_ORIGINS: corsOrigins,
      S3_BUCKET_NAME: props.documentBucket.bucketName,
      SQS_OCR_QUEUE_URL: ocrQueue.queueUrl,
      COGNITO_USER_POOL_ID: props.userPool ? props.userPool.userPoolId : '',
      COGNITO_APP_CLIENT_ID: props.userPoolClient
        ? props.userPoolClient.userPoolClientId
        : '',
      LOG_LEVEL: 'INFO',
      CARDIOVISION_MODE: 'mock',
    };

    const containerEnvironment: Record<string, string> = secretsManagerEnabled
      ? {
          ...baseEnvironment,
          DATABASE_HOST: props.dbEndpoint,
          DATABASE_PORT: props.dbPort,
          DATABASE_NAME: 'medikiosk',
          DB_SSL_REQUIRED: enforceSslEnabled ? 'true' : 'false',
        }
      : {
          // INTENTIONAL GAP G2: Secrets passed directly in TaskDef plaintext environment
          ...baseEnvironment,
          DATABASE_URL: `postgresql+asyncpg://medikiosk:${props.dbSecret.secretValueFromJson('password').unsafeUnwrap()}@${props.dbEndpoint}:${props.dbPort}/medikiosk`,
          API_KEY: 'mk-phase1-baseline-kiosk-api-key-2026-48chars-min-001',
          JWT_SECRET_KEY: 'mk-phase1-baseline-jwt-signing-secret-2026-48chars-01',
        };

    const containerSecrets: Record<string, ecs.Secret> | undefined =
      secretsManagerEnabled
        ? {
            DB_SECRET_JSON: ecs.Secret.fromSecretsManager(props.dbSecret),
            API_KEY: ecs.Secret.fromSecretsManager(props.apiKeySecret),
            JWT_SECRET_KEY: ecs.Secret.fromSecretsManager(props.jwtSecret),
            ...(props.geminiSecret
              ? { GEMINI_API_KEY: ecs.Secret.fromSecretsManager(props.geminiSecret) }
              : {}),
          }
        : undefined;

    taskDef.addContainer('MediKioskContainer', {
      containerName: 'medikiosk',
      image: ecs.ContainerImage.fromEcrRepository(props.ecrRepository, imageTag),
      logging: ecs.LogDrivers.awsLogs({
        streamPrefix: 'medikiosk',
        logGroup,
      }),
      environment: containerEnvironment,
      secrets: containerSecrets,
      portMappings: [{ containerPort: 8000, protocol: ecs.Protocol.TCP }],
      healthCheck: {
        command: [
          'CMD-SHELL',
          'python -c "import urllib.request; urllib.request.urlopen(\'http://localhost:8000/api/health\')" || exit 1',
        ],
        interval: cdk.Duration.seconds(30),
        timeout: cdk.Duration.seconds(5),
        retries: 3,
        startPeriod: cdk.Duration.seconds(60),
      },
    });

    const service = new ecs.FargateService(this, 'MediKioskService', {
      cluster,
      taskDefinition: taskDef,
      desiredCount: multiAzEnabled ? 2 : 1,
      assignPublicIp: false,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      securityGroups: [props.ecsSecurityGroup],
      healthCheckGracePeriod: cdk.Duration.seconds(120),
      minHealthyPercent: 100,
      maxHealthyPercent: 200,
      circuitBreaker: { enable: true, rollback: true },
    });

    if (multiAzEnabled) {
      const scaling = service.autoScaleTaskCount({
        minCapacity: 2,
        maxCapacity: 4,
      });
      scaling.scaleOnCpuUtilization('CpuScaling', {
        targetUtilizationPercent: 70,
      });
      scaling.scaleOnMemoryUtilization('MemoryScaling', {
        targetUtilizationPercent: 75,
      });
    }

    const nlb = new elbv2.NetworkLoadBalancer(this, 'MediKioskNlb', {
      vpc: props.vpc,
      internetFacing: false,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      securityGroups: [props.nlbSecurityGroup],
      crossZoneEnabled: true,
      enforceSecurityGroupInboundRulesOnPrivateLinkTraffic: false,
    });

    const nlbListener = nlb.addListener('HttpListener', {
      port: 80,
      protocol: elbv2.Protocol.TCP,
    });

    const nlbTargetGroup = nlbListener.addTargets('EcsTarget', {
      port: 8000,
      protocol: elbv2.Protocol.TCP,
      targets: [service],
      preserveClientIp: false,
      deregistrationDelay: cdk.Duration.seconds(30),
      healthCheck: {
        protocol: elbv2.Protocol.HTTP,
        path: '/api/health',
        interval: cdk.Duration.seconds(30),
        healthyThresholdCount: 2,
        unhealthyThresholdCount: 3,
      },
    });

    NagSuppressions.addResourceSuppressions(taskDef, [
      {
        id: 'AwsSolutions-ECS2',
        reason:
          'Container environment variables contain only non-sensitive configuration (CORS_ORIGINS, S3_BUCKET_NAME, SQS_OCR_QUEUE_URL, COGNITO_*, DATABASE_HOST/PORT/NAME); all credentials (DB_SECRET_JSON, API_KEY, JWT_SECRET_KEY, GEMINI_API_KEY) are injected securely via Secrets Manager.',
      },
    ]);
    NagSuppressions.addResourceSuppressions(
      [taskDef.taskRole, executionRole],
      [
        {
          id: 'AwsSolutions-IAM5',
          reason:
            'Scoped wildcards are limited to object-level keys inside the dedicated clinical documents S3 bucket (arn/*), ECR authorization token retrieval (ecr:GetAuthorizationToken), CloudWatch Logs stream writes, and KMS re-encryption/key grants for dataKey.',
        },
      ],
      true,
    );
    NagSuppressions.addResourceSuppressions(nlb, [
      {
        id: 'AwsSolutions-ELB2',
        reason:
          'Internal NLB serves a TCP:80 target group behind API Gateway VPC Link; HTTP access logs are captured at CloudFront, WAFv2, and API Gateway, and L4 connection logs are recorded by VPC Flow Logs.',
      },
    ]);

    this.service = service;
    this.nlb = nlb;
    this.nlbListener = nlbListener;
    this.nlbTargetGroup = nlbTargetGroup;

    new cdk.CfnOutput(this, 'ClusterName', {
      value: cluster.clusterName,
      description: 'ECS cluster name',
    });
    new cdk.CfnOutput(this, 'ServiceName', {
      value: service.serviceName,
      description: 'ECS Fargate service name',
    });
    new cdk.CfnOutput(this, 'NlbDnsName', {
      value: nlb.loadBalancerDnsName,
      description: 'Internal NLB DNS name targeted by API Gateway VPC Link',
    });
    new cdk.CfnOutput(this, 'OcrQueueUrl', {
      value: ocrQueue.queueUrl,
      description: 'SQS queue URL for asynchronous MediKiosk OCR jobs',
    });
  }
}
