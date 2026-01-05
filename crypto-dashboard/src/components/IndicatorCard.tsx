import type { IndicatorResult } from '../types';
import { SignalBadge } from './SignalBadge';

interface IndicatorCardProps {
  indicator: IndicatorResult;
}

export function IndicatorCard({ indicator }: IndicatorCardProps) {
  return (
    <div
      style={{
        backgroundColor: '#1e1e2e',
        borderRadius: '8px',
        padding: '12px 16px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderLeft: `3px solid ${
          indicator.signal === 'bullish'
            ? '#10b981'
            : indicator.signal === 'bearish'
            ? '#ef4444'
            : '#6b7280'
        }`,
      }}
    >
      <div>
        <div style={{ fontWeight: 600, marginBottom: '4px' }}>{indicator.name}</div>
        <div style={{ fontSize: '12px', color: '#9ca3af' }}>{indicator.description}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <span style={{ fontFamily: 'monospace', fontSize: '14px' }}>{indicator.value}</span>
        <SignalBadge signal={indicator.signal} size="sm" />
      </div>
    </div>
  );
}
