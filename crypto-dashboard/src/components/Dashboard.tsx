import { useState, useEffect } from 'react';
import type { CoinAnalysis, Coin } from '../types';
import { getTopCoins, getOHLCData } from '../services/coingecko';
import { calculateAllIndicators, getOverallSignal } from '../utils/indicators';
import { CoinCard } from './CoinCard';
import { Chart } from './Chart';
import { IndicatorCard } from './IndicatorCard';
import { SignalBadge } from './SignalBadge';
import { RefreshCw, AlertCircle } from 'lucide-react';

export function Dashboard() {
  const [coins, setCoins] = useState<Coin[]>([]);
  const [analyses, setAnalyses] = useState<Map<string, CoinAnalysis>>(new Map());
  const [selectedCoin, setSelectedCoin] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingCoin, setLoadingCoin] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fetch top coins on mount
  useEffect(() => {
    async function fetchCoins() {
      try {
        setLoading(true);
        setError(null);
        const topCoins = await getTopCoins(20);
        setCoins(topCoins);

        // Auto-select first coin
        if (topCoins.length > 0) {
          setSelectedCoin(topCoins[0].id);
        }
      } catch (err) {
        setError('Failed to fetch coins. Please check your connection and try again.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    fetchCoins();
  }, []);

  // Fetch OHLC data when a coin is selected
  useEffect(() => {
    async function fetchAnalysis() {
      if (!selectedCoin) return;

      // Check if we already have analysis for this coin
      if (analyses.has(selectedCoin)) return;

      const coin = coins.find(c => c.id === selectedCoin);
      if (!coin) return;

      try {
        setLoadingCoin(selectedCoin);
        const ohlcData = await getOHLCData(selectedCoin, 30);

        if (ohlcData.length < 30) {
          // Not enough data
          const analysis: CoinAnalysis = {
            coin,
            ohlcData: [],
            indicators: [],
            overallSignal: 'neutral',
            bullishCount: 0,
            bearishCount: 0,
            neutralCount: 0,
          };
          setAnalyses(prev => new Map(prev).set(selectedCoin, analysis));
          return;
        }

        const indicators = calculateAllIndicators(ohlcData);
        const { signal, bullishCount, bearishCount, neutralCount } = getOverallSignal(indicators);

        const analysis: CoinAnalysis = {
          coin,
          ohlcData,
          indicators,
          overallSignal: signal,
          bullishCount,
          bearishCount,
          neutralCount,
        };

        setAnalyses(prev => new Map(prev).set(selectedCoin, analysis));
      } catch (err) {
        console.error(`Failed to fetch analysis for ${selectedCoin}:`, err);
        // Set empty analysis on error so UI doesn't hang
        const analysis: CoinAnalysis = {
          coin,
          ohlcData: [],
          indicators: [{ name: 'Error', value: 'N/A', signal: 'neutral', description: 'Failed to fetch data. Try again later.' }],
          overallSignal: 'neutral',
          bullishCount: 0,
          bearishCount: 0,
          neutralCount: 0,
        };
        setAnalyses(prev => new Map(prev).set(selectedCoin, analysis));
      } finally {
        setLoadingCoin(null);
      }
    }

    fetchAnalysis();
  }, [selectedCoin, coins, analyses]);

  const selectedAnalysis = selectedCoin ? analyses.get(selectedCoin) : null;
  const selectedCoinData = coins.find(c => c.id === selectedCoin);

  // Calculate summary stats
  const bullishCoins = Array.from(analyses.values()).filter(a => a.overallSignal === 'bullish').length;
  const bearishCoins = Array.from(analyses.values()).filter(a => a.overallSignal === 'bearish').length;

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#0f0f1a',
        color: '#e5e7eb',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Header */}
      <header
        style={{
          padding: '20px 32px',
          borderBottom: '1px solid #2d2d3d',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700 }}>
            Crypto Dashboard
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#9ca3af' }}>
            Technical analysis for top 20 cryptocurrencies
          </p>
        </div>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          {analyses.size > 0 && (
            <div style={{ fontSize: '13px' }}>
              <span style={{ color: '#10b981' }}>{bullishCoins} Bullish</span>
              <span style={{ margin: '0 8px', color: '#4b5563' }}>|</span>
              <span style={{ color: '#ef4444' }}>{bearishCoins} Bearish</span>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main style={{ display: 'flex', height: 'calc(100vh - 85px)' }}>
        {/* Coin List */}
        <aside
          style={{
            width: '360px',
            borderRight: '1px solid #2d2d3d',
            overflowY: 'auto',
            padding: '16px',
          }}
        >
          {loading ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '200px',
                color: '#9ca3af',
              }}
            >
              <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite' }} />
              <span style={{ marginLeft: '8px' }}>Loading coins...</span>
            </div>
          ) : error ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                height: '200px',
                color: '#ef4444',
                textAlign: 'center',
                padding: '20px',
              }}
            >
              <AlertCircle size={32} />
              <p style={{ marginTop: '12px' }}>{error}</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {coins.map(coin => {
                const analysis = analyses.get(coin.id);
                return (
                  <CoinCard
                    key={coin.id}
                    analysis={
                      analysis || {
                        coin,
                        ohlcData: [],
                        indicators: [],
                        overallSignal: 'neutral',
                        bullishCount: 0,
                        bearishCount: 0,
                        neutralCount: 0,
                      }
                    }
                    onClick={() => setSelectedCoin(coin.id)}
                    isSelected={selectedCoin === coin.id}
                  />
                );
              })}
            </div>
          )}
        </aside>

        {/* Detail Panel */}
        <section style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
          {loadingCoin === selectedCoin ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '400px',
                color: '#9ca3af',
              }}
            >
              <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite' }} />
              <span style={{ marginLeft: '8px' }}>
                Analyzing {selectedCoinData?.name}...
              </span>
            </div>
          ) : selectedAnalysis ? (
            <div>
              {/* Coin Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  marginBottom: '24px',
                }}
              >
                <img
                  src={selectedAnalysis.coin.image}
                  alt={selectedAnalysis.coin.name}
                  style={{ width: '48px', height: '48px', borderRadius: '50%' }}
                />
                <div style={{ flex: 1 }}>
                  <h2 style={{ margin: 0, fontSize: '20px' }}>
                    {selectedAnalysis.coin.name}
                    <span
                      style={{
                        marginLeft: '8px',
                        fontSize: '14px',
                        color: '#9ca3af',
                        textTransform: 'uppercase',
                      }}
                    >
                      {selectedAnalysis.coin.symbol}
                    </span>
                  </h2>
                  <div style={{ fontSize: '14px', color: '#9ca3af', marginTop: '4px' }}>
                    Rank #{selectedAnalysis.coin.market_cap_rank} • Market Cap: $
                    {(selectedAnalysis.coin.market_cap / 1e9).toFixed(2)}B
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <SignalBadge signal={selectedAnalysis.overallSignal} size="lg" />
                  <div style={{ marginTop: '8px', fontSize: '13px', color: '#9ca3af' }}>
                    {selectedAnalysis.bullishCount} bullish • {selectedAnalysis.bearishCount} bearish •{' '}
                    {selectedAnalysis.neutralCount} neutral
                  </div>
                </div>
              </div>

              {/* Chart */}
              {selectedAnalysis.ohlcData.length > 0 && (
                <div style={{ marginBottom: '24px' }}>
                  <Chart data={selectedAnalysis.ohlcData} symbol={selectedAnalysis.coin.symbol} />
                </div>
              )}

              {/* Indicators */}
              {selectedAnalysis.indicators.length > 0 && (
                <div>
                  <h3 style={{ fontSize: '16px', marginBottom: '16px', fontWeight: 600 }}>
                    Technical Indicators
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {selectedAnalysis.indicators.map((indicator, i) => (
                      <IndicatorCard key={i} indicator={indicator} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : selectedCoinData ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '400px',
                color: '#9ca3af',
              }}
            >
              Select a coin to view analysis
            </div>
          ) : null}
        </section>
      </main>

      {/* Global Styles */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        ::-webkit-scrollbar {
          width: 8px;
        }

        ::-webkit-scrollbar-track {
          background: #1e1e2e;
        }

        ::-webkit-scrollbar-thumb {
          background: #4b5563;
          border-radius: 4px;
        }

        ::-webkit-scrollbar-thumb:hover {
          background: #6b7280;
        }
      `}</style>
    </div>
  );
}
