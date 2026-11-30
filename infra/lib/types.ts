/**
 * Shared TypeScript interfaces for MediKiosk CDK stack props and outputs.
 *
 * Owner: @architect
 * All stack implementations MUST use these interfaces for their props.
 * Do NOT add `any` types — use explicit types everywhere.
 */

import * as cdk from 'aws-cdk-lib';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as codebuild from 'aws-cdk-lib/aws-codebuild';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as ecr from 'aws-cdk-lib/aws-ecr';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as elbv2 from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import * as kms from 'aws-cdk-lib/aws-kms';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as rds from 'aws-cdk-lib/aws-rds';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as wafv2 from 'aws-cdk-lib/aws-wafv2';

// ─── Constants ──────────────────────────────────────────────────────────────

export const AWS_ACCOUNT = '368138022407';
export const AWS_REGION = 'ap-southeast-2';
export const APP_NAME = 'MediKiosk';
export const STACK_PREFIX = 'MediKiosk';

// ─── VPC Stack ──────────────────────────────────────────────────────────────

/** Outputs from the VPC stack consumed by downstream stacks. */
export interface VpcStackOutputs {
  readonly vpc: ec2.IVpc;
  readonly ecsSecurityGroup: ec2.ISecurityGroup;
  readonly nlbSecurityGroup: ec2.ISecurityGroup;
  readonly dbSecurityGroup: ec2.ISecurityGroup;
  readonly codeBuildSecurityGroup: ec2.ISecurityGroup;
}

// ─── Auth Stack ─────────────────────────────────────────────────────────────

export interface AuthStackProps extends cdk.StackProps {
  readonly dataKey?: kms.IKey;
}

/** Outputs from the Cognito Auth stack. */
export interface AuthStackOutputs {
  readonly userPool: cognito.IUserPool;
  readonly userPoolClient: cognito.IUserPoolClient;
}

// ─── Secrets Stack ──────────────────────────────────────────────────────────

export interface SecretsStackProps extends cdk.StackProps {
  // No dependencies — first stack after VPC
}

/** Outputs from the Secrets stack. */
export interface SecretsStackOutputs {
  readonly dbSecret: secretsmanager.ISecret;
  readonly apiKeySecret: secretsmanager.ISecret;
  readonly jwtSecret: secretsmanager.ISecret;
  /** Shared customer-managed KMS key for buckets, secrets, queues, logs, backups, and trails. */
  readonly dataKey?: kms.IKey;
  /** Pre-created Secrets Manager secret holding runtime Gemini API credentials. */
  readonly geminiSecret?: secretsmanager.ISecret;
}

// ─── Database Stack ─────────────────────────────────────────────────────────

export interface DatabaseStackProps extends cdk.StackProps {
  readonly vpc: ec2.IVpc;
  readonly dbSecurityGroup: ec2.ISecurityGroup;
  readonly dbSecret: secretsmanager.ISecret;
  readonly dataKey?: kms.IKey;
}

/** Outputs from the Database stack. */
export interface DatabaseStackOutputs {
  readonly dbInstance: rds.IDatabaseInstance;
  readonly dbEndpoint: string;
  readonly dbPort: string;
}

// ─── Storage Stack ──────────────────────────────────────────────────────────

export interface StorageStackProps extends cdk.StackProps {
  readonly dataKey?: kms.IKey;
  readonly staticOnly?: boolean;
}

/** Outputs from the Storage stack. */
export interface StorageStackOutputs {
  readonly documentBucket?: s3.IBucket;
  readonly frontendBucket: s3.IBucket;
  readonly accessLogsBucket?: s3.IBucket;
  readonly auditBucket?: s3.IBucket;
}

// ─── ECR Build Stack ────────────────────────────────────────────────────────

export interface EcrBuildStackProps extends cdk.StackProps {
  readonly vpc: ec2.IVpc;
  readonly codeBuildSecurityGroup: ec2.ISecurityGroup;
  readonly dataKey?: kms.IKey;
  readonly accessLogsBucket?: s3.IBucket;
}

/** Outputs from the ECR Build stack. */
export interface EcrBuildStackOutputs {
  readonly ecrRepository: ecr.IRepository;
  readonly codeBuildProject: codebuild.IProject;
  readonly sourceBucket: s3.IBucket;
}

// ─── ECS Stack ──────────────────────────────────────────────────────────────

export interface EcsStackProps extends cdk.StackProps {
  readonly vpc: ec2.IVpc;
  readonly ecsSecurityGroup: ec2.ISecurityGroup;
  readonly nlbSecurityGroup: ec2.ISecurityGroup;
  readonly dbSecret: secretsmanager.ISecret;
  readonly apiKeySecret: secretsmanager.ISecret;
  readonly jwtSecret: secretsmanager.ISecret;
  readonly dbEndpoint: string;
  readonly dbPort: string;
  readonly documentBucket: s3.IBucket;
  readonly ecrRepository: ecr.IRepository;
  readonly dataKey?: kms.IKey;
  readonly geminiSecret?: secretsmanager.ISecret;
  readonly userPool?: cognito.IUserPool;
  readonly userPoolClient?: cognito.IUserPoolClient;
  /** Optional explicit CORS domain override; do not wire CdnStack output back into EcsStack (would create cycle). */
  readonly distributionDomainName?: string;
}

/** Outputs from the ECS stack. */
export interface EcsStackOutputs {
  readonly service: ecs.FargateService;
  readonly nlb: elbv2.INetworkLoadBalancer;
  readonly nlbListener: elbv2.INetworkListener;
  readonly nlbTargetGroup: elbv2.INetworkTargetGroup;
  readonly ocrQueue?: sqs.IQueue;
  readonly ocrDlq?: sqs.IQueue;
  readonly appLogGroup?: logs.ILogGroup;
}

// ─── API Gateway Stack ──────────────────────────────────────────────────────

export interface ApiGatewayStackProps extends cdk.StackProps {
  readonly vpc: ec2.IVpc;
  readonly nlb: elbv2.INetworkLoadBalancer;
  readonly userPool?: cognito.IUserPool;
}

/** Outputs from the API Gateway stack. */
export interface ApiGatewayStackOutputs {
  readonly restApi: apigateway.RestApi;
  /** The ARN of the deployed stage, needed for WAF association. */
  readonly restApiStageArn: string;
}

// ─── WAF Stack ──────────────────────────────────────────────────────────────

export interface WafStackProps extends cdk.StackProps {
  /** ARN of the API Gateway stage to protect. */
  readonly restApiStageArn: string;
}

/** Outputs from the WAF stack. */
export interface WafStackOutputs {
  readonly webAcl: wafv2.CfnWebACL;
}

// ─── CDN Stack ──────────────────────────────────────────────────────────────

export interface CdnStackProps extends cdk.StackProps {
  readonly frontendBucket: s3.IBucket;
  readonly restApi?: apigateway.RestApi;
  readonly accessLogsBucket?: s3.IBucket;
}

/** Outputs from the CDN stack. */
export interface CdnStackOutputs {
  readonly distribution: cloudfront.Distribution;
}

// ─── Monitoring Stack ───────────────────────────────────────────────────────

export interface MonitoringStackProps extends cdk.StackProps {
  readonly service: ecs.FargateService;
  readonly dbInstance: rds.IDatabaseInstance;
  readonly restApi: apigateway.RestApi;
  readonly nlb: elbv2.INetworkLoadBalancer;
  readonly nlbTargetGroup: elbv2.INetworkTargetGroup;
  readonly ocrDlq?: sqs.IQueue;
  readonly documentBucket?: s3.IBucket;
  readonly auditBucket?: s3.IBucket;
  readonly webAclArn?: string;
  readonly distributionDomainName?: string;
  readonly alertEmail?: string;
}

/** Outputs from the Monitoring stack. */
export interface MonitoringStackOutputs {
  readonly dashboard: string; // Dashboard name for reference
}
