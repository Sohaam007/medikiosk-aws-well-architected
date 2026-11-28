import * as cdk from 'aws-cdk-lib';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as wafv2 from 'aws-cdk-lib/aws-wafv2';
import { Construct } from 'constructs';
import { AWS_ACCOUNT, AWS_REGION, WafStackOutputs, WafStackProps } from './types';

function readBooleanContext(scope: Construct, key: string): boolean {
  const raw: unknown = scope.node.tryGetContext(key);
  return raw === true || raw === 'true';
}

function uriStartsWithStatement(prefix: string): wafv2.CfnWebACL.StatementProperty {
  return {
    byteMatchStatement: {
      fieldToMatch: { uriPath: {} },
      positionalConstraint: 'STARTS_WITH',
      searchString: prefix,
      textTransformations: [{ priority: 0, type: 'LOWERCASE' }],
    },
  };
}

/**
 * Regional AWS WAFv2 WebACL stack for the MediKiosk REST API.
 *
 * Enforces AWS Managed Common + SQLi rules, an 8 KB body limit on JSON/API
 * routes (while allowing larger payloads only on document/speech upload paths),
 * IP rate limiting, and redacted 90-day CloudWatch WAF logging.
 */
export class WafStack extends cdk.Stack implements WafStackOutputs {
  public readonly webAcl: wafv2.CfnWebACL;

  constructor(scope: Construct, id: string, props: WafStackProps) {
    super(scope, id, props);

    const wafEnabled = readBooleanContext(this, 'wafEnabled');

    const wafLogGroup = new logs.LogGroup(this, 'WafLogGroup', {
      logGroupName: 'aws-waf-logs-medikiosk',
      retention: logs.RetentionDays.THREE_MONTHS,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // WAFv2 LoggingConfiguration rejects trailing ':*' on CloudWatch LogGroup ARNs
    const wafLogGroupArn = cdk.Stack.of(this).formatArn({
      service: 'logs',
      resource: 'log-group',
      arnFormat: cdk.ArnFormat.COLON_RESOURCE_NAME,
      resourceName: 'aws-waf-logs-medikiosk',
    });

    const wafLogsPolicy = new logs.ResourcePolicy(this, 'WafLogsResourcePolicy', {
      resourcePolicyName: 'MediKioskWafLogDeliveryPolicy',
      policyStatements: [
        new iam.PolicyStatement({
          sid: 'AWSLogDeliveryWriteWafLogs',
          effect: iam.Effect.ALLOW,
          principals: [new iam.ServicePrincipal('delivery.logs.amazonaws.com')],
          actions: ['logs:CreateLogStream', 'logs:PutLogEvents'],
          resources: [`${wafLogGroupArn}:*`],
          conditions: {
            StringEquals: {
              'aws:SourceAccount': AWS_ACCOUNT,
            },
            ArnLike: {
              'aws:SourceArn': `arn:${cdk.Aws.PARTITION}:logs:${AWS_REGION}:${AWS_ACCOUNT}:*`,
            },
          },
        }),
      ],
    });

    const webAcl = new wafv2.CfnWebACL(this, 'MediKioskWaf', {
      name: 'medikiosk-api-waf',
      scope: 'REGIONAL',
      defaultAction: { allow: {} },
      description: 'Regional WAFv2 WebACL protecting MediKiosk healthcare REST API',
      visibilityConfig: {
        cloudWatchMetricsEnabled: true,
        metricName: 'MediKioskWaf',
        sampledRequestsEnabled: true,
      },
      rules: [
        {
          name: 'AWSManagedRulesCommonRuleSet',
          priority: 10,
          overrideAction: { none: {} },
          statement: {
            managedRuleGroupStatement: {
              vendorName: 'AWS',
              name: 'AWSManagedRulesCommonRuleSet',
              // Keep body size counted here; EnforceApiMaxBodySize8KB blocks >8KB on non-upload paths
              ruleActionOverrides: [
                {
                  name: 'SizeRestrictions_BODY',
                  actionToUse: { count: {} },
                },
              ],
            },
          },
          visibilityConfig: {
            cloudWatchMetricsEnabled: true,
            metricName: 'AWSManagedRulesCommonRuleSet',
            sampledRequestsEnabled: true,
          },
        },
        {
          name: 'EnforceApiMaxBodySize8KB',
          priority: 15,
          action: { block: {} },
          statement: {
            andStatement: {
              statements: [
                {
                  sizeConstraintStatement: {
                    fieldToMatch: { body: { oversizeHandling: 'MATCH' } },
                    comparisonOperator: 'GT',
                    size: 8192,
                    textTransformations: [{ priority: 0, type: 'NONE' }],
                  },
                },
                {
                  notStatement: {
                    statement: {
                      orStatement: {
                        statements: [
                          uriStartsWithStatement('/api/documents/upload'),
                          uriStartsWithStatement('/prod/api/documents/upload'),
                          uriStartsWithStatement('/api/speech/transcribe'),
                          uriStartsWithStatement('/prod/api/speech/transcribe'),
                        ],
                      },
                    },
                  },
                },
              ],
            },
          },
          visibilityConfig: {
            cloudWatchMetricsEnabled: true,
            metricName: 'EnforceApiMaxBodySize8KB',
            sampledRequestsEnabled: true,
          },
        },
        {
          name: 'AWSManagedRulesSQLiRuleSet',
          priority: 20,
          overrideAction: { none: {} },
          statement: {
            managedRuleGroupStatement: {
              vendorName: 'AWS',
              name: 'AWSManagedRulesSQLiRuleSet',
            },
          },
          visibilityConfig: {
            cloudWatchMetricsEnabled: true,
            metricName: 'AWSManagedRulesSQLiRuleSet',
            sampledRequestsEnabled: true,
          },
        },
        {
          name: 'RateLimitPerIp',
          priority: 30,
          action: { block: {} },
          statement: {
            rateBasedStatement: {
              limit: 2000,
              evaluationWindowSec: 300,
              aggregateKeyType: 'IP',
            },
          },
          visibilityConfig: {
            cloudWatchMetricsEnabled: true,
            metricName: 'RateLimitPerIp',
            sampledRequestsEnabled: true,
          },
        },
      ],
    });

    const loggingConfig = new wafv2.CfnLoggingConfiguration(this, 'MediKioskWafLogging', {
      resourceArn: webAcl.attrArn,
      logDestinationConfigs: [wafLogGroupArn],
      redactedFields: [
        { singleHeader: { Name: 'authorization' } },
        { singleHeader: { Name: 'cookie' } },
        { singleHeader: { Name: 'x-api-key' } },
      ],
    });
    loggingConfig.node.addDependency(wafLogGroup, wafLogsPolicy);

    if (wafEnabled) {
      new wafv2.CfnWebACLAssociation(this, 'MediKioskWafAssociation', {
        resourceArn: props.restApiStageArn,
        webAclArn: webAcl.attrArn,
      });
    }

    this.webAcl = webAcl;

    new cdk.CfnOutput(this, 'WebAclArn', {
      value: webAcl.attrArn,
      description: 'Regional WAFv2 WebACL ARN',
    });
    new cdk.CfnOutput(this, 'WafAssociated', {
      value: String(wafEnabled),
      description: 'Whether the WAF WebACL is associated with the API Gateway stage',
    });
  }
}
