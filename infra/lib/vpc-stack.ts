import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as logs from 'aws-cdk-lib/aws-logs';
import { NagSuppressions } from 'cdk-nag';
import { Construct } from 'constructs';
import { VpcStackOutputs } from './types';

function readBooleanContext(scope: Construct, key: string, defaultValue = false): boolean {
  const raw: unknown = scope.node.tryGetContext(key);
  if (raw === undefined) {
    return defaultValue;
  }
  return raw === true || raw === 'true';
}

/**
 * Core network topology for MediKiosk 2.0.
 *
 * Provisions a 2-AZ VPC with Public, Private (HA NAT egress), and Isolated
 * subnets, an S3 Gateway Endpoint, least-privilege security groups for the
 * internal NLB, ECS Fargate tasks, PostgreSQL RDS, and CodeBuild, plus
 * 90-day VPC Flow Logs.
 */
export class VpcStack extends cdk.Stack implements VpcStackOutputs {
  public readonly vpc: ec2.IVpc;
  public readonly ecsSecurityGroup: ec2.ISecurityGroup;
  public readonly nlbSecurityGroup: ec2.ISecurityGroup;
  public readonly dbSecurityGroup: ec2.ISecurityGroup;
  public readonly codeBuildSecurityGroup: ec2.ISecurityGroup;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const haNatEnabled = readBooleanContext(this, 'haNatEnabled', true);

    const vpc = new ec2.Vpc(this, 'MediKioskVpc', {
      maxAzs: 2,
      natGateways: haNatEnabled ? 2 : 1,
      subnetConfiguration: [
        {
          name: 'Public',
          subnetType: ec2.SubnetType.PUBLIC,
          cidrMask: 24,
        },
        {
          name: 'Private',
          subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS,
          cidrMask: 24,
        },
        {
          name: 'Isolated',
          subnetType: ec2.SubnetType.PRIVATE_ISOLATED,
          cidrMask: 24,
        },
      ],
    });
    this.vpc = vpc;

    // Route private and isolated S3 traffic over the AWS backbone ($0/mo)
    vpc.addGatewayEndpoint('S3GatewayEndpoint', {
      service: ec2.GatewayVpcEndpointAwsService.S3,
    });

    const nlbSg = new ec2.SecurityGroup(this, 'NlbSecurityGroup', {
      vpc,
      description: 'Security group for internal MediKiosk Network Load Balancer',
      allowAllOutbound: false,
    });
    nlbSg.addIngressRule(
      ec2.Peer.ipv4(vpc.vpcCidrBlock),
      ec2.Port.tcp(80),
      'Allow HTTP traffic from within the VPC CIDR',
    );
    this.nlbSecurityGroup = nlbSg;

    const ecsSg = new ec2.SecurityGroup(this, 'EcsSecurityGroup', {
      vpc,
      description: 'Security group for MediKiosk Fargate tasks',
      allowAllOutbound: false,
    });
    ecsSg.addIngressRule(
      nlbSg,
      ec2.Port.tcp(8000),
      'Allow HTTP traffic from internal NLB to FastAPI container',
    );
    this.ecsSecurityGroup = ecsSg;

    // Explicit least-privilege egress from internal NLB to ECS container port
    nlbSg.addEgressRule(
      ecsSg,
      ec2.Port.tcp(8000),
      'Allow NLB forwarding to ECS tasks on port 8000',
    );

    const dbSg = new ec2.SecurityGroup(this, 'DbSecurityGroup', {
      vpc,
      description: 'Security group for MediKiosk PostgreSQL RDS instance',
      allowAllOutbound: false,
    });
    dbSg.addIngressRule(
      ecsSg,
      ec2.Port.tcp(5432),
      'Allow PostgreSQL traffic from ECS tasks only',
    );
    this.dbSecurityGroup = dbSg;

    ecsSg.addEgressRule(
      dbSg,
      ec2.Port.tcp(5432),
      'Allow ECS tasks to connect to PostgreSQL RDS on port 5432',
    );
    ecsSg.addEgressRule(
      ec2.Peer.anyIpv4(),
      ec2.Port.tcp(443),
      'Allow ECS tasks HTTPS egress for AWS APIs (ECR, Secrets Manager, SQS, S3, Cognito) and Gemini API',
    );

    const codeBuildSg = new ec2.SecurityGroup(this, 'CodeBuildSecurityGroup', {
      vpc,
      description: 'Security group for CodeBuild container image builder',
      allowAllOutbound: false,
    });
    codeBuildSg.addEgressRule(
      ec2.Peer.anyIpv4(),
      ec2.Port.tcp(443),
      'Allow HTTPS egress for ECR, S3, PyPI, and base image registry pulls',
    );
    this.codeBuildSecurityGroup = codeBuildSg;

    NagSuppressions.addResourceSuppressions(nlbSg, [
      {
        id: 'CdkNagValidationFailure',
        reason:
          'NLB ingress references vpc.vpcCidrBlock CloudFormation intrinsic (!GetAtt); restricted strictly to internal VPC CIDR.',
      },
      {
        id: 'AwsSolutions-EC23',
        reason:
          'Internal NLB ingress is restricted to vpc.vpcCidrBlock (private VPC CIDR) for API Gateway VPC Link traffic only.',
      },
    ]);

    const monitoringAlarmsEnabled = readBooleanContext(this, 'monitoringAlarmsEnabled');
    if (monitoringAlarmsEnabled) {
      const flowLogGroup = new logs.LogGroup(this, 'VpcFlowLogGroup', {
        logGroupName: '/vpc/medikiosk-flow-logs',
        retention: logs.RetentionDays.THREE_MONTHS,
        removalPolicy: cdk.RemovalPolicy.DESTROY,
      });
      new ec2.FlowLog(this, 'VpcFlowLog', {
        resourceType: ec2.FlowLogResourceType.fromVpc(vpc),
        destination: ec2.FlowLogDestination.toCloudWatchLogs(flowLogGroup),
        trafficType: ec2.FlowLogTrafficType.ALL,
      });
    } else {
      NagSuppressions.addResourceSuppressions(vpc, [
        {
          id: 'AwsSolutions-VPC7',
          reason:
            'VPC Flow Logs are enabled when monitoringAlarmsEnabled=true in production context.',
        },
      ]);
    }

    new cdk.CfnOutput(this, 'VpcId', {
      value: vpc.vpcId,
      description: 'MediKiosk VPC ID',
    });
  }
}
