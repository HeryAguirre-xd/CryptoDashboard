import { useEffect, useRef } from 'react';
import { createChart, CandlestickSeries, LineSeries } from 'lightweight-charts';
import type { IChartApi, CandlestickData, Time } from 'lightweight-charts';
import type { OHLC } from '../types';

interface ChartProps {
  data: OHLC[];
  symbol: string;
}

export function Chart({ data, symbol }: ChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  useEffect(() => {
    if (!chartContainerRef.current || data.length === 0) return;

    // Create chart
    const chart = createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth,
      height: 400,
      layout: {
        background: { color: '#1e1e2e' },
        textColor: '#d1d5db',
      },
      grid: {
        vertLines: { color: '#2d2d3d' },
        horzLines: { color: '#2d2d3d' },
      },
      crosshair: {
        mode: 1,
      },
      rightPriceScale: {
        borderColor: '#2d2d3d',
      },
      timeScale: {
        borderColor: '#2d2d3d',
        timeVisible: true,
      },
    });

    chartRef.current = chart;

    // Add candlestick series
    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#10b981',
      downColor: '#ef4444',
      borderDownColor: '#ef4444',
      borderUpColor: '#10b981',
      wickDownColor: '#ef4444',
      wickUpColor: '#10b981',
    });

    // Format data for the chart
    const chartData: CandlestickData<Time>[] = data.map(d => ({
      time: d.time as Time,
      open: d.open,
      high: d.high,
      low: d.low,
      close: d.close,
    }));

    candlestickSeries.setData(chartData);

    // Add SMA 20 line
    const closes = data.map(d => d.close);
    const sma20Data: { time: Time; value: number }[] = [];
    for (let i = 19; i < data.length; i++) {
      const slice = closes.slice(i - 19, i + 1);
      const avg = slice.reduce((a, b) => a + b, 0) / 20;
      sma20Data.push({ time: data[i].time as Time, value: avg });
    }

    const sma20Series = chart.addSeries(LineSeries, {
      color: '#3b82f6',
      lineWidth: 1,
    });
    sma20Series.setData(sma20Data);

    // Add SMA 50 line
    const sma50Data: { time: Time; value: number }[] = [];
    for (let i = 49; i < data.length; i++) {
      const slice = closes.slice(i - 49, i + 1);
      const avg = slice.reduce((a, b) => a + b, 0) / 50;
      sma50Data.push({ time: data[i].time as Time, value: avg });
    }

    const sma50Series = chart.addSeries(LineSeries, {
      color: '#f59e0b',
      lineWidth: 1,
    });
    sma50Series.setData(sma50Data);

    // Fit content
    chart.timeScale().fitContent();

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({ width: chartContainerRef.current.clientWidth });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, [data]);

  return (
    <div>
      <div
        style={{
          padding: '12px 16px',
          backgroundColor: '#1e1e2e',
          borderRadius: '8px 8px 0 0',
          borderBottom: '1px solid #2d2d3d',
        }}
      >
        <span style={{ fontWeight: 600 }}>{symbol.toUpperCase()}/USD</span>
        <span style={{ marginLeft: '12px', fontSize: '12px', color: '#9ca3af' }}>
          Daily Chart
        </span>
        <span style={{ marginLeft: '16px', fontSize: '11px' }}>
          <span style={{ color: '#3b82f6' }}>● SMA 20</span>
          <span style={{ marginLeft: '8px', color: '#f59e0b' }}>● SMA 50</span>
        </span>
      </div>
      <div
        ref={chartContainerRef}
        style={{
          backgroundColor: '#1e1e2e',
          borderRadius: '0 0 8px 8px',
        }}
      />
    </div>
  );
}
