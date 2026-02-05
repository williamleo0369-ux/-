import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import * as echarts from 'echarts';

interface Props { symbol: string; indicators: { ma: boolean; ema: boolean; macd: boolean; rsi: boolean; boll: boolean; }; }
interface OHLC { date: string; open: number; close: number; high: number; low: number; volume: number; }
interface StockData { symbol: string; currency: string; exchange: string; regularMarketPrice: number; ohlc: OHLC[]; }

const SUPABASE_URL = 'https://zavymxqpzaavbmvyvqbk.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InphdnlteHFwemFhdmJtdnl2cWJrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk0MDc1MjQsImV4cCI6MjA4NDk4MzUyNH0.PbaAnGlo8i0ec00F35iZz5TRmfax8WlMTAX2ZjzmQ_s';

async function fetchStockData(symbol: string, range: string = '3mo'): Promise<StockData> {
  const response = await fetch(`${SUPABASE_URL}/functions/v1/stock-data`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${SUPABASE_ANON_KEY}`, 'apikey': SUPABASE_ANON_KEY },
    body: JSON.stringify({ symbol, range, interval: '1d' }),
  });
  const result = await response.json();
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

function calculateMA(data: number[], period: number): (number | null)[] {
  const result: (number | null)[] = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) { result.push(null); continue; }
    result.push(data.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0) / period);
  }
  return result;
}

function calculateEMA(data: number[], period: number): (number | null)[] {
  const k = 2 / (period + 1);
  const result: (number | null)[] = [];
  let ema = data.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) { result.push(null); continue; }
    if (i === period - 1) { result.push(ema); continue; }
    ema = data[i] * k + ema * (1 - k);
    result.push(ema);
  }
  return result;
}

function calculateMACD(closes: number[]): { macd: (number | null)[]; signal: (number | null)[]; histogram: (number | null)[] } {
  const ema12 = calculateEMA(closes, 12);
  const ema26 = calculateEMA(closes, 26);
  const macd: (number | null)[] = ema12.map((v, i) => v !== null && ema26[i] !== null ? v - ema26[i]! : null);
  const validMacd = macd.filter((v) => v !== null) as number[];
  const signalRaw = calculateEMA(validMacd, 9);
  const signal: (number | null)[] = [];
  let j = 0;
  for (let i = 0; i < macd.length; i++) {
    if (macd[i] === null) signal.push(null); else signal.push(signalRaw[j++] ?? null);
  }
  const histogram = macd.map((v, i) => v !== null && signal[i] !== null ? v - signal[i]! : null);
  return { macd, signal, histogram };
}

function calculateBollinger(closes: number[], period: number = 20): { upper: (number | null)[]; middle: (number | null)[]; lower: (number | null)[] } {
  const middle = calculateMA(closes, period);
  const upper: (number | null)[] = [], lower: (number | null)[] = [];
  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1 || middle[i] === null) { upper.push(null); lower.push(null); continue; }
    const slice = closes.slice(i - period + 1, i + 1);
    const std = Math.sqrt(slice.reduce((acc, val) => acc + Math.pow(val - middle[i]!, 2), 0) / period);
    upper.push(middle[i]! + 2 * std);
    lower.push(middle[i]! - 2 * std);
  }
  return { upper, middle, lower };
}

export default function CandlestickChart({ symbol, indicators }: Props) {
  const [data, setData] = useState<OHLC[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState<'1M' | '3M' | '6M'>('3M');
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);
  const isMounted = useRef(true);

  // Cleanup chart instance safely
  const disposeChart = useCallback(() => {
    if (chartInstance.current) {
      try {
        chartInstance.current.dispose();
      } catch (e) {
        // Ignore dispose errors
      }
      chartInstance.current = null;
    }
  }, []);

  // Mount/unmount tracking
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      disposeChart();
    };
  }, [disposeChart]);

  // Dispose chart when symbol changes
  useEffect(() => {
    return () => {
      disposeChart();
    };
  }, [symbol, disposeChart]);

  // Fetch data
  useEffect(() => {
    if (!isMounted.current) return;
    
    setLoading(true);
    setError(null);
    const range = timeframe === '1M' ? '1mo' : timeframe === '3M' ? '3mo' : '6mo';
    
    fetchStockData(symbol, range)
      .then((result) => {
        if (isMounted.current) {
          setData(result.ohlc);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted.current) {
          setError(err.message);
          setLoading(false);
        }
      });
  }, [symbol, timeframe]);

  const option = useMemo(() => {
    if (data.length === 0) return {};
    const dates = data.map((d) => d.date);
    const ohlc = data.map((d) => [d.open, d.close, d.low, d.high]);
    const volumes = data.map((d) => d.volume);
    const closes = data.map((d) => d.close);

    const series: any[] = [
      { name: 'K-Line', type: 'candlestick', data: ohlc, itemStyle: { color: '#10B981', color0: '#EF4444', borderColor: '#10B981', borderColor0: '#EF4444' }, xAxisIndex: 0, yAxisIndex: 0 },
      { name: 'Volume', type: 'bar', data: volumes.map((v, i) => ({ value: v, itemStyle: { color: ohlc[i][1] >= ohlc[i][0] ? 'rgba(16, 185, 129, 0.5)' : 'rgba(239, 68, 68, 0.5)' } })), xAxisIndex: 1, yAxisIndex: 1 },
    ];

    if (indicators.ma) {
      series.push({ name: 'MA20', type: 'line', data: calculateMA(closes, 20), smooth: true, lineStyle: { width: 1.5, color: '#F59E0B' }, showSymbol: false, xAxisIndex: 0, yAxisIndex: 0 });
      series.push({ name: 'MA50', type: 'line', data: calculateMA(closes, 50), smooth: true, lineStyle: { width: 1.5, color: '#8B5CF6' }, showSymbol: false, xAxisIndex: 0, yAxisIndex: 0 });
    }
    if (indicators.ema) {
      series.push({ name: 'EMA12', type: 'line', data: calculateEMA(closes, 12), smooth: true, lineStyle: { width: 1.5, color: '#EC4899' }, showSymbol: false, xAxisIndex: 0, yAxisIndex: 0 });
    }
    if (indicators.boll) {
      const boll = calculateBollinger(closes);
      series.push({ name: 'BOLL Upper', type: 'line', data: boll.upper, smooth: true, lineStyle: { width: 1, color: 'rgba(14, 165, 233, 0.6)' }, showSymbol: false, xAxisIndex: 0, yAxisIndex: 0 });
      series.push({ name: 'BOLL Middle', type: 'line', data: boll.middle, smooth: true, lineStyle: { width: 1, color: '#0EA5E9' }, showSymbol: false, xAxisIndex: 0, yAxisIndex: 0 });
      series.push({ name: 'BOLL Lower', type: 'line', data: boll.lower, smooth: true, lineStyle: { width: 1, color: 'rgba(14, 165, 233, 0.6)' }, showSymbol: false, xAxisIndex: 0, yAxisIndex: 0 });
    }

    const grid: any[] = [{ left: '3%', right: '3%', top: 60, height: '55%' }, { left: '3%', right: '3%', top: '72%', height: '12%' }];
    const xAxis: any[] = [{ type: 'category', data: dates, boundaryGap: true, axisLine: { lineStyle: { color: '#334155' } }, axisLabel: { color: '#94A3B8' }, gridIndex: 0 }, { type: 'category', data: dates, boundaryGap: true, gridIndex: 1, show: false }];
    const yAxis: any[] = [{ scale: true, splitLine: { lineStyle: { color: 'rgba(51, 65, 85, 0.5)' } }, axisLabel: { color: '#94A3B8' }, gridIndex: 0 }, { scale: true, gridIndex: 1, splitNumber: 2, axisLabel: { show: false }, splitLine: { show: false } }];

    if (indicators.macd) {
      const macdData = calculateMACD(closes);
      grid.push({ left: '3%', right: '3%', top: '86%', height: '10%' });
      xAxis.push({ type: 'category', data: dates, gridIndex: 2, show: false });
      yAxis.push({ scale: true, gridIndex: 2, splitNumber: 2, axisLabel: { show: false }, splitLine: { show: false } });
      series.push({ name: 'MACD', type: 'bar', data: macdData.histogram.map((v) => ({ value: v, itemStyle: { color: v && v >= 0 ? '#10B981' : '#EF4444' } })), xAxisIndex: 2, yAxisIndex: 2 });
      series.push({ name: 'DIF', type: 'line', data: macdData.macd, lineStyle: { width: 1, color: '#0EA5E9' }, showSymbol: false, xAxisIndex: 2, yAxisIndex: 2 });
      series.push({ name: 'DEA', type: 'line', data: macdData.signal, lineStyle: { width: 1, color: '#F59E0B' }, showSymbol: false, xAxisIndex: 2, yAxisIndex: 2 });
    }

    const xAxisIndices = indicators.macd ? [0, 1, 2] : [0, 1];
    return {
      backgroundColor: 'transparent',
      animation: true,
      tooltip: { trigger: 'axis', axisPointer: { type: 'cross' }, backgroundColor: 'rgba(30, 41, 59, 0.9)', borderColor: 'rgba(255, 255, 255, 0.1)', textStyle: { color: '#F8FAFC' } },
      legend: { data: series.map((s) => s.name), top: 10, textStyle: { color: '#94A3B8' }, inactiveColor: '#475569' },
      grid, xAxis, yAxis, series,
      dataZoom: [{ type: 'inside', xAxisIndex: xAxisIndices, start: 50, end: 100 }, { type: 'slider', xAxisIndex: xAxisIndices, start: 50, end: 100, height: 20, bottom: 5, borderColor: 'transparent', backgroundColor: 'rgba(51, 65, 85, 0.3)', fillerColor: 'rgba(14, 165, 233, 0.2)', handleStyle: { color: '#0EA5E9' } }],
    };
  }, [data, indicators]);

  // Initialize/update chart
  useEffect(() => {
    if (!isMounted.current || !chartRef.current || loading || Object.keys(option).length === 0) return;
    
    // Small delay to ensure DOM is ready
    const timer = setTimeout(() => {
      if (!isMounted.current || !chartRef.current) return;
      
      try {
        if (!chartInstance.current) {
          chartInstance.current = echarts.init(chartRef.current);
        }
        chartInstance.current.setOption(option, true);
      } catch (e) {
        console.warn('Chart initialization error:', e);
      }
    }, 50);
    
    return () => clearTimeout(timer);
  }, [option, loading]);

  // Resize handler
  useEffect(() => {
    const handleResize = () => {
      if (chartInstance.current && isMounted.current) {
        try {
          chartInstance.current.resize();
        } catch (e) {
          // Ignore resize errors
        }
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (loading) return <div className="glass-card p-6 h-[500px] flex items-center justify-center"><div className="text-secondary">Loading real-time data for {symbol}...</div></div>;
  if (error) return <div className="glass-card p-6 h-[500px] flex items-center justify-center"><div className="text-bear">Error: {error}</div></div>;

  return (
    <div className="glass-card p-4 relative">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">{symbol} Price Chart <span className="text-xs text-bull ml-2">LIVE</span></h3>
        <div className="flex gap-2">
          {(['1M', '3M', '6M'] as const).map((tf) => (
            <button key={tf} onClick={() => setTimeframe(tf)} className={`px-3 py-1 rounded-full text-sm transition-all ${timeframe === tf ? 'bg-primary text-white' : 'bg-glass-light text-secondary hover:text-white'}`}>{tf}</button>
          ))}
        </div>
      </div>
      <div ref={chartRef} style={{ height: '450px', width: '100%' }} />
    </div>
  );
}
