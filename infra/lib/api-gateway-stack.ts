import * as cdk from 'aws-cdk-lib';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as logs from 'aws-cdk-lib/aws-logs';
import { NagSuppressions } from 'cdk-nag';
import { Construct } from 'constructs';
import { ApiGatewayStackOutputs, ApiGatewayStackProps } from './types';

function readBooleanContext(scope: Construct, key: string): boolean {
  const raw: unknown = scope.node.tryGetContext(key);
  return raw === true || raw === 'true';
}

/**
 * Regional REST API Gateway stack fronting the MediKiosk internal NLB via VPC Link.
 *
 * Includes 90-day JSON access logging, X-Ray stage tracing, request parameter/body
 * validation, stage throttling, and an edge-gated Cognito User Pools authorizer on
 * `/api/admin/{proxy+}` when `props.userPool` is provided.
 */
export class ApiGatewayStack extends cdk.Stack implements ApiGatewayStackOutputs {
  public readonly restApi: apigateway.RestApi;
  public readonly restApiStageArn: string;

  constructor(scope: Construct, id: string, props: ApiGatewayStackProps) {
    super(scope, id, props);

    const wafEnabled = readBooleanContext(this, 'wafEnabled');

    const accessLogGroup = new logs.LogGroup(this, 'ApiAccessLogs', {
      logGroupName: '/aws/apigateway/medikiosk-prod-access',
      retention: logs.RetentionDays.THREE_MONTHS,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Regional endpoint keeps execution inside ap-southeast-2 and supports REGIONAL WAFv2
    const restApi = new apigateway.RestApi(this, 'MediKioskApi', {
      restApiName: 'MediKiosk API',
      description: 'Regional REST API Gateway fronting MediKiosk internal NLB via VPC Link',
      endpointTypes: [apigateway.EndpointType.REGIONAL],
      cloudWatchRole: true,
      cloudWatchRoleRemovalPolicy: cdk.RemovalPolicy.DESTROY,
      deployOptions: {
        stageName: 'prod',
        throttlingRateLimit: wafEnabled ? 50 : 1000,
        throttlingBurstLimit: wafEnabled ? 100 : 2000,
        metricsEnabled: wafEnabled,
        tracingEnabled: true,
        loggingLevel: apigateway.MethodLoggingLevel.INFO,
        dataTraceEnabled: false,
        accessLogDestination: new apigateway.LogGroupLogDestination(accessLogGroup),
        accessLogFormat: apigateway.AccessLogFormat.jsonWithStandardFields(),
      },
    });

    const requestValidator = new apigateway.RequestValidator(this, 'ApiRequestValidator', {
      restApi,
      requestValidatorName: 'medikiosk-request-validator',
      validateRequestBody: true,
      validateRequestParameters: true,
    });

    const vpcLink = new apigateway.VpcLink(this, 'VpcLink', {
      vpcLinkName: 'medikiosk-nlb-link',
      description: 'Private VPC Link from MediKiosk REST API to internal NLB',
      targets: [props.nlb],
    });

    const nlbIntegration = new apigateway.Integration({
      type: apigateway.IntegrationType.HTTP_PROXY,
      integrationHttpMethod: 'ANY',
      uri: `http://${props.nlb.loadBalancerDnsName}/api/{proxy}`,
      options: {
        connectionType: apigateway.ConnectionType.VPC_LINK,
        vpcLink,
        timeout: cdk.Duration.seconds(29),
      },
    });

    const apiResource = restApi.root.addResource('api');

    if (props.userPool) {
      const cognitoAuthorizer = new apigateway.CognitoUserPoolsAuthorizer(
        this,
        'CognitoAuthorizer',
        {
          authorizerName: 'medikiosk-cognito-authorizer',
          cognitoUserPools: [props.userPool],
        },
      );

      const adminNlbIntegration = new apigateway.Integration({
        type: apigateway.IntegrationType.HTTP_PROXY,
        integrationHttpMethod: 'ANY',
        uri: `http://${props.nlb.loadBalancerDnsName}/api/admin/{proxy}`,
        options: {
          connectionType: apigateway.ConnectionType.VPC_LINK,
          vpcLink,
          timeout: cdk.Duration.seconds(29),
        },
      });

      const adminResource = apiResource.addResource('admin');
      adminResource.addProxy({
        defaultIntegration: adminNlbIntegration,
        anyMethod: true,
        autoConfigurePathParameter: true,
        defaultMethodOptions: {
          authorizationType: apigateway.AuthorizationType.COGNITO,
          authorizer: cognitoAuthorizer,
          requestValidator,
        },
      });
    }

    const proxyResource = apiResource.addProxy({
      defaultIntegration: nlbIntegration,
      anyMethod: true,
      autoConfigurePathParameter: true,
      defaultMethodOptions: {
        requestValidator,
      },
    });

    NagSuppressions.addResourceSuppressions(
      restApi.deploymentStage,
      [
        {
          id: 'AwsSolutions-APIG3',
          reason:
            'Regional WAFv2 WebACL association is managed in MediKioskWafStack to avoid cross-stack coupling.',
        },
      ],
      true,
    );

    NagSuppressions.addResourceSuppressions(
      proxyResource,
      [
        {
          id: 'AwsSolutions-APIG4',
          reason:
            'Public proxy forwards /api/health, guest /api/auth/kiosk-session, and community endpoints while clinician routes enforce FastAPI JWT/RBAC and /api/admin/* enforces Cognito at API Gateway.',
        },
        {
          id: 'AwsSolutions-COG4',
          reason:
            'Public proxy serves unauthenticated kiosk onboarding and health checks; /api/admin/* requires CognitoUserPoolsAuthorizer.',
        },
      ],
      true,
    );

    const cwRole = restApi.node.tryFindChild('CloudWatchRole');
    if (cwRole) {
      NagSuppressions.addResourceSuppressions(
        cwRole,
        [
          {
            id: 'AwsSolutions-IAM4',
            reason:
              'API Gateway account-level CloudWatch logging uses AWS managed policy AmazonAPIGatewayPushToCloudWatchLogs.',
          },
        ],
        true,
      );
    }

    this.restApi = restApi;
    this.restApiStageArn = restApi.deploymentStage.stageArn;

    new cdk.CfnOutput(this, 'ApiStageArn', {
      value: this.restApiStageArn,
      description: 'API Gateway prod stage ARN for Regional WAF association',
    });
    new cdk.CfnOutput(this, 'RestApiId', {
      value: restApi.restApiId,
      description: 'MediKiosk REST API ID',
    });
  }
}
