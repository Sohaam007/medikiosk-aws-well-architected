import * as cdk from 'aws-cdk-lib';
import * as backup from 'aws-cdk-lib/aws-backup';
import * as cloudtrail from 'aws-cdk-lib/aws-cloudtrail';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as cwActions from 'aws-cdk-lib/aws-cloudwatch-actions';
import * as config from 'aws-cdk-lib/aws-config';
import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as kms from 'aws-cdk-lib/aws-kms';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as subscriptions from 'aws-cdk-lib/aws-sns-subscriptions';
import { NagSuppressions } from 'cdk-nag';
import { Construct } from 'constructs';
import { AWS_ACCOUNT, AWS_REGION, MonitoringStackOutputs, MonitoringStackProps } from './types';

function readBooleanContext(scope: Construct, key: string): boolean {
  const raw: unknown = scope.node.tryGetContext(key);
  return raw === true || raw === 'true';
}

function readEnvironment(scope: Construct): string {
  const raw: unknown = scope.node.tryGetContext('environment');
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim().toLowerCase() : 'dev';
}

/**
 * CloudWatch observability, synthetic health probing, AWS Backup, CloudTrail,
 * and AWS Config compliance stack for MediKiosk 2.0.
 */
export class MonitoringStack extends cdk.Stack implements MonitoringStackOutputs {
  public readonly dashboard: string;

  constructor(scope: Construct, id: string, props: MonitoringStackProps) {
    super(scope, id, props);

    const monitoringAlarmsEnabled = readBooleanContext(this, 'monitoringAlarmsEnabled');
    const isProd = readEnvironment(this) === 'prod';
    const oneMinute = cdk.Duration.minutes(1);
    const fiveMinutes = cdk.Duration.minutes(5);

    const ecsCpuMetric = props.service.metricCpuUtilization({ period: oneMinute });
    const ecsMemoryMetric = props.service.metricMemoryUtilization({ period: oneMinute });
    const ecsRunningTasksMetric = new cloudwatch.Metric({
      namespace: 'ECS/ContainerInsights',
      metricName: 'RunningTaskCount',
      dimensionsMap: {
        ClusterName: props.service.cluster.clusterName,
        ServiceName: props.service.serviceName,
      },
      statistic: 'Average',
      period: oneMinute,
    });

    const nlbUnhealthyHostsMetric = props.nlbTargetGroup.metrics.unHealthyHostCount({
      period: oneMinute,
      statistic: 'Maximum',
    });
    const nlbHealthyHostsMetric = props.nlbTargetGroup.metrics.healthyHostCount({
      period: oneMinute,
      statistic: 'Minimum',
    });
    const nlbActiveFlowsMetric = props.nlb.metrics.activeFlowCount({ period: oneMinute });

    const rdsCpuMetric = props.dbInstance.metricCPUUtilization({ period: oneMinute });
    const rdsConnectionsMetric = props.dbInstance.metricDatabaseConnections({
      period: oneMinute,
    });
    const rdsFreeStorageMetric = props.dbInstance.metricFreeStorageSpace({
      period: oneMinute,
      statistic: 'Minimum',
    });

    const apiCountMetric = props.restApi.metricCount({
      period: oneMinute,
      statistic: 'Sum',
    });
    const api4xxMetric = props.restApi.metricClientError({
      period: fiveMinutes,
      statistic: 'Sum',
    });
    const api5xxMetric = props.restApi.metricServerError({
      period: oneMinute,
      statistic: 'Sum',
    });
    // Use tail percentile (p99), never Average, for API latency visibility
    const apiLatencyP99Metric = props.restApi.metricLatency({
      period: oneMinute,
      statistic: 'p99',
    });

    const cwDashboard = new cloudwatch.Dashboard(this, 'MediKioskDashboard', {
      dashboardName: 'MediKiosk-Overview',
      start: '-PT8H',
      periodOverride: cloudwatch.PeriodOverride.INHERIT,
    });

    cwDashboard.addWidgets(
      new cloudwatch.TextWidget({
        width: 24,
        height: 1,
        markdown: '# MediKiosk 2.0 — Clinical Screening, Edge & Governance Observability',
      }),
    );

    const alertKey = this.createObservabilityKey();

    if (monitoringAlarmsEnabled) {
      const alertTopic = new sns.Topic(this, 'MediKioskAlertTopic', {
        topicName: 'medikiosk-operational-alerts',
        displayName: 'MediKiosk Operational Alerts',
        masterKey: alertKey,
        enforceSSL: true,
      });

      if (props.alertEmail) {
        alertTopic.addSubscription(new subscriptions.EmailSubscription(props.alertEmail));
      }

      const snsAction = new cwActions.SnsAction(alertTopic);

      const nlbUnhealthyAlarm = new cloudwatch.Alarm(this, 'NlbUnhealthyHostsAlarm', {
        alarmName: 'medikiosk-nlb-unhealthy-hosts',
        alarmDescription: 'Alert when internal NLB detects unhealthy ECS Fargate targets',
        metric: nlbUnhealthyHostsMetric,
        threshold: 0,
        evaluationPeriods: 3,
        datapointsToAlarm: 2,
        comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      });

      const rdsCpuAlarm = new cloudwatch.Alarm(this, 'RdsHighCpuAlarm', {
        alarmName: 'medikiosk-rds-high-cpu',
        alarmDescription: 'Alert when MediKiosk PostgreSQL CPU utilization exceeds 80%',
        metric: rdsCpuMetric,
        threshold: 80,
        evaluationPeriods: 3,
        datapointsToAlarm: 2,
        comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      });

      const api5xxAlarm = new cloudwatch.Alarm(this, 'ApiGateway5xxAlarm', {
        alarmName: 'medikiosk-apigw-5xx-errors',
        alarmDescription: 'Alert when MediKiosk REST API 5XX errors exceed 10 per minute',
        metric: api5xxMetric,
        threshold: 10,
        evaluationPeriods: 3,
        datapointsToAlarm: 2,
        comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      });

      const ecsRunningTasksAlarm = new cloudwatch.Alarm(this, 'EcsRunningTasksAlarm', {
        alarmName: 'medikiosk-ecs-low-running-tasks',
        alarmDescription: 'Alert when MediKiosk ECS Fargate running task count drops below 1',
        metric: ecsRunningTasksMetric,
        threshold: 1,
        evaluationPeriods: 3,
        datapointsToAlarm: 2,
        comparisonOperator: cloudwatch.ComparisonOperator.LESS_THAN_THRESHOLD,
        treatMissingData: cloudwatch.TreatMissingData.BREACHING,
      });

      const rdsConnectionsAlarm = new cloudwatch.Alarm(this, 'RdsConnectionsAlarm', {
        alarmName: 'medikiosk-rds-high-connections',
        alarmDescription: 'Alert when db.t4g.micro PostgreSQL connections exceed 45',
        metric: rdsConnectionsMetric,
        threshold: 45,
        evaluationPeriods: 3,
        datapointsToAlarm: 2,
        comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      });

      const twoGiB = 2 * 1024 * 1024 * 1024;
      const rdsLowStorageAlarm = new cloudwatch.Alarm(this, 'RdsLowStorageAlarm', {
        alarmName: 'medikiosk-rds-low-free-storage',
        alarmDescription: 'Alert when PostgreSQL free storage drops below 2 GiB',
        metric: rdsFreeStorageMetric,
        threshold: twoGiB,
        evaluationPeriods: 3,
        datapointsToAlarm: 2,
        comparisonOperator: cloudwatch.ComparisonOperator.LESS_THAN_THRESHOLD,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      });

      const api4xxAlarm = new cloudwatch.Alarm(this, 'Api4xxSpikeAlarm', {
        alarmName: 'medikiosk-apigw-4xx-spike',
        alarmDescription: 'Alert on API Gateway 4XX spikes (>50 per 5 min) indicating auth/probe anomalies',
        metric: api4xxMetric,
        threshold: 50,
        evaluationPeriods: 2,
        datapointsToAlarm: 2,
        comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      });

      const allAlarms: cloudwatch.Alarm[] = [
        nlbUnhealthyAlarm,
        rdsCpuAlarm,
        api5xxAlarm,
        ecsRunningTasksAlarm,
        rdsConnectionsAlarm,
        rdsLowStorageAlarm,
        api4xxAlarm,
      ];

      if (props.webAclArn) {
        const wafBlockedMetric = new cloudwatch.Metric({
          namespace: 'AWS/WAFV2',
          metricName: 'BlockedRequests',
          dimensionsMap: {
            WebACL: 'medikiosk-api-waf',
            Region: AWS_REGION,
            Rule: 'ALL',
          },
          statistic: 'Sum',
          period: fiveMinutes,
        });
        allAlarms.push(
          new cloudwatch.Alarm(this, 'WafBlockedRequestsAlarm', {
            alarmName: 'medikiosk-waf-blocked-requests',
            alarmDescription: 'Alert when Regional WAF blocks more than 20 requests in 5 minutes',
            metric: wafBlockedMetric,
            threshold: 20,
            evaluationPeriods: 1,
            datapointsToAlarm: 1,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
          }),
        );
      }

      if (props.ocrDlq) {
        allAlarms.push(
          new cloudwatch.Alarm(this, 'OcrDlqDepthAlarm', {
            alarmName: 'medikiosk-ocr-dlq-messages',
            alarmDescription: 'Alert when any failed OCR job reaches the dead-letter queue',
            metric: props.ocrDlq.metricApproximateNumberOfMessagesVisible({
              period: oneMinute,
              statistic: 'Maximum',
            }),
            threshold: 0,
            evaluationPeriods: 1,
            datapointsToAlarm: 1,
            comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
            treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
          }),
        );
      }

      if (props.distributionDomainName) {
        allAlarms.push(
          this.createSyntheticHealthProbe(props.distributionDomainName, alertKey),
        );
      }

      for (const alarm of allAlarms) {
        alarm.addAlarmAction(snsAction);
      }

      new events.Rule(this, 'AwsHealthRule', {
        ruleName: 'medikiosk-aws-health-alerts',
        description: 'Route AWS Health operational events to MediKiosk SNS alert topic',
        eventPattern: {
          source: ['aws.health'],
        },
        targets: [new targets.SnsTopic(alertTopic)],
      });

      cwDashboard.addWidgets(
        new cloudwatch.AlarmStatusWidget({
          width: 24,
          height: 3,
          title: 'Operational & Security Alarm Status',
          alarms: allAlarms,
        }),
        new cloudwatch.AlarmWidget({
          width: 6,
          height: 6,
          title: 'NLB Unhealthy Hosts',
          alarm: nlbUnhealthyAlarm,
        }),
        new cloudwatch.AlarmWidget({
          width: 6,
          height: 6,
          title: 'RDS CPU Utilization (%)',
          alarm: rdsCpuAlarm,
        }),
        new cloudwatch.AlarmWidget({
          width: 6,
          height: 6,
          title: 'API Gateway 5XX Errors',
          alarm: api5xxAlarm,
        }),
        new cloudwatch.AlarmWidget({
          width: 6,
          height: 6,
          title: 'ECS Running Tasks',
          alarm: ecsRunningTasksAlarm,
        }),
      );

      new cdk.CfnOutput(this, 'AlertTopicArn', {
        value: alertTopic.topicArn,
        description: 'SNS topic ARN for CloudWatch operational alarms',
      });
    } else {
      cwDashboard.addWidgets(
        new cloudwatch.TextWidget({
          width: 24,
          height: 2,
          markdown:
            '**Baseline Mode:** CloudWatch alarms and SNS alerting are disabled (`monitoringAlarmsEnabled=false`).',
        }),
      );
    }

    this.configureBackupPlan(props, alertKey, isProd);
    if (props.auditBucket) {
      this.configureAuditAndCompliance(props.auditBucket.bucketName, alertKey);
    }

    cwDashboard.addWidgets(
      new cloudwatch.GraphWidget({
        width: 12,
        height: 6,
        title: 'ECS Fargate CPU & Memory Utilization (%)',
        left: [ecsCpuMetric, ecsMemoryMetric],
      }),
      new cloudwatch.GraphWidget({
        width: 12,
        height: 6,
        title: 'RDS PostgreSQL CPU (%) & Connections',
        left: [rdsCpuMetric],
        right: [rdsConnectionsMetric],
      }),
      new cloudwatch.GraphWidget({
        width: 12,
        height: 6,
        title: 'API Gateway Requests & Error Counts',
        left: [apiCountMetric],
        right: [api4xxMetric, api5xxMetric],
      }),
      new cloudwatch.GraphWidget({
        width: 12,
        height: 6,
        title: 'API Gateway P99 Latency (ms) & NLB Target Health',
        left: [apiLatencyP99Metric],
        right: [nlbHealthyHostsMetric, nlbUnhealthyHostsMetric, nlbActiveFlowsMetric],
      }),
    );

    this.dashboard = cwDashboard.dashboardName;

    new cdk.CfnOutput(this, 'DashboardName', {
      value: this.dashboard,
      description: 'CloudWatch overview dashboard name',
    });
  }

  private createObservabilityKey(): kms.Key {
    const key = new kms.Key(this, 'AlertTopicKey', {
      alias: 'alias/medikiosk-alerts',
      description: 'CMK encrypting MediKiosk alerts, logs, backups, and CloudTrail telemetry',
      enableKeyRotation: true,
      pendingWindow: cdk.Duration.days(7),
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    key.addToResourcePolicy(
      new iam.PolicyStatement({
        sid: 'AllowCloudWatchAndEventBridgeUseOfKey',
        effect: iam.Effect.ALLOW,
        principals: [
          new iam.ServicePrincipal('cloudwatch.amazonaws.com'),
          new iam.ServicePrincipal('events.amazonaws.com'),
          new iam.ServicePrincipal('sns.amazonaws.com'),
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

    key.addToResourcePolicy(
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
            'kms:EncryptionContext:aws:logs:arn': `arn:${cdk.Aws.PARTITION}:logs:${AWS_REGION}:${AWS_ACCOUNT}:*`,
          },
        },
      }),
    );

    key.addToResourcePolicy(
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

    key.addToResourcePolicy(
      new iam.PolicyStatement({
        sid: 'AllowCloudTrailUseOfKey',
        effect: iam.Effect.ALLOW,
        principals: [new iam.ServicePrincipal('cloudtrail.amazonaws.com')],
        actions: ['kms:GenerateDataKey*', 'kms:Decrypt'],
        resources: ['*'],
        conditions: {
          StringEquals: {
            'aws:SourceAccount': AWS_ACCOUNT,
          },
          StringLike: {
            'kms:EncryptionContext:aws:cloudtrail:arn': `arn:${cdk.Aws.PARTITION}:cloudtrail:*:${AWS_ACCOUNT}:trail/*`,
          },
        },
      }),
    );

    return key;
  }

  private createSyntheticHealthProbe(
    distributionDomainName: string,
    alertKey: kms.IKey,
  ): cloudwatch.Alarm {
    const probeLogGroup = new logs.LogGroup(this, 'HealthProbeLogGroup', {
      logGroupName: '/aws/lambda/medikiosk-synthetic-health-probe',
      retention: logs.RetentionDays.THREE_MONTHS,
      encryptionKey: alertKey,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const probeRole = new iam.Role(this, 'HealthProbeRole', {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      description: 'Least-privilege role for 5-minute MediKiosk CloudFront health probe',
    });

    probeRole.addToPolicy(
      new iam.PolicyStatement({
        sid: 'WriteProbeLogs',
        effect: iam.Effect.ALLOW,
        actions: ['logs:CreateLogStream', 'logs:PutLogEvents'],
        resources: [probeLogGroup.logGroupArn],
      }),
    );

    probeRole.addToPolicy(
      new iam.PolicyStatement({
        sid: 'PublishSyntheticHealthMetric',
        effect: iam.Effect.ALLOW,
        actions: ['cloudwatch:PutMetricData'],
        resources: ['*'],
        conditions: {
          StringEquals: {
            'cloudwatch:namespace': 'MediKiosk/Synthetics',
          },
        },
      }),
    );

    NagSuppressions.addResourceSuppressions(
      probeRole,
      [
        {
          id: 'AwsSolutions-IAM5',
          reason:
            'cloudwatch:PutMetricData does not support resource-level ARNs; scoped to MediKiosk/Synthetics namespace via condition.',
        },
      ],
      true,
    );

    const probeCode = [
      'import json, os, urllib.request, boto3',
      'cw = boto3.client("cloudwatch")',
      'def handler(event, context):',
      '    url = os.environ["HEALTH_URL"]',
      '    ok = 0',
      '    try:',
      '        req = urllib.request.Request(url, headers={"User-Agent": "MediKiosk-Probe/1.0"})',
      '        with urllib.request.urlopen(req, timeout=6) as resp:',
      '            body = json.loads(resp.read().decode("utf-8"))',
      '            if resp.status == 200 and body.get("status") == "ok":',
      '                ok = 1',
      '    except Exception as exc:',
      '        print(f"Health probe failed: {exc}")',
      '    cw.put_metric_data(',
      '        Namespace="MediKiosk/Synthetics",',
      '        MetricData=[{"MetricName": "HealthCheckSuccess", "Value": ok, "Unit": "Count"}],',
      '    )',
      '    return {"ok": ok}',
    ].join('\n');

    const probeFn = new lambda.Function(this, 'SyntheticHealthProbeFn', {
      functionName: 'medikiosk-synthetic-health-probe',
      runtime: lambda.Runtime.PYTHON_3_15,
      handler: 'index.handler',
      code: lambda.Code.fromInline(probeCode),
      memorySize: 128,
      timeout: cdk.Duration.seconds(10),
      logGroup: probeLogGroup,
      role: probeRole,
      environment: {
        HEALTH_URL: `https://${distributionDomainName}/api/health`,
      },
    });

    new events.Rule(this, 'SyntheticHealthSchedule', {
      ruleName: 'medikiosk-5min-health-probe',
      description: 'Invoke lightweight synthetic /api/health probe every 5 minutes',
      schedule: events.Schedule.rate(cdk.Duration.minutes(5)),
      targets: [new targets.LambdaFunction(probeFn)],
    });

    return new cloudwatch.Alarm(this, 'SyntheticHealthAlarm', {
      alarmName: 'medikiosk-synthetic-health-failed',
      alarmDescription: 'Alert when 5-minute external /api/health probe fails',
      metric: new cloudwatch.Metric({
        namespace: 'MediKiosk/Synthetics',
        metricName: 'HealthCheckSuccess',
        statistic: 'Minimum',
        period: cdk.Duration.minutes(5),
      }),
      threshold: 1,
      evaluationPeriods: 2,
      datapointsToAlarm: 2,
      comparisonOperator: cloudwatch.ComparisonOperator.LESS_THAN_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.BREACHING,
    });
  }

  private configureBackupPlan(
    props: MonitoringStackProps,
    alertKey: kms.IKey,
    isProd: boolean,
  ): void {
    const backupVault = new backup.BackupVault(this, 'MediKioskBackupVault', {
      backupVaultName: 'medikiosk-backup-vault',
      encryptionKey: alertKey,
      blockRecoveryPointDeletion: true,
      removalPolicy: isProd ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY,
    });

    const backupPlan = new backup.BackupPlan(this, 'MediKioskBackupPlan', {
      backupPlanName: 'medikiosk-daily-backup',
      backupVault,
    });

    backupPlan.addRule(
      new backup.BackupPlanRule({
        ruleName: 'Daily7DayRetention',
        scheduleExpression: events.Schedule.cron({ hour: '18', minute: '0' }),
        deleteAfter: cdk.Duration.days(7),
        startWindow: cdk.Duration.hours(1),
        completionWindow: cdk.Duration.hours(4),
      }),
    );

    const backupResources: backup.BackupResource[] = [
      backup.BackupResource.fromRdsDatabaseInstance(props.dbInstance),
    ];
    if (props.documentBucket) {
      backupResources.push(backup.BackupResource.fromArn(props.documentBucket.bucketArn));
    }

    const selection = backupPlan.addSelection('MediKioskBackupSelection', {
      resources: backupResources,
      allowRestores: true,
    });

    NagSuppressions.addResourceSuppressions(
      selection,
      [
        {
          id: 'AwsSolutions-IAM4',
          reason:
            'AWS Backup selection uses AWSBackupServiceRolePolicyForBackup and AWSBackupServiceRolePolicyForRestores managed service policies.',
        },
      ],
      true,
    );
  }

  private configureAuditAndCompliance(auditBucketName: string, alertKey: kms.IKey): void {
    // Import by name so MonitoringStack never mutates StorageStack's BucketPolicy (zero cycle)
    const trailBucket = s3.Bucket.fromBucketName(this, 'TrailAuditBucketRef', auditBucketName);

    const trailLogGroup = new logs.LogGroup(this, 'CloudTrailLogGroup', {
      logGroupName: '/aws/cloudtrail/medikiosk',
      retention: logs.RetentionDays.THREE_MONTHS,
      encryptionKey: alertKey,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const trail = new cloudtrail.Trail(this, 'MediKioskTrail', {
      trailName: 'medikiosk-management-trail',
      bucket: trailBucket,
      isMultiRegionTrail: false,
      includeGlobalServiceEvents: true,
      enableFileValidation: true,
      encryptionKey: alertKey,
      sendToCloudWatchLogs: true,
      cloudWatchLogGroup: trailLogGroup,
      managementEvents: cloudtrail.ReadWriteType.ALL,
    });

    const trailLogsRole = trail.node.tryFindChild('LogsRole');
    if (trailLogsRole instanceof iam.Role) {
      trailLogsRole.addToPolicy(
        new iam.PolicyStatement({
          sid: 'AllowCloudTrailLogGroupKmsEncrypt',
          effect: iam.Effect.ALLOW,
          actions: ['kms:GenerateDataKey*', 'kms:Decrypt', 'kms:DescribeKey'],
          resources: [alertKey.keyArn],
        }),
      );
    }

    NagSuppressions.addResourceSuppressions(
      trail,
      [
        {
          id: 'AwsSolutions-IAM5',
          reason:
            'CloudTrail CloudWatch Logs delivery role scopes PutLogEvents to the dedicated trail log group stream wildcard.',
        },
      ],
      true,
    );

    const configRole = new iam.Role(this, 'AwsConfigRole', {
      assumedBy: new iam.ServicePrincipal('config.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWS_ConfigRole'),
      ],
    });

    const auditBucketArn = `arn:${cdk.Aws.PARTITION}:s3:::${auditBucketName}`;
    configRole.addToPolicy(
      new iam.PolicyStatement({
        sid: 'ConfigAuditBucketDelivery',
        effect: iam.Effect.ALLOW,
        actions: ['s3:PutObject', 's3:PutObjectAcl'],
        resources: [`${auditBucketArn}/AWSLogs/${AWS_ACCOUNT}/Config/*`],
        conditions: {
          StringEquals: {
            's3:x-amz-acl': 'bucket-owner-full-control',
          },
        },
      }),
    );
    configRole.addToPolicy(
      new iam.PolicyStatement({
        sid: 'ConfigAuditBucketAclCheck',
        effect: iam.Effect.ALLOW,
        actions: ['s3:GetBucketAcl'],
        resources: [auditBucketArn],
      }),
    );

    NagSuppressions.addResourceSuppressions(
      configRole,
      [
        {
          id: 'AwsSolutions-IAM4',
          reason: 'AWS Config requires AWS managed policy service-role/AWS_ConfigRole.',
        },
        {
          id: 'AwsSolutions-IAM5',
          reason: 'AWS Config writes timestamped snapshot/history keys under the fixed AWSLogs Config prefix.',
        },
      ],
      true,
    );

    const recorder = new config.CfnConfigurationRecorder(this, 'ConfigRecorder', {
      name: 'medikiosk-recorder',
      roleArn: configRole.roleArn,
      recordingGroup: {
        allSupported: false,
        includeGlobalResourceTypes: false,
        resourceTypes: [
          'AWS::RDS::DBInstance',
          'AWS::S3::Bucket',
          'AWS::EC2::SecurityGroup',
          'AWS::KMS::Key',
        ],
      },
    });
    const configDefaultPolicy = configRole.node.tryFindChild('DefaultPolicy');
    recorder.node.addDependency(configDefaultPolicy ?? configRole);

    // Do NOT make ConfigDeliveryChannel depend on ConfigRecorder: CloudFormation's
    // ConfigurationRecorder waits for a DeliveryChannel before stabilizing StartConfigurationRecorder.
    const deliveryChannel = new config.CfnDeliveryChannel(this, 'ConfigDeliveryChannel', {
      name: 'medikiosk-delivery-channel',
      s3BucketName: auditBucketName,
      configSnapshotDeliveryProperties: {
        deliveryFrequency: 'TwentyFour_Hours',
      },
    });
    deliveryChannel.node.addDependency(configDefaultPolicy ?? configRole);

    const managedRules: ReadonlyArray<{ id: string; ruleName: string; identifier: string }> = [
      {
        id: 'ConfigRuleRdsPublicAccess',
        ruleName: 'medikiosk-rds-public-access-check',
        identifier: 'RDS_INSTANCE_PUBLIC_ACCESS_CHECK',
      },
      {
        id: 'ConfigRuleRdsEncrypted',
        ruleName: 'medikiosk-rds-storage-encrypted',
        identifier: 'RDS_STORAGE_ENCRYPTED',
      },
      {
        id: 'ConfigRuleS3PublicRead',
        ruleName: 'medikiosk-s3-public-read-prohibited',
        identifier: 'S3_BUCKET_PUBLIC_READ_PROHIBITED',
      },
      {
        id: 'ConfigRuleS3SslOnly',
        ruleName: 'medikiosk-s3-ssl-requests-only',
        identifier: 'S3_BUCKET_SSL_REQUESTS_ONLY',
      },
    ];

    for (const rule of managedRules) {
      const cfnRule = new config.CfnConfigRule(this, rule.id, {
        configRuleName: rule.ruleName,
        source: {
          owner: 'AWS',
          sourceIdentifier: rule.identifier,
        },
      });
      cfnRule.addResourceDependency(recorder);
      cfnRule.addResourceDependency(deliveryChannel);
    }
  }
}
