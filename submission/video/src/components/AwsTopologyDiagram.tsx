import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SPRING_SNAPPY, STUDIO_THEME } from '../theme';

type NodeSpec = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  sub1: string;
  sub2?: string;
  badge: string;
  tone: 'blue' | 'orange' | 'emerald' | 'danger' | 'navy';
};

type EdgeSpec = {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  color: string;
};

const STACK_INVENTORY = [
  { name: 'Vpc', detail: '2x NAT · FlowLogs' },
  { name: 'Secrets', detail: '4 Keys · 30d Rot' },
  { name: 'Auth', detail: 'Cognito UserPool' },
  { name: 'Database+Rotation', detail: 'Multi-AZ RDS 16' },
  { name: 'Storage', detail: 'KMS CMK + Lock' },
  { name: 'EcrBuild', detail: 'ARM64 Container' },
  { name: 'Ecs', detail: '2-AZ Fargate :4' },
  { name: 'ApiGw', detail: 'Throttle + X-Ray' },
  { name: 'Waf', detail: 'SQLi + 8KB Guard' },
  { name: 'Cdn', detail: 'CloudFront OAC' },
  { name: 'Monitoring', detail: '8 Alarms + Trail' },
] as const;

export const AwsTopologyDiagram: React.FC<{
  mode: 'before' | 'after';
  fillHeight?: boolean;
}> = ({ mode, fillHeight = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const isBefore = mode === 'before';

  // Fixed spacious 1060x262 coordinate canvas so NO label ever touches a card border!
  const nodes: NodeSpec[] = isBefore
    ? [
        {
          id: 'cf',
          x: 20,
          y: 88,
          w: 204,
          h: 98,
          title: 'Amazon CloudFront',
          sub1: '/* S3 OAC + /api/*',
          sub2: 'No WAF Association',
          badge: 'Edge CDN',
          tone: 'blue',
        },
        {
          id: 'waf',
          x: 256,
          y: 34,
          w: 222,
          h: 88,
          title: 'AWS WAFv2 WebACL',
          sub1: 'UNASSOCIATED (Bypassed)',
          sub2: 'SQLi requests pass -> 200',
          badge: 'F-03 High',
          tone: 'danger',
        },
        {
          id: 'apigw',
          x: 256,
          y: 146,
          w: 222,
          h: 92,
          title: 'API Gateway /prod',
          sub1: '1000 rps · No Cognito',
          sub2: 'Open token route exposed',
          badge: 'No Authorizer',
          tone: 'orange',
        },
        {
          id: 'ecs',
          x: 516,
          y: 84,
          w: 232,
          h: 108,
          title: 'ECS Fargate (1 Task)',
          sub1: 'Plaintext Secrets Env',
          sub2: '*FullAccess IAM Managed',
          badge: 'F-01 Critical',
          tone: 'danger',
        },
        {
          id: 'rds',
          x: 786,
          y: 34,
          w: 252,
          h: 92,
          title: 'RDS PostgreSQL 16',
          sub1: 'Single-AZ Instance',
          sub2: 'rds.force_ssl DISABLED',
          badge: 'F-04 / F-05',
          tone: 'danger',
        },
        {
          id: 's3',
          x: 786,
          y: 146,
          w: 252,
          h: 92,
          title: 'S3 + 1x NAT Gateway',
          sub1: 'Default SSE-S3 Storage',
          sub2: 'Zero Backup / Config Rules',
          badge: 'Single Point',
          tone: 'orange',
        },
      ]
    : [
        {
          id: 'cf',
          x: 20,
          y: 88,
          w: 204,
          h: 98,
          title: 'CloudFront + S3 OAC',
          sub1: 'HTTPS TLS 1.2+ Edge',
          sub2: 'SPA Rewrite (/community)',
          badge: 'Edge CDN',
          tone: 'blue',
        },
        {
          id: 'waf',
          x: 256,
          y: 34,
          w: 222,
          h: 88,
          title: 'WAFv2 + 8KB Body Guard',
          sub1: 'Common + SQLi (Blocked 403)',
          sub2: 'CW Logs Enabled (90d)',
          badge: 'Active Block',
          tone: 'emerald',
        },
        {
          id: 'apigw',
          x: 256,
          y: 146,
          w: 222,
          h: 92,
          title: 'API GW + CognitoAuth',
          sub1: '50 rps + X-Ray Tracing',
          sub2: 'Request Validator Active',
          badge: 'Zero-Trust',
          tone: 'blue',
        },
        {
          id: 'ecs',
          x: 516,
          y: 84,
          w: 232,
          h: 108,
          title: '2-AZ Fargate (:build-4)',
          sub1: 'Inline IAM (0 FullAccess)',
          sub2: 'Secrets Mgr + SQS OCR',
          badge: 'AutoScale 2..4',
          tone: 'emerald',
        },
        {
          id: 'rds',
          x: 786,
          y: 34,
          w: 252,
          h: 92,
          title: 'Multi-AZ RDS 16.13',
          sub1: 'force_ssl=1 · 30d Rotation',
          sub2: 'Perf Insights + DelProtect',
          badge: '2-AZ HA DB',
          tone: 'emerald',
        },
        {
          id: 's3',
          x: 786,
          y: 146,
          w: 252,
          h: 92,
          title: 'CMK · Audit · 2x NAT',
          sub1: 'ObjectLock + CloudTrail',
          sub2: '4 Config Rules + Backup',
          badge: '4 Rules OK',
          tone: 'emerald',
        },
      ];

  const edges: EdgeSpec[] = isBefore
    ? [
        { fromX: 224, fromY: 137, toX: 256, toY: 192, color: STUDIO_THEME.awsOrange },
        { fromX: 478, fromY: 192, toX: 516, toY: 138, color: STUDIO_THEME.danger },
        { fromX: 748, fromY: 122, toX: 786, toY: 80, color: STUDIO_THEME.danger },
        { fromX: 748, fromY: 152, toX: 786, toY: 192, color: STUDIO_THEME.awsOrange },
      ]
    : [
        { fromX: 224, fromY: 122, toX: 256, toY: 78, color: STUDIO_THEME.emerald },
        { fromX: 367, fromY: 122, toX: 367, toY: 146, color: STUDIO_THEME.emerald },
        { fromX: 478, fromY: 192, toX: 516, toY: 138, color: STUDIO_THEME.clinicalBlue },
        { fromX: 748, fromY: 122, toX: 786, toY: 80, color: STUDIO_THEME.emerald },
        { fromX: 748, fromY: 152, toX: 786, toY: 192, color: STUDIO_THEME.clinicalBlue },
      ];

  const zones = [
    { x: 12, w: 220, label: 'EDGE LAYER', bg: '#F1F5F9' },
    { x: 244, w: 246, label: 'DEFENSE & INGRESS', bg: isBefore ? '#FEF2F2' : '#EFF6FF' },
    { x: 504, w: 256, label: 'APP & ASYNC WORKER', bg: isBefore ? '#FEF2F2' : '#ECFDF5' },
    { x: 774, w: 274, label: 'PERSISTENCE & GOVERNANCE', bg: isBefore ? '#FFF7ED' : '#ECFDF5' },
  ];

  const toneStyle: Record<string, { border: string; badgeBg: string; badgeFg: string }> = {
    blue: {
      border: STUDIO_THEME.clinicalBlue,
      badgeBg: STUDIO_THEME.clinicalBlueSoft,
      badgeFg: STUDIO_THEME.clinicalBlue,
    },
    orange: {
      border: STUDIO_THEME.awsOrange,
      badgeBg: STUDIO_THEME.awsOrangeSoft,
      badgeFg: STUDIO_THEME.awsOrangeDark,
    },
    emerald: {
      border: STUDIO_THEME.emerald,
      badgeBg: STUDIO_THEME.emeraldSoft,
      badgeFg: STUDIO_THEME.emerald,
    },
    danger: {
      border: STUDIO_THEME.danger,
      badgeBg: STUDIO_THEME.dangerSoft,
      badgeFg: STUDIO_THEME.danger,
    },
    navy: {
      border: STUDIO_THEME.awsNavy,
      badgeBg: '#E2E8F0',
      badgeFg: STUDIO_THEME.awsNavy,
    },
  };

  const flowDashOffset = -(frame * 2.0) % 36;
  const packetPhase = (frame % 48) / 48;

  return (
    <div
      style={{
        background: STUDIO_THEME.bgSurface,
        border: `1px solid ${STUDIO_THEME.borderStrong}`,
        borderRadius: 16,
        padding: '10px 14px',
        boxShadow: '0 10px 26px rgba(15, 23, 42, 0.06)',
        ...(fillHeight
          ? {
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 8,
            }
          : {}),
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 6,
        }}
      >
        <span
          style={{
            fontSize: 12,
            fontWeight: 800,
            color: isBefore ? STUDIO_THEME.danger : STUDIO_THEME.emerald,
            letterSpacing: 0.45,
            textTransform: 'uppercase',
          }}
        >
          {isBefore
            ? 'Phase 1 Baseline Architecture · 10 Stacks (ap-southeast-2)'
            : 'Phase 3 V3 Hardened Architecture · 11 Stacks + Rotation (ap-southeast-2)'}
        </span>
        <span
          style={{
            fontFamily: STUDIO_THEME.fontMono,
            fontSize: 11,
            fontWeight: 700,
            color: STUDIO_THEME.textMuted,
          }}
        >
          {isBefore
            ? '1 NAT GW · Plaintext Env · *FullAccess IAM · Unbound WAF'
            : '2x NAT GW · Cognito · KMS CMKs · CloudTrail · 4 Config Rules · Backup'}
        </span>
      </div>

      <svg
        viewBox="0 0 1060 258"
        style={{
          width: '100%',
          height: fillHeight ? 248 : 228,
          display: 'block',
          flexShrink: 0,
        }}
      >
        <defs>
          <marker
            id={`arrow-${mode}`}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path
              d="M 0 1 L 10 5 L 0 9 z"
              fill={isBefore ? STUDIO_THEME.danger : STUDIO_THEME.clinicalBlue}
            />
          </marker>
        </defs>

        {/* Architectural Tier Zones */}
        {zones.map((z) => (
          <g key={z.label}>
            <rect x={z.x} y={4} width={z.w} height={248} rx={12} fill={z.bg} opacity={0.65} />
            <text
              x={z.x + 12}
              y={20}
              fontSize={10}
              fontWeight={800}
              fill={STUDIO_THEME.textMuted}
              fontFamily={STUDIO_THEME.fontSans}
              letterSpacing={0.6}
            >
              {z.label}
            </text>
          </g>
        ))}

        {/* Dashed Animated Connections + Moving Signal Packet Dots */}
        {edges.map((e, ei) => {
          const px = e.fromX + (e.toX - e.fromX) * ((packetPhase + ei * 0.2) % 1);
          const py = e.fromY + (e.toY - e.fromY) * ((packetPhase + ei * 0.2) % 1);
          return (
            <g key={ei}>
              <line
                x1={e.fromX}
                y1={e.fromY}
                x2={e.toX}
                y2={e.toY}
                stroke={e.color}
                strokeWidth={2.5}
                strokeDasharray="6 6"
                strokeDashoffset={flowDashOffset}
                markerEnd={`url(#arrow-${mode})`}
              />
              {!isBefore && <circle cx={px} cy={py} r={4.2} fill={e.color} opacity={0.9} />}
            </g>
          );
        })}

        {/* Service Nodes */}
        {nodes.map((node, idx) => {
          const st = toneStyle[node.tone];
          const appear = spring({
            frame: Math.max(0, frame - idx * 4),
            fps,
            config: SPRING_SNAPPY,
          });
          const badgeW = Math.max(88, node.badge.length * 7.6 + 18);
          return (
            <g key={node.id} opacity={appear}>
              <rect
                x={node.x}
                y={node.y}
                width={node.w}
                height={node.h}
                rx={12}
                fill="#FFFFFF"
                stroke={st.border}
                strokeWidth={2}
              />
              <rect
                x={node.x + 12}
                y={node.y - 10}
                width={badgeW}
                height={20}
                rx={10}
                fill={st.badgeBg}
                stroke={st.border}
                strokeWidth={1.2}
              />
              <text
                x={node.x + 21}
                y={node.y + 4}
                fontSize={10.5}
                fontWeight={800}
                fill={st.badgeFg}
                fontFamily={STUDIO_THEME.fontSans}
              >
                {node.badge}
              </text>
              <text
                x={node.x + 14}
                y={node.y + 32}
                fontSize={13.5}
                fontWeight={800}
                fill={STUDIO_THEME.textPrimary}
                fontFamily={STUDIO_THEME.fontSans}
              >
                {node.title}
              </text>
              <text
                x={node.x + 14}
                y={node.y + 54}
                fontSize={11.2}
                fontWeight={600}
                fill={STUDIO_THEME.textSecondary}
                fontFamily={STUDIO_THEME.fontMono}
              >
                {node.sub1}
              </text>
              {node.sub2 && (
                <text
                  x={node.x + 14}
                  y={node.y + 73}
                  fontSize={11}
                  fontWeight={600}
                  fill={isBefore && node.tone === 'danger' ? STUDIO_THEME.danger : STUDIO_THEME.textMuted}
                  fontFamily={STUDIO_THEME.fontMono}
                >
                  {node.sub2}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {!isBefore && fillHeight && (
        <div
          style={{
            background: STUDIO_THEME.bgCanvas,
            border: `1px solid ${STUDIO_THEME.borderLight}`,
            borderRadius: 12,
            padding: '9px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: 7,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span
              style={{
                fontSize: 11.5,
                fontWeight: 800,
                color: STUDIO_THEME.awsNavy,
                letterSpacing: 0.4,
                textTransform: 'uppercase',
              }}
            >
              11 + 1 Stack Inventory Strip · All CREATE / UPDATE_COMPLETE (ap-southeast-2)
            </span>
            <span
              style={{
                fontFamily: STUDIO_THEME.fontMono,
                fontSize: 11.5,
                fontWeight: 800,
                color: STUDIO_THEME.emerald,
              }}
            >
              12 / 12 ACTIVE · +SQS OCR · +AWS Backup · +4 Config Rules
            </span>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(6, 1fr)',
              gap: 6,
            }}
          >
            {STACK_INVENTORY.map((st, idx) => (
              <div
                key={st.name}
                style={{
                  background: '#FFFFFF',
                  border: `1px solid ${STUDIO_THEME.borderLight}`,
                  borderLeft: `3px solid ${idx % 2 === 0 ? STUDIO_THEME.emerald : STUDIO_THEME.clinicalBlue}`,
                  borderRadius: 8,
                  padding: '5px 8px',
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    fontSize: 11.5,
                    fontWeight: 800,
                    color: STUDIO_THEME.textPrimary,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {st.name}
                </div>
                <div
                  style={{
                    fontFamily: STUDIO_THEME.fontMono,
                    fontSize: 10.5,
                    fontWeight: 600,
                    color: STUDIO_THEME.textMuted,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {st.detail}
                </div>
              </div>
            ))}
            <div
              style={{
                background: STUDIO_THEME.emeraldSoft,
                border: `1px solid #A7F3D0`,
                borderRadius: 8,
                padding: '5px 8px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
              }}
            >
              <div style={{ fontSize: 11.5, fontWeight: 900, color: STUDIO_THEME.emerald }}>
                +Audit &amp; Backup
              </div>
              <div
                style={{
                  fontFamily: STUDIO_THEME.fontMono,
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: STUDIO_THEME.emerald,
                }}
              >
                Trail · Canary · 4x
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
