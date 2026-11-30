#!/usr/bin/env npx tsx
/**
 * MediKiosk 2.0 — CDK Application Entry Point
 *
 * Owner: @architect
 *
 * Stack dependency order (strict acyclic DAG):
 *   VPC / Secrets / Auth -> Database / Storage / EcrBuild -> ECS -> ApiGateway -> WAF / CDN -> Monitoring
 */

import * as cdk from 'aws-cdk-lib';
import { AwsSolutionsChecks } from 'cdk-nag';
import {
  AWS_ACCOUNT,
  AWS_REGION,
  EcsStackOutputs,
  SecretsStackOutputs,
  STACK_PREFIX,
  StorageStackOutputs,
} from '../lib/types';
import { VpcStack } from '../lib/vpc-stack';
import { SecretsStack } from '../lib/secrets-stack';
import { AuthStack } from '../lib/auth-stack';
import { DatabaseStack } from '../lib/database-stack';
import { StorageStack } from '../lib/storage-stack';
import { EcrBuildStack } from '../lib/ecr-build-stack';
import { EcsStack } from '../lib/ecs-stack';
import { ApiGatewayStack } from '../lib/api-gateway-stack';
import { WafStack } from '../lib/waf-stack';
import { CdnStack } from '../lib/cdn-stack';
import { MonitoringStack } from '../lib/monitoring-stack';

const app = new cdk.App();

const env: cdk.Environment = {
  account: AWS_ACCOUNT,
  region: AWS_REGION,
};

const alertEmailRaw: unknown = app.node.tryGetContext('alertEmail');
const alertEmail =
  typeof alertEmailRaw === 'string' && alertEmailRaw.trim().length > 0
    ? alertEmailRaw.trim()
    : undefined;

const staticOnlyRaw: unknown = app.node.tryGetContext('staticOnly');
const isStaticOnly = staticOnlyRaw === true || staticOnlyRaw === 'true';

// ─── Core & Auth Infrastructure ─────────────────────────────────────────────

if (isStaticOnly) {
  const storageStack = new StorageStack(app, `${STACK_PREFIX}StorageStack`, {
    env,
    staticOnly: true,
  });
  const storageOut: StorageStackOutputs = storageStack;

  new CdnStack(app, `${STACK_PREFIX}CdnStack`, {
    env,
    frontendBucket: storageStack.frontendBucket,
    accessLogsBucket: storageOut.accessLogsBucket,
  });
} else {
  const vpcStack = new VpcStack(app, `${STACK_PREFIX}VpcStack`, { env });

  const secretsStack = new SecretsStack(app, `${STACK_PREFIX}SecretsStack`, { env });
  const secretsOut: SecretsStackOutputs = secretsStack;

  const authStack = new AuthStack(app, `${STACK_PREFIX}AuthStack`, { env });

  const databaseStack = new DatabaseStack(app, `${STACK_PREFIX}DatabaseStack`, {
    env,
    vpc: vpcStack.vpc,
    dbSecurityGroup: vpcStack.dbSecurityGroup,
    dbSecret: secretsStack.dbSecret,
    dataKey: secretsOut.dataKey,
  });

  const storageStack = new StorageStack(app, `${STACK_PREFIX}StorageStack`, {
    env,
    dataKey: secretsOut.dataKey,
  });
  const storageOut: StorageStackOutputs = storageStack;
  if (!storageStack.documentBucket) {
    throw new Error('DocumentBucket must exist in full deployment mode.');
  }

  const ecrBuildStack = new EcrBuildStack(app, `${STACK_PREFIX}EcrBuildStack`, {
    env,
    vpc: vpcStack.vpc,
    codeBuildSecurityGroup: vpcStack.codeBuildSecurityGroup,
    dataKey: secretsOut.dataKey,
    accessLogsBucket: storageOut.accessLogsBucket,
  });

  const ecsStack = new EcsStack(app, `${STACK_PREFIX}EcsStack`, {
    env,
    vpc: vpcStack.vpc,
    ecsSecurityGroup: vpcStack.ecsSecurityGroup,
    nlbSecurityGroup: vpcStack.nlbSecurityGroup,
    dbSecret: secretsStack.dbSecret,
    apiKeySecret: secretsStack.apiKeySecret,
    jwtSecret: secretsStack.jwtSecret,
    dbEndpoint: databaseStack.dbEndpoint,
    dbPort: databaseStack.dbPort,
    documentBucket: storageStack.documentBucket,
    ecrRepository: ecrBuildStack.ecrRepository,
    dataKey: secretsOut.dataKey,
    geminiSecret: secretsOut.geminiSecret,
    userPool: authStack.userPool,
    userPoolClient: authStack.userPoolClient,
  });
  const ecsOut: EcsStackOutputs = ecsStack;

  // ─── Edge & Observability ───────────────────────────────────────────────────

  const apiGatewayStack = new ApiGatewayStack(app, `${STACK_PREFIX}ApiGatewayStack`, {
    env,
    vpc: vpcStack.vpc,
    nlb: ecsStack.nlb,
    userPool: authStack.userPool,
  });

  const wafStack = new WafStack(app, `${STACK_PREFIX}WafStack`, {
    env,
    restApiStageArn: apiGatewayStack.restApiStageArn,
  });

  const cdnStack = new CdnStack(app, `${STACK_PREFIX}CdnStack`, {
    env,
    frontendBucket: storageStack.frontendBucket,
    restApi: apiGatewayStack.restApi,
    accessLogsBucket: storageOut.accessLogsBucket,
  });

  new MonitoringStack(app, `${STACK_PREFIX}MonitoringStack`, {
    env,
    service: ecsStack.service,
    dbInstance: databaseStack.dbInstance,
    restApi: apiGatewayStack.restApi,
    nlb: ecsStack.nlb,
    nlbTargetGroup: ecsStack.nlbTargetGroup,
    ocrDlq: ecsOut.ocrDlq,
    documentBucket: storageStack.documentBucket,
    auditBucket: storageOut.auditBucket,
    webAclArn: wafStack.webAcl.attrArn,
    distributionDomainName: cdnStack.distribution.distributionDomainName,
    alertEmail,
  });
}

cdk.Aspects.of(app).add(new AwsSolutionsChecks({ verbose: true }));

app.synth();
