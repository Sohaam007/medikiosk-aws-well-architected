import * as cdk from 'aws-cdk-lib';
import * as codebuild from 'aws-cdk-lib/aws-codebuild';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as ecr from 'aws-cdk-lib/aws-ecr';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { NagSuppressions } from 'cdk-nag';
import { Construct } from 'constructs';
import {
  AWS_ACCOUNT,
  AWS_REGION,
  EcrBuildStackOutputs,
  EcrBuildStackProps,
} from './types';

/**
 * Container image registry and remote Docker build pipeline via AWS CodeBuild.
 *
 * Enforces immutable ECR image tags, versioned/SSL-enforced S3 build source
 * storage with access logging, KMS-encrypted build artifacts, and automated
 * dependency security auditing during image builds.
 */
export class EcrBuildStack extends cdk.Stack implements EcrBuildStackOutputs {
  public readonly ecrRepository: ecr.IRepository;
  public readonly codeBuildProject: codebuild.IProject;
  public readonly sourceBucket: s3.IBucket;

  constructor(scope: Construct, id: string, props: EcrBuildStackProps) {
    super(scope, id, props);

    const repo = new ecr.Repository(this, 'MediKioskRepo', {
      repositoryName: 'medikiosk-app',
      imageScanOnPush: true,
      imageTagMutability: ecr.TagMutability.IMMUTABLE,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      emptyOnDelete: true,
      lifecycleRules: [
        {
          description: 'Keep only recent 5 images to stay within Free Tier storage',
          maxImageCount: 5,
        },
      ],
    });
    this.ecrRepository = repo;

    const importedAccessLogsBucket = props.accessLogsBucket
      ? s3.Bucket.fromBucketAttributes(this, 'EcrAccessLogsBucketRef', {
          bucketName: props.accessLogsBucket.bucketName,
          bucketRegionalDomainName: props.accessLogsBucket.bucketRegionalDomainName,
        })
      : undefined;

    const sourceBucket = new s3.Bucket(this, 'BuildSourceBucket', {
      bucketName: `medikiosk-build-source-${AWS_ACCOUNT}`,
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      versioned: true,
      ...(importedAccessLogsBucket
        ? {
            serverAccessLogsBucket: importedAccessLogsBucket,
            serverAccessLogsPrefix: 'build-source-logs/',
          }
        : {}),
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });
    if (importedAccessLogsBucket) {
      cdk.Annotations.of(sourceBucket).acknowledgeWarning(
        '@aws-cdk/aws-s3:accessLogsPolicyNotAdded',
        'AccessLogsBucket in StorageStack grants LogDelivery ACL permissions without creating a cross-stack BucketPolicy dependency.',
      );
    }
    this.sourceBucket = sourceBucket;

    const buildProject = new codebuild.Project(this, 'MediKioskBuild', {
      projectName: 'medikiosk-build',
      description:
        'Builds MediKiosk 2.0 backend Docker image and pushes immutable tag to ECR',
      source: codebuild.Source.s3({
        bucket: sourceBucket,
        path: 'source.zip',
      }),
      encryptionKey: props.dataKey,
      environment: {
        buildImage: codebuild.LinuxBuildImage.STANDARD_7_0,
        privileged: true, // Required for Docker daemon inside CodeBuild
        computeType: codebuild.ComputeType.SMALL,
      },
      environmentVariables: {
        REPOSITORY_URI: { value: repo.repositoryUri },
        AWS_DEFAULT_REGION: { value: AWS_REGION },
        AWS_ACCOUNT_ID: { value: AWS_ACCOUNT },
      },
      buildSpec: codebuild.BuildSpec.fromObject({
        version: '0.2',
        phases: {
          pre_build: {
            commands: [
              'echo Logging in to Amazon ECR...',
              'aws ecr get-login-password --region $AWS_DEFAULT_REGION | docker login --username AWS --password-stdin $AWS_ACCOUNT_ID.dkr.ecr.$AWS_DEFAULT_REGION.amazonaws.com',
              'IMAGE_TAG=${IMAGE_TAG:-build-${CODEBUILD_BUILD_NUMBER:-1}}',
              'echo "Building immutable ECR image tag: $IMAGE_TAG"',
            ],
          },
          build: {
            commands: [
              'echo Checking Dockerfile and Python dependencies...',
              'test -f Dockerfile',
              'if [ -f requirements.txt ]; then python3 -m pip install --quiet pip-audit && (pip-audit -r requirements.txt || echo "WARN: pip-audit flagged advisories"); fi',
              'echo Building MediKiosk 2.0 Docker image...',
              'docker build -t $REPOSITORY_URI:$IMAGE_TAG .',
            ],
          },
          post_build: {
            commands: [
              'echo "Pushing immutable Docker image $REPOSITORY_URI:$IMAGE_TAG to ECR..."',
              'docker push $REPOSITORY_URI:$IMAGE_TAG',
            ],
          },
        },
      }),
      vpc: props.vpc,
      subnetSelection: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      securityGroups: [props.codeBuildSecurityGroup],
      timeout: cdk.Duration.minutes(15),
    });
    this.codeBuildProject = buildProject;

    repo.grantPullPush(buildProject);
    sourceBucket.grantRead(buildProject);
    if (props.dataKey) {
      buildProject.addToRolePolicy(
        new iam.PolicyStatement({
          sid: 'UseDataKeyForBuildArtifacts',
          effect: iam.Effect.ALLOW,
          actions: [
            'kms:Decrypt',
            'kms:Encrypt',
            'kms:ReEncrypt*',
            'kms:GenerateDataKey*',
            'kms:DescribeKey',
          ],
          resources: [props.dataKey.keyArn],
        }),
      );
    }

    NagSuppressions.addResourceSuppressions(buildProject, [
      {
        id: 'AwsSolutions-CB3',
        reason:
          'Privileged mode is required by AWS CodeBuild STANDARD_7_0 to run the Docker daemon for container image builds.',
      },
    ]);
    NagSuppressions.addStackSuppressions(this, [
      {
        id: 'AwsSolutions-IAM5',
        reason:
          'CodeBuild service role requires scoped wildcards generated by ECR grantPullPush (ecr:GetAuthorizationToken), S3 bucket object reads, and KMS artifact encryption.',
      },
    ]);

    new cdk.CfnOutput(this, 'EcrRepositoryUri', {
      value: repo.repositoryUri,
      description: 'ECR repository URI for MediKiosk backend container image',
    });
    new cdk.CfnOutput(this, 'CodeBuildProjectName', {
      value: buildProject.projectName,
      description: 'CodeBuild project name to build and push MediKiosk image',
    });
    new cdk.CfnOutput(this, 'BuildSourceBucketName', {
      value: sourceBucket.bucketName,
      description: 'S3 bucket where MediKiosk2.0 source.zip is uploaded for CodeBuild',
    });
  }
}
