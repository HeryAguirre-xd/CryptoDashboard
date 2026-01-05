interface SignalBadgeProps {
  signal: 'bullish' | 'bearish' | 'neutral';
  size?: 'sm' | 'md' | 'lg';
}

export function SignalBadge({ signal, size = 'md' }: SignalBadgeProps) {
  const colors = {
    bullish: { bg: '#10b981', text: '#fff' },
    bearish: { bg: '#ef4444', text: '#fff' },
    neutral: { bg: '#6b7280', text: '#fff' },
  };

  const sizes = {
    sm: { padding: '2px 8px', fontSize: '11px' },
    md: { padding: '4px 12px', fontSize: '13px' },
    lg: { padding: '6px 16px', fontSize: '15px' },
  };

  const labels = {
    bullish: 'BULLISH',
    bearish: 'BEARISH',
    neutral: 'NEUTRAL',
  };

  return (
    <span
      style={{
        backgroundColor: colors[signal].bg,
        color: colors[signal].text,
        ...sizes[size],
        borderRadius: '4px',
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
      }}
    >
      {labels[signal]}
    </span>
  );
}
