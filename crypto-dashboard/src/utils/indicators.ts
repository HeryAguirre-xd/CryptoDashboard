import type { OHLC, IndicatorResult } from '../types';

// Helper: Simple Moving Average
function sma(data: number[], period: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else {
      const slice = data.slice(i - period + 1, i + 1);
      result.push(slice.reduce((a, b) => a + b, 0) / period);
    }
  }
  return result;
}

// Helper: Exponential Moving Average
function ema(data: number[], period: number): number[] {
  const result: number[] = [];
  const multiplier = 2 / (period + 1);

  for (let i = 0; i < data.length; i++) {
    if (i === 0) {
      result.push(data[0]);
    } else {
      result.push((data[i] - result[i - 1]) * multiplier + result[i - 1]);
    }
  }
  return result;
}

// Helper: Standard Deviation
function stdDev(data: number[], period: number): number[] {
  const smaValues = sma(data, period);
  const result: number[] = [];

  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else {
      const slice = data.slice(i - period + 1, i + 1);
      const mean = smaValues[i];
      const squaredDiffs = slice.map(v => Math.pow(v - mean, 2));
      result.push(Math.sqrt(squaredDiffs.reduce((a, b) => a + b, 0) / period));
    }
  }
  return result;
}

// 1. RSI - Relative Strength Index
export function calculateRSI(ohlc: OHLC[], period: number = 14): IndicatorResult {
  const closes = ohlc.map(d => d.close);
  const gains: number[] = [];
  const losses: number[] = [];

  for (let i = 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    gains.push(diff > 0 ? diff : 0);
    losses.push(diff < 0 ? Math.abs(diff) : 0);
  }

  const avgGain = ema(gains, period);
  const avgLoss = ema(losses, period);

  const lastAvgGain = avgGain[avgGain.length - 1];
  const lastAvgLoss = avgLoss[avgLoss.length - 1];

  const rs = lastAvgLoss === 0 ? 100 : lastAvgGain / lastAvgLoss;
  const rsi = 100 - 100 / (1 + rs);

  let signal: 'bullish' | 'bearish' | 'neutral' = 'neutral';
  let description = '';

  if (rsi < 30) {
    signal = 'bullish';
    description = `RSI at ${rsi.toFixed(1)} indicates oversold conditions`;
  } else if (rsi > 70) {
    signal = 'bearish';
    description = `RSI at ${rsi.toFixed(1)} indicates overbought conditions`;
  } else {
    description = `RSI at ${rsi.toFixed(1)} is in neutral territory`;
  }

  return { name: 'RSI (14)', value: rsi.toFixed(1), signal, description };
}

// 2. MACD - Moving Average Convergence Divergence
export function calculateMACD(ohlc: OHLC[]): IndicatorResult {
  const closes = ohlc.map(d => d.close);
  const ema12 = ema(closes, 12);
  const ema26 = ema(closes, 26);

  const macdLine = ema12.map((v, i) => v - ema26[i]);
  const signalLine = ema(macdLine, 9);

  const lastMACD = macdLine[macdLine.length - 1];
  const lastSignal = signalLine[signalLine.length - 1];
  const histogram = lastMACD - lastSignal;

  let signal: 'bullish' | 'bearish' | 'neutral' = 'neutral';
  let description = '';

  if (lastMACD > lastSignal && histogram > 0) {
    signal = 'bullish';
    description = 'MACD above signal line with positive histogram';
  } else if (lastMACD < lastSignal && histogram < 0) {
    signal = 'bearish';
    description = 'MACD below signal line with negative histogram';
  } else {
    description = 'MACD showing mixed signals';
  }

  return { name: 'MACD', value: histogram.toFixed(4), signal, description };
}

// 3. Moving Averages (SMA 20, 50, 200)
export function calculateMA(ohlc: OHLC[]): IndicatorResult {
  const closes = ohlc.map(d => d.close);
  const currentPrice = closes[closes.length - 1];

  const sma20 = sma(closes, 20);
  const sma50 = sma(closes, 50);
  const sma200 = sma(closes, Math.min(200, closes.length));

  const lastSMA20 = sma20[sma20.length - 1];
  const lastSMA50 = sma50[sma50.length - 1];
  const lastSMA200 = sma200[sma200.length - 1];

  let bullishCount = 0;
  if (currentPrice > lastSMA20) bullishCount++;
  if (currentPrice > lastSMA50) bullishCount++;
  if (!isNaN(lastSMA200) && currentPrice > lastSMA200) bullishCount++;

  let signal: 'bullish' | 'bearish' | 'neutral' = 'neutral';
  let description = '';

  if (bullishCount >= 2) {
    signal = 'bullish';
    description = `Price above ${bullishCount}/3 key moving averages`;
  } else if (bullishCount === 0) {
    signal = 'bearish';
    description = 'Price below all key moving averages';
  } else {
    description = `Price above ${bullishCount}/3 moving averages`;
  }

  return { name: 'Moving Averages', value: `${bullishCount}/3`, signal, description };
}

// 4. Bollinger Bands
export function calculateBollingerBands(ohlc: OHLC[], period: number = 20): IndicatorResult {
  const closes = ohlc.map(d => d.close);
  const currentPrice = closes[closes.length - 1];

  const smaValues = sma(closes, period);
  const stdDevValues = stdDev(closes, period);

  const lastSMA = smaValues[smaValues.length - 1];
  const lastStdDev = stdDevValues[stdDevValues.length - 1];

  const upperBand = lastSMA + 2 * lastStdDev;
  const lowerBand = lastSMA - 2 * lastStdDev;

  const percentB = (currentPrice - lowerBand) / (upperBand - lowerBand);

  let signal: 'bullish' | 'bearish' | 'neutral' = 'neutral';
  let description = '';

  if (percentB < 0.2) {
    signal = 'bullish';
    description = 'Price near lower Bollinger Band (potential bounce)';
  } else if (percentB > 0.8) {
    signal = 'bearish';
    description = 'Price near upper Bollinger Band (potential pullback)';
  } else {
    description = 'Price within normal Bollinger Band range';
  }

  return { name: 'Bollinger Bands', value: `${(percentB * 100).toFixed(0)}%`, signal, description };
}

// 5. Stochastic Oscillator
export function calculateStochastic(ohlc: OHLC[], period: number = 14): IndicatorResult {
  const closes = ohlc.map(d => d.close);
  const highs = ohlc.map(d => d.high);
  const lows = ohlc.map(d => d.low);

  const currentClose = closes[closes.length - 1];

  const periodHighs = highs.slice(-period);
  const periodLows = lows.slice(-period);

  const highestHigh = Math.max(...periodHighs);
  const lowestLow = Math.min(...periodLows);

  const stochK = ((currentClose - lowestLow) / (highestHigh - lowestLow)) * 100;

  let signal: 'bullish' | 'bearish' | 'neutral' = 'neutral';
  let description = '';

  if (stochK < 20) {
    signal = 'bullish';
    description = `Stochastic at ${stochK.toFixed(1)} indicates oversold`;
  } else if (stochK > 80) {
    signal = 'bearish';
    description = `Stochastic at ${stochK.toFixed(1)} indicates overbought`;
  } else {
    description = `Stochastic at ${stochK.toFixed(1)} is neutral`;
  }

  return { name: 'Stochastic', value: stochK.toFixed(1), signal, description };
}

// 6. Volume Analysis
export function calculateVolumeAnalysis(ohlc: OHLC[]): IndicatorResult {
  // Use price * volatility as proxy for volume since CoinGecko OHLC doesn't include volume
  const changes = ohlc.slice(-20).map(d => Math.abs(d.close - d.open));
  const avgChange = changes.reduce((a, b) => a + b, 0) / changes.length;
  const recentChange = changes[changes.length - 1];

  const volumeRatio = recentChange / avgChange;

  // Check if recent price movement is up or down
  const lastCandle = ohlc[ohlc.length - 1];
  const priceUp = lastCandle.close > lastCandle.open;

  let signal: 'bullish' | 'bearish' | 'neutral' = 'neutral';
  let description = '';

  if (volumeRatio > 1.5 && priceUp) {
    signal = 'bullish';
    description = 'High activity on upward price movement';
  } else if (volumeRatio > 1.5 && !priceUp) {
    signal = 'bearish';
    description = 'High activity on downward price movement';
  } else {
    description = 'Normal market activity levels';
  }

  return { name: 'Volume Analysis', value: `${volumeRatio.toFixed(1)}x`, signal, description };
}

// 7. Fibonacci Retracement Levels
export function calculateFibonacci(ohlc: OHLC[]): IndicatorResult {
  const closes = ohlc.map(d => d.close);
  const highs = ohlc.map(d => d.high);
  const lows = ohlc.map(d => d.low);

  const highest = Math.max(...highs);
  const lowest = Math.min(...lows);
  const currentPrice = closes[closes.length - 1];

  const range = highest - lowest;

  // Find current position relative to Fibonacci levels
  const pricePosition = (currentPrice - lowest) / range;

  let signal: 'bullish' | 'bearish' | 'neutral' = 'neutral';
  let description = '';
  let nearestLevel = '';

  if (pricePosition < 0.382) {
    signal = 'bullish';
    nearestLevel = '38.2%';
    description = 'Price near strong Fibonacci support zone';
  } else if (pricePosition > 0.618) {
    signal = 'bearish';
    nearestLevel = '61.8%';
    description = 'Price in Fibonacci resistance zone';
  } else {
    nearestLevel = '50%';
    description = 'Price at Fibonacci midpoint';
  }

  return { name: 'Fibonacci', value: nearestLevel, signal, description };
}

// 8. Ichimoku Cloud
export function calculateIchimoku(ohlc: OHLC[]): IndicatorResult {
  const highs = ohlc.map(d => d.high);
  const lows = ohlc.map(d => d.low);
  const closes = ohlc.map(d => d.close);
  const currentPrice = closes[closes.length - 1];

  // Tenkan-sen (Conversion Line): (9-period high + 9-period low) / 2
  const tenkanPeriod = 9;
  const tenkanHigh = Math.max(...highs.slice(-tenkanPeriod));
  const tenkanLow = Math.min(...lows.slice(-tenkanPeriod));
  const tenkan = (tenkanHigh + tenkanLow) / 2;

  // Kijun-sen (Base Line): (26-period high + 26-period low) / 2
  const kijunPeriod = 26;
  const kijunHigh = Math.max(...highs.slice(-kijunPeriod));
  const kijunLow = Math.min(...lows.slice(-kijunPeriod));
  const kijun = (kijunHigh + kijunLow) / 2;

  // Senkou Span A (Leading Span A): (Tenkan + Kijun) / 2
  const spanA = (tenkan + kijun) / 2;

  // Senkou Span B (Leading Span B): (52-period high + 52-period low) / 2
  const spanBPeriod = 52;
  const spanBHigh = Math.max(...highs.slice(-spanBPeriod));
  const spanBLow = Math.min(...lows.slice(-spanBPeriod));
  const spanB = (spanBHigh + spanBLow) / 2;

  const cloudTop = Math.max(spanA, spanB);
  const cloudBottom = Math.min(spanA, spanB);

  let signal: 'bullish' | 'bearish' | 'neutral' = 'neutral';
  let description = '';

  if (currentPrice > cloudTop && tenkan > kijun) {
    signal = 'bullish';
    description = 'Price above Ichimoku cloud with bullish TK cross';
  } else if (currentPrice < cloudBottom && tenkan < kijun) {
    signal = 'bearish';
    description = 'Price below Ichimoku cloud with bearish TK cross';
  } else if (currentPrice > cloudBottom && currentPrice < cloudTop) {
    description = 'Price inside Ichimoku cloud (consolidation)';
  } else {
    description = 'Mixed Ichimoku signals';
  }

  return { name: 'Ichimoku Cloud', value: currentPrice > cloudTop ? 'Above' : currentPrice < cloudBottom ? 'Below' : 'Inside', signal, description };
}

// 9. ADX - Average Directional Index
export function calculateADX(ohlc: OHLC[], period: number = 14): IndicatorResult {
  const highs = ohlc.map(d => d.high);
  const lows = ohlc.map(d => d.low);
  const closes = ohlc.map(d => d.close);

  const tr: number[] = [];
  const plusDM: number[] = [];
  const minusDM: number[] = [];

  for (let i = 1; i < ohlc.length; i++) {
    const highDiff = highs[i] - highs[i - 1];
    const lowDiff = lows[i - 1] - lows[i];

    tr.push(Math.max(
      highs[i] - lows[i],
      Math.abs(highs[i] - closes[i - 1]),
      Math.abs(lows[i] - closes[i - 1])
    ));

    plusDM.push(highDiff > lowDiff && highDiff > 0 ? highDiff : 0);
    minusDM.push(lowDiff > highDiff && lowDiff > 0 ? lowDiff : 0);
  }

  const smoothedTR = ema(tr, period);
  const smoothedPlusDM = ema(plusDM, period);
  const smoothedMinusDM = ema(minusDM, period);

  const plusDI = smoothedPlusDM.map((v, i) => (v / smoothedTR[i]) * 100);
  const minusDI = smoothedMinusDM.map((v, i) => (v / smoothedTR[i]) * 100);

  const dx = plusDI.map((v, i) => {
    const sum = v + minusDI[i];
    return sum === 0 ? 0 : (Math.abs(v - minusDI[i]) / sum) * 100;
  });

  const adx = ema(dx, period);
  const lastADX = adx[adx.length - 1];
  const lastPlusDI = plusDI[plusDI.length - 1];
  const lastMinusDI = minusDI[minusDI.length - 1];

  let signal: 'bullish' | 'bearish' | 'neutral' = 'neutral';
  let description = '';

  if (lastADX > 25 && lastPlusDI > lastMinusDI) {
    signal = 'bullish';
    description = `Strong uptrend (ADX: ${lastADX.toFixed(0)}, +DI > -DI)`;
  } else if (lastADX > 25 && lastMinusDI > lastPlusDI) {
    signal = 'bearish';
    description = `Strong downtrend (ADX: ${lastADX.toFixed(0)}, -DI > +DI)`;
  } else {
    description = `Weak trend (ADX: ${lastADX.toFixed(0)})`;
  }

  return { name: 'ADX', value: lastADX.toFixed(0), signal, description };
}

// 10. OBV - On Balance Volume (using price change as proxy)
export function calculateOBV(ohlc: OHLC[]): IndicatorResult {
  const closes = ohlc.map(d => d.close);

  // Using price changes as volume proxy
  let obv = 0;
  const obvValues: number[] = [0];

  for (let i = 1; i < closes.length; i++) {
    const priceChange = closes[i] - closes[i - 1];
    const volumeProxy = Math.abs(priceChange);

    if (priceChange > 0) {
      obv += volumeProxy;
    } else if (priceChange < 0) {
      obv -= volumeProxy;
    }
    obvValues.push(obv);
  }

  // Check OBV trend over last 10 periods
  const recentOBV = obvValues.slice(-10);
  const lastOBV = recentOBV[recentOBV.length - 1];

  // Also check price trend
  const recentCloses = closes.slice(-10);
  const priceUp = recentCloses[recentCloses.length - 1] > recentCloses[0];
  const obvUp = lastOBV > recentOBV[0];

  let signal: 'bullish' | 'bearish' | 'neutral' = 'neutral';
  let description = '';

  if (obvUp && priceUp) {
    signal = 'bullish';
    description = 'OBV confirming upward price trend';
  } else if (!obvUp && !priceUp) {
    signal = 'bearish';
    description = 'OBV confirming downward price trend';
  } else if (obvUp && !priceUp) {
    signal = 'bullish';
    description = 'OBV diverging bullishly from price';
  } else {
    signal = 'bearish';
    description = 'OBV diverging bearishly from price';
  }

  return { name: 'OBV', value: obvUp ? 'Rising' : 'Falling', signal, description };
}

// Main function to calculate all indicators
export function calculateAllIndicators(ohlc: OHLC[]): IndicatorResult[] {
  if (ohlc.length < 30) {
    return [{ name: 'Error', value: 'N/A', signal: 'neutral', description: 'Insufficient data for analysis' }];
  }

  return [
    calculateRSI(ohlc),
    calculateMACD(ohlc),
    calculateMA(ohlc),
    calculateBollingerBands(ohlc),
    calculateStochastic(ohlc),
    calculateVolumeAnalysis(ohlc),
    calculateFibonacci(ohlc),
    calculateIchimoku(ohlc),
    calculateADX(ohlc),
    calculateOBV(ohlc),
  ];
}

// Determine overall signal using simple majority
export function getOverallSignal(indicators: IndicatorResult[]): {
  signal: 'bullish' | 'bearish' | 'neutral';
  bullishCount: number;
  bearishCount: number;
  neutralCount: number;
} {
  let bullishCount = 0;
  let bearishCount = 0;
  let neutralCount = 0;

  indicators.forEach(ind => {
    if (ind.signal === 'bullish') bullishCount++;
    else if (ind.signal === 'bearish') bearishCount++;
    else neutralCount++;
  });

  let signal: 'bullish' | 'bearish' | 'neutral' = 'neutral';
  if (bullishCount > bearishCount && bullishCount > neutralCount) {
    signal = 'bullish';
  } else if (bearishCount > bullishCount && bearishCount > neutralCount) {
    signal = 'bearish';
  }

  return { signal, bullishCount, bearishCount, neutralCount };
}
