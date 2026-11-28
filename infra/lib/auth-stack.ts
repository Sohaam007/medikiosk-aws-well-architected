import * as cdk from 'aws-cdk-lib';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import { NagSuppressions } from 'cdk-nag';
import { Construct } from 'constructs';
import { AuthStackOutputs, AuthStackProps } from './types';

function readEnvironment(scope: Construct): string {
  const raw: unknown = scope.node.tryGetContext('environment');
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim().toLowerCase() : 'dev';
}

/**
 * Central Amazon Cognito Identity Provider stack for MediKiosk 2.0.
 *
 * Provisions a Free-Tier-eligible Cognito User Pool (Essentials feature plan),
 * clinician and patient groups, and a public SPA/API client whose JWKS/Pool ID
 * can be validated by both API Gateway and FastAPI.
 */
export class AuthStack extends cdk.Stack implements AuthStackOutputs {
  public readonly userPool: cognito.IUserPool;
  public readonly userPoolClient: cognito.IUserPoolClient;

  constructor(scope: Construct, id: string, props?: AuthStackProps) {
    super(scope, id, props);

    const isProd = readEnvironment(this) === 'prod';

    const userPool = new cognito.UserPool(this, 'MediKioskUserPool', {
      userPoolName: 'medikiosk-users',
      featurePlan: cognito.FeaturePlan.ESSENTIALS,
      selfSignUpEnabled: false,
      signInAliases: { email: true },
      autoVerify: { email: true },
      standardAttributes: {
        email: { required: true, mutable: true },
        fullname: { required: false, mutable: true },
      },
      passwordPolicy: {
        minLength: 12,
        requireLowercase: true,
        requireUppercase: true,
        requireDigits: true,
        requireSymbols: true,
        tempPasswordValidity: cdk.Duration.days(3),
      },
      mfa: cognito.Mfa.OPTIONAL,
      mfaSecondFactor: {
        sms: false,
        otp: true,
      },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      deletionProtection: false,
      removalPolicy: isProd ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY,
    });

    new cognito.CfnUserPoolGroup(this, 'ClinicianGroup', {
      userPoolId: userPool.userPoolId,
      groupName: 'Clinician',
      description: 'Verified hospital clinicians accessing triage queue and clinical summaries',
      precedence: 1,
    });

    new cognito.CfnUserPoolGroup(this, 'PatientGroup', {
      userPoolId: userPool.userPoolId,
      groupName: 'Patient',
      description: 'Patients accessing portable medical records and verified hospital insights',
      precedence: 10,
    });

    const userPoolClient = userPool.addClient('MediKioskWebClient', {
      userPoolClientName: 'medikiosk-web-client',
      generateSecret: false,
      preventUserExistenceErrors: true,
      enableTokenRevocation: true,
      authFlows: {
        userSrp: true,
        userPassword: true,
        adminUserPassword: true,
      },
      accessTokenValidity: cdk.Duration.hours(1),
      idTokenValidity: cdk.Duration.hours(1),
      refreshTokenValidity: cdk.Duration.days(30),
    });

    NagSuppressions.addResourceSuppressions(userPool, [
      {
        id: 'AwsSolutions-COG2',
        reason:
          'MFA is configured as OPTIONAL (TOTP) rather than REQUIRED so kiosk/sandbox workflows avoid SMS spend while supporting TOTP enrollment for clinicians.',
      },
      {
        id: 'AwsSolutions-COG3',
        reason:
          'UserPool uses Cognito ESSENTIALS plan (without Plus-tier AdvancedSecurityMode) to stay within the Free Tier (10,000 MAUs) under the FREE AWS account plan.',
      },
    ]);

    this.userPool = userPool;
    this.userPoolClient = userPoolClient;

    new cdk.CfnOutput(this, 'UserPoolId', {
      value: userPool.userPoolId,
      description: 'Cognito User Pool ID for MediKiosk clinicians and patients',
    });
    new cdk.CfnOutput(this, 'UserPoolClientId', {
      value: userPoolClient.userPoolClientId,
      description: 'Cognito App Client ID (public SPA/CLI client)',
    });
    new cdk.CfnOutput(this, 'UserPoolProviderUrl', {
      value: userPool.userPoolProviderUrl,
      description: 'Cognito OIDC/JWKS issuer URL',
    });
  }
}
