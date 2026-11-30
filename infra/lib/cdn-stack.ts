import * as cdk from 'aws-cdk-lib';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { NagSuppressions } from 'cdk-nag';
import { Construct } from 'constructs';
import { AWS_REGION, CdnStackOutputs, CdnStackProps } from './types';

/**
 * CloudFront CDN stack serving the React SPA from S3 (via OAC) and routing
 * `/api/*` requests same-origin to the Regional REST API Gateway.
 *
 * Uses a CloudFront Function on the default S3 behavior for extensionless SPA
 * path rewrites rather than distribution-wide custom error responses, ensuring
 * `/api/*` 403/404 responses (including WAF blocks) remain authentic JSON errors.
 */
export class CdnStack extends cdk.Stack implements CdnStackOutputs {
  public readonly distribution: cloudfront.Distribution;

  constructor(scope: Construct, id: string, props: CdnStackProps) {
    super(scope, id, props);

    // Import bucket attributes locally so OAC binding does not mutate StorageStack's BucketPolicy (avoids cycle)
    const importedFrontendBucket = s3.Bucket.fromBucketAttributes(
      this,
      'FrontendBucketRef',
      {
        bucketName: props.frontendBucket.bucketName,
        bucketRegionalDomainName: props.frontendBucket.bucketRegionalDomainName,
      },
    );

    const importedAccessLogsBucket = props.accessLogsBucket
      ? s3.Bucket.fromBucketAttributes(this, 'AccessLogsBucketRef', {
          bucketName: props.accessLogsBucket.bucketName,
          bucketRegionalDomainName: props.accessLogsBucket.bucketRegionalDomainName,
        })
      : undefined;

    cdk.Annotations.of(this).acknowledgeWarning(
      '@aws-cdk/aws-cloudfront-origins:updateImportedBucketPolicyOac',
      'CloudFront OAC bucket policy is configured in StorageStack to avoid cross-stack dependency cycle.',
    );

    cdk.Annotations.of(this).acknowledgeWarning(
      '@aws-cdk/aws-cloudfront:minimumProtocolVersionWithoutCertificate',
      'Explicit TLS_V1_2_2021 floor is documented for future custom ACM certificate adoption; default *.cloudfront.net cert is currently used.',
    );

    const hasBackendApi = Boolean(props.restApi);
    const spaRewriteFunction = new cloudfront.Function(this, 'SpaRewriteFunction', {
      functionName: 'medikiosk-spa-rewrite',
      comment: 'Rewrite extensionless SPA paths to /index.html without affecting /api/*',
      runtime: cloudfront.FunctionRuntime.JS_2_0,
      code: cloudfront.FunctionCode.fromInline(
        [
          'function handler(event) {',
          '  var request = event.request;',
          '  var uri = request.uri;',
          "  if (uri === '/') {",
          '    return request;',
          '  }',
          "  if (uri.startsWith('/api/')) {",
          ...(hasBackendApi
            ? ['    return request;']
            : [
                '    return {',
                '      statusCode: 503,',
                "      statusDescription: 'Service Unavailable',",
                '      headers: {',
                "        'content-type': { value: 'application/json' },",
                "        'cache-control': { value: 'no-store' }",
                '      },',
                '      body: \'{"detail":"Static CloudFront showcase mode (backend stacks torn down to conserve credits)","static_demo":true}\'',
                '    };',
              ]),
          '  }',
          "  var lastSlash = uri.lastIndexOf('/');",
          '  var lastSegment = lastSlash >= 0 ? uri.slice(lastSlash + 1) : uri;',
          "  if (!lastSegment.includes('.')) {",
          "    request.uri = '/index.html';",
          '  }',
          '  return request;',
          '}',
        ].join('\n'),
      ),
    });

    const additionalBehaviors = props.restApi
      ? {
          '/api/*': {
            origin: new origins.HttpOrigin(
              `${props.restApi.restApiId}.execute-api.${AWS_REGION}.amazonaws.com`,
              {
                originPath: `/${props.restApi.deploymentStage.stageName}`,
                protocolPolicy: cloudfront.OriginProtocolPolicy.HTTPS_ONLY,
              },
            ),
            viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
            cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
            allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
            originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
          },
        }
      : undefined;

    const distribution = new cloudfront.Distribution(this, 'MediKioskCdn', {
      comment: 'MediKiosk 2.0 Healthcare Platform CDN',
      defaultRootObject: 'index.html',
      minimumProtocolVersion: cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021,
      priceClass: cloudfront.PriceClass.PRICE_CLASS_200,
      ...(importedAccessLogsBucket
        ? {
            enableLogging: true,
            logBucket: importedAccessLogsBucket,
            logFilePrefix: 'cloudfront-access-logs/',
          }
        : {}),
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(importedFrontendBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        responseHeadersPolicy: cloudfront.ResponseHeadersPolicy.SECURITY_HEADERS,
        functionAssociations: [
          {
            function: spaRewriteFunction,
            eventType: cloudfront.FunctionEventType.VIEWER_REQUEST,
          },
        ],
      },
      ...(additionalBehaviors ? { additionalBehaviors } : {}),
    });

    const nagSuppressions = [
      {
        id: 'AwsSolutions-CFR1',
        reason:
          'Public healthcare demo and Indian clinical kiosk endpoints serve users across India and Australia without geo-restriction.',
      },
      {
        id: 'AwsSolutions-CFR2',
        reason:
          'Dynamic /api/* endpoints are protected by Regional WAFv2 in ap-southeast-2 (MediKioskWafStack); static SPA assets are served read-only via OAC without duplicate CloudFront WAF spend.',
      },
      {
        id: 'AwsSolutions-CFR4',
        reason:
          'Distribution uses the CloudFront default *.cloudfront.net certificate in single-region Free Tier mode without a custom Route53 domain or us-east-1 ACM certificate.',
      },
    ];
    if (!importedAccessLogsBucket) {
      nagSuppressions.push({
        id: 'AwsSolutions-CFR3',
        reason: 'Access logging is enabled automatically when accessLogsBucket prop is provided.',
      });
    }
    NagSuppressions.addResourceSuppressions(distribution, nagSuppressions, true);

    this.distribution = distribution;

    new cdk.CfnOutput(this, 'DistributionId', {
      value: distribution.distributionId,
      description: 'CloudFront distribution ID',
    });
    new cdk.CfnOutput(this, 'DistributionDomainName', {
      value: distribution.distributionDomainName,
      description: 'CloudFront distribution domain name',
    });
    new cdk.CfnOutput(this, 'DistributionUrl', {
      value: `https://${distribution.distributionDomainName}`,
      description: 'MediKiosk HTTPS application URL',
    });
  }
}
