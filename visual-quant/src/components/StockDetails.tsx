import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, BarChart2, Clock } from 'lucide-react';

interface Props { symbol: string; }
interface StockInfo { price: number; change: number; changePercent: number; open: number; high: number; low: number; volume: number; week52High: number; week52Low: number; currency: string; }

const SUPABASE_URL = 'https://zavymxqpzaavbmvyvqbk.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InphdnlteHFwemFhdmJtdnl2cWJrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk0MDc1MjQsImV4cCI6MjA4NDk4MzUyNH0.PbaAnGlo8i0ec00F35iZz5TRmfax8WlMTAX2ZjzmQ_s';

function formatVolume(v: number): string {
  if (v >= 1e9) return (v / 1e9).toFixed(2) + 'B';
  if (v >= 1e6) return (v / 1e6).toFixed(2) + 'M';
  if (v >= 1e3) return (v / 1e3).toFixed(2) + 'K';
  return v.toString();
}

function getCurrencyInfo(symbol: string): { symbol: string; code: string } {
  if (symbol.endsWith('.SS') || symbol.endsWith('.SZ')) return { symbol: '¥', code: 'CNY' };
  if (symbol.endsWith('.HK')) return { symbol: 'HK$', code: 'HKD' };
  return { symbol: '$', code: 'USD' };
}

function getMarketLabel(symbol: string): string {
  if (symbol.endsWith('.SS')) return '上海证券交易所';
  if (symbol.endsWith('.SZ')) return '深圳证券交易所';
  if (symbol.endsWith('.HK')) return '香港交易所';
  return 'US Market';
}

export default function StockDetails({ symbol }: Props) {
  const [data, setData] = useState<StockInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState(false);

  const currencyInfo = getCurrencyInfo(symbol);

  useEffect(() => {
    setLoading(true);
    fetch(`${SUPABASE_URL}/functions/v1/stock-data`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${SUPABASE_ANON_KEY}`, 'apikey': SUPABASE_ANON_KEY },
      body: JSON.stringify({ symbol, range: '1mo', interval: '1d' }),
    })
      .then((res) => res.json())
      .then((result) => {
        if (result.data) {
          const d = result.data;
          const change = d.regularMarketPrice - (d.previousClose || d.regularMarketPrice);
          const changePercent = d.previousClose ? (change / d.previousClose) * 100 : 0;
          setData({
            price: d.regularMarketPrice,
            change,
            changePercent,
            open: d.regularMarketOpen || d.ohlc?.[d.ohlc.length - 1]?.open || 0,
            high: d.regularMarketDayHigh || 0,
            low: d.regularMarketDayLow || 0,
            volume: d.regularMarketVolume || 0,
            week52High: d.fiftyTwoWeekHigh || 0,
            week52Low: d.fiftyTwoWeekLow || 0,
            currency: currencyInfo.symbol,
          });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [symbol]);

  useEffect(() => {
    if (!data) return;
    const interval = setInterval(() => {
      fetch(`${SUPABASE_URL}/functions/v1/stock-data`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${SUPABASE_ANON_KEY}`, 'apikey': SUPABASE_ANON_KEY },
        body: JSON.stringify({ symbol, range: '1d', interval: '1m' }),
      })
        .then((res) => res.json())
        .then((result) => {
          if (result.data) {
            const d = result.data;
            const change = d.regularMarketPrice - (d.previousClose || d.regularMarketPrice);
            const changePercent = d.previousClose ? (change / d.previousClose) * 100 : 0;
            setData((prev) => prev ? { ...prev, price: d.regularMarketPrice, change, changePercent, high: d.regularMarketDayHigh || prev.high, low: d.regularMarketDayLow || prev.low, volume: d.regularMarketVolume || prev.volume } : prev);
            setFlash(true);
            setTimeout(() => setFlash(false), 300);
          }
        });
    }, 30000);
    return () => clearInterval(interval);
  }, [symbol, data]);

  if (loading) return <div className="glass-card p-4 h-64 flex items-center justify-center"><div className="text-secondary">Loading...</div></div>;
  if (!data) return null;

  const isPositive = data.change >= 0;
  const cs = currencyInfo.symbol;

  return (
    <div className="glass-card p-4 space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold">{symbol}</h2>
          <p className="text-secondary text-sm flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-bull animate-pulse"></span> 
            {getMarketLabel(symbol)} · {currencyInfo.code}
          </p>
        </div>
        <div className="text-right">
          <div className={`text-3xl font-bold font-mono transition-all duration-300 ${flash ? (isPositive ? 'text-bull' : 'text-bear') : 'text-white'}`}>{cs}{data.price.toFixed(2)}</div>
          <div className={`flex items-center justify-end gap-1 ${isPositive ? 'text-bull' : 'text-bear'}`}>
            {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
            <span className="font-mono">{isPositive ? '+' : ''}{data.change.toFixed(2)} ({isPositive ? '+' : ''}{data.changePercent.toFixed(2)}%)</span>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm">
        {[
          { icon: Clock, label: '开盘', value: `${cs}${data.open.toFixed(2)}` },
          { icon: TrendingUp, label: '最高', value: `${cs}${data.high.toFixed(2)}`, color: 'text-bull' },
          { icon: TrendingDown, label: '最低', value: `${cs}${data.low.toFixed(2)}`, color: 'text-bear' },
          { icon: BarChart2, label: '成交量', value: formatVolume(data.volume) },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="glass-light p-3 flex items-center gap-2">
            <Icon className="w-4 h-4 text-primary" />
            <div><div className="text-muted text-xs">{label}</div><div className={`font-mono ${color || 'text-white'}`}>{value}</div></div>
          </div>
        ))}
      </div>
      <div className="pt-2 border-t border-glass-border">
        <div className="text-xs text-muted mb-2">52周范围</div>
        <div className="relative h-2 bg-glass-light rounded-full overflow-hidden">
          <div className="absolute h-full bg-gradient-to-r from-bear via-primary to-bull" style={{ left: '0%', right: '0%' }} />
          <div className="absolute w-2 h-2 bg-white rounded-full top-0 shadow-glow" style={{ left: `${Math.max(0, Math.min(100, ((data.price - data.week52Low) / (data.week52High - data.week52Low)) * 100))}%`, transform: 'translateX(-50%)' }} />
        </div>
        <div className="flex justify-between text-xs text-secondary mt-1"><span>{cs}{data.week52Low.toFixed(2)}</span><span>{cs}{data.week52High.toFixed(2)}</span></div>
      </div>
    </div>
  );
}
