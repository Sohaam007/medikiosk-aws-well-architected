export const STUDIO_THEME = {
  bgCanvas: '#F8FAFC',
  bgSurface: '#FFFFFF',
  bgSubtle: '#F1F5F9',
  bgCardTint: '#EFF6FF',
  borderLight: '#E2E8F0',
  borderStrong: '#CBD5E1',
  textPrimary: '#0F172A',
  textSecondary: '#334155',
  textMuted: '#64748B',
  obsidian: '#0B1220',
  obsidianPanel: '#111A2E',
  obsidianBorder: '#1E293B',
  awsOrange: '#FF9900',
  awsOrangeDark: '#B45309',
  awsOrangeSoft: '#FFF7ED',
  awsNavy: '#232F3E',
  clinicalBlue: '#0284C7',
  clinicalBlueSoft: '#E0F2FE',
  emerald: '#059669',
  emeraldSoft: '#ECFDF5',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  indigo: '#4F46E5',
  indigoSoft: '#EEF2FF',
  fontSans:
    'Inter, "Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif',
  fontMono:
    '"JetBrains Mono", "Cascadia Code", Consolas, "Courier New", monospace',
} as const;

export const SPRING_SNAPPY = { damping: 16, stiffness: 135, mass: 0.7 } as const;
export const SPRING_GENTLE = { damping: 20, stiffness: 95, mass: 0.85 } as const;
