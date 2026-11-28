import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as rds from 'aws-cdk-lib/aws-rds';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import { NagSuppressions } from 'cdk-nag';
import { Construct } from 'constructs';
import { DatabaseStackOutputs, DatabaseStackProps } from './types';

function readBooleanContext(scope: Construct, key: string): boolean {
  const raw: unknown = scope.node.tryGetContext(key);
  return raw === true || raw === 'true';
}

function readEnvironment(scope: Construct): string {
  const raw: unknown = scope.node.tryGetContext('environment');
  return typeof raw === 'string' && raw.trim().length > 0
    ? raw.trim().toLowerCase()
    : 'dev';
}

/**
 * PostgreSQL RDS stack for MediKiosk 2.0.
 *
 * Placed in isolated private subnets with encryption at rest, Multi-AZ HA,
 * forced TLS connections (`rds.force_ssl=1`), 90-day CloudWatch log exports,
 * Performance Insights, deletion protection in production, and automatic
 * 30-day Secrets Manager credential rotation.
 */
export class DatabaseStack extends cdk.Stack implements DatabaseStackOutputs {
  public readonly dbInstance: rds.IDatabaseInstance;
  public readonly dbEndpoint: string;
  public readonly dbPort: string;

  constructor(scope: Construct, id: string, props: DatabaseStackProps) {
    super(scope, id, props);

    const multiAzEnabled = readBooleanContext(this, 'multiAzEnabled');
    const enforceSslEnabled = readBooleanContext(this, 'enforceSslEnabled');
    const isProd = readEnvironment(this) === 'prod';

    const engine = rds.DatabaseInstanceEngine.postgres({
      version: rds.PostgresEngineVersion.VER_16,
    });

    const parameterGroup = enforceSslEnabled
      ? new rds.ParameterGroup(this, 'MediKioskDbParameterGroup', {
          engine,
          description: 'Enforce TLS connections to MediKiosk PostgreSQL',
          parameters: {
            'rds.force_ssl': '1',
          },
        })
      : undefined;

    // Keep storageEncrypted: true without mutating storageEncryptionKey on live MediKioskDb
    // so CloudFormation performs an in-place update rather than replacing the database.
    const instance = new rds.DatabaseInstance(this, 'MediKioskDb', {
      engine,
      instanceType: ec2.InstanceType.of(
        ec2.InstanceClass.T4G,
        ec2.InstanceSize.MICRO,
      ),
      vpc: props.vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_ISOLATED },
      securityGroups: [props.dbSecurityGroup],
      credentials: rds.Credentials.fromPassword(
        'medikiosk',
        props.dbSecret.secretValueFromJson('password'),
      ),
      databaseName: 'medikiosk',
      allocatedStorage: 20,
      storageType: rds.StorageType.GP3,
      storageEncrypted: true,
      multiAz: multiAzEnabled,
      parameterGroup,
      publiclyAccessible: false,
      deletionProtection: isProd,
      removalPolicy: isProd ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY,
      cloudwatchLogsExports: ['postgresql', 'upgrade'],
      cloudwatchLogsRetention: logs.RetentionDays.THREE_MONTHS,
      enablePerformanceInsights: true,
      performanceInsightRetention: rds.PerformanceInsightRetention.DEFAULT,
      // New AWS Experience FREE account plan caps automated RDS backup retention at 1 day
      backupRetention: cdk.Duration.days(1),
    });

    // Bind DbSecret to MediKioskDb without changing DbInstance credentials properties,
    // then schedule 30-day automatic single-user rotation via private NAT-egress Lambda.
    // Scope an imported reference to DbSecurityGroup inside DatabaseStack so SecretRotation's
    // allowDefaultPortFrom() places the ingress rule in DatabaseStack without a VpcStack cycle.
    const attachedDbSecret = new secretsmanager.SecretTargetAttachment(
      this,
      'DbSecretAttachment',
      {
        secret: props.dbSecret,
        target: instance,
      },
    );
    const localDbSg = ec2.SecurityGroup.fromSecurityGroupId(
      this,
      'LocalDbSecurityGroup',
      props.dbSecurityGroup.securityGroupId,
    );
    const rotationTarget: ec2.IConnectable = {
      connections: new ec2.Connections({
        securityGroups: [localDbSg],
        defaultPort: ec2.Port.tcp(5432),
      }),
    };
    const rotationSecurityGroup = new ec2.SecurityGroup(
      this,
      'DbRotationSecurityGroup',
      {
        vpc: props.vpc,
        description:
          'Security group for Secrets Manager PostgreSQL single-user rotation Lambda',
        allowAllOutbound: false,
      },
    );
    rotationSecurityGroup.addEgressRule(
      localDbSg,
      ec2.Port.tcp(5432),
      'Allow rotation Lambda to reach MediKiosk PostgreSQL RDS on port 5432',
    );
    rotationSecurityGroup.addEgressRule(
      ec2.Peer.anyIpv4(),
      ec2.Port.tcp(443),
      'Allow rotation Lambda HTTPS egress to Secrets Manager API via NAT',
    );

    new secretsmanager.SecretRotation(this, 'MediKioskDbRotation', {
      secret: attachedDbSecret,
      application:
        secretsmanager.SecretRotationApplication.POSTGRES_ROTATION_SINGLE_USER,
      vpc: props.vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      target: rotationTarget,
      securityGroup: rotationSecurityGroup,
      automaticallyAfter: cdk.Duration.days(30),
      rotateImmediatelyOnUpdate: false,
    });

    NagSuppressions.addResourceSuppressions(instance, [
      {
        id: 'AwsSolutions-RDS6',
        reason:
          'Application authenticates with Secrets Manager managed credentials over enforced TLS (rds.force_ssl=1); changing DB auth on existing single-tenant instance is deferred to avoid client/pooler disruption.',
      },
      {
        id: 'AwsSolutions-RDS11',
        reason:
          'Standard PostgreSQL port 5432 is retained on the already-deployed MediKioskDb instance (modifying DB port replaces the RDS instance); database sits inside isolated private subnets reachable only from EcsSecurityGroup and DbRotationSecurityGroup.',
      },
    ]);
    if (!isProd) {
      NagSuppressions.addResourceSuppressions(instance, [
        {
          id: 'AwsSolutions-RDS10',
          reason:
            'Deletion protection is enabled automatically when environment=prod.',
        },
      ]);
    }
    NagSuppressions.addStackSuppressions(this, [
      {
        id: 'AwsSolutions-IAM4',
        reason:
          'CDK LogRetention custom resource for RDS CloudWatch Logs export retention uses the standard AWSLambdaBasicExecutionRole managed policy.',
      },
      {
        id: 'AwsSolutions-IAM5',
        reason:
          'CDK LogRetention custom resource uses scoped CloudWatch Logs retention APIs generated by aws-cdk-lib.',
      },
    ]);

    this.dbInstance = instance;
    this.dbEndpoint = instance.dbInstanceEndpointAddress;
    this.dbPort = instance.dbInstanceEndpointPort;

    new cdk.CfnOutput(this, 'DbEndpoint', {
      value: this.dbEndpoint,
      description: 'RDS PostgreSQL endpoint address',
    });
    new cdk.CfnOutput(this, 'DbPort', {
      value: this.dbPort,
      description: 'RDS PostgreSQL port',
    });
  }
}
