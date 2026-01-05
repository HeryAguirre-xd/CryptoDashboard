import type { CoinAnalysis } from '../types';
import { SignalBadge } from './SignalBadge';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface CoinCardProps {
  analysis: CoinAnalysis;
  onClick: () => void;
  isSelected: boolean;
}

export function CoinCard({ analysis, onClick, isSelected }: CoinCardProps) {
  const { coin, overallSignal, bullishCount, bearishCount } = analysis;
  const priceChange = coin.price_change_percentage_24h;
  const isPositive = priceChange >= 0;

  return (
    <div
      onClick={onClick}
      style={{
        backgroundColor: isSelected ? '#2d2d4d' : '#1e1e2e',
        borderRadius: '12px',
        padding: '16px',
        cursor: 'pointer',
        border: isSelected ? '2px solid #6366f1' : '2px solid transparent',
        transition: 'all 0.2s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
        <img
          src={coin.image}
          alt={coin.name}
          style={{ width: '36px', height: '36px', borderRadius: '50%' }}
        />
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600 }}>{coin.name}</div>
          <div style={{ fontSize: '12px', color: '#9ca3af', textTransform: 'uppercase' }}>
            {coin.symbol}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: 600, fontFamily: 'monospace' }}>
            ${coin.current_price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div
            style={{
              fontSize: '12px',
              color: isPositive ? '#10b981' : '#ef4444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '2px',
            }}
          >
            {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {isPositive ? '+' : ''}{priceChange.toFixed(2)}%
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <SignalBadge signal={overallSignal} />
        <div style={{ fontSize: '12px', color: '#9ca3af' }}>
          <span style={{ color: '#10b981' }}>{bullishCount}</span>
          {' / '}
          <span style={{ color: '#ef4444' }}>{bearishCount}</span>
          {' indicators'}
        </div>
      </div>
    </div>
  );
}
