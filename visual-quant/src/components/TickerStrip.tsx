import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface TickerItem { symbol: string; price: number; change: number; currency: string; }

const ALL_SYMBOLS = [
  // 美股
  'AAPL', 'MSFT', 'GOOGL', 'NVDA', 'TSLA',
  // 沪市
  '600519.SS', '601318.SS', '600036.SS',
  // 深市
  '000001.SZ', '000651.SZ', '300750.SZ', '002594.SZ',
  // 港股
  '0700.HK', '9988.HK', '3690.HK', '1810.HK',
];

const SUPABASE_URL = 'https://zavymxqpzaavbmvyvqbk.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InphdnlteHFwemFhdmJtdnl2cWJrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk0MDc1MjQsImV4cCI6MjA4NDk4MzUyNH0.PbaAnGlo8i0ec00F35iZz5TRmfax8WlMTAX2ZjzmQ_s';

function getCurrency(symbol: string): string {
  if (symbol.endsWith('.SS') || symbol.endsWith('.SZ')) return '¥';
  if (symbol.endsWith('.HK')) return 'HK$';
  return '$';
}

export default function TickerStrip() {
  const [tickers, setTickers] = useState<TickerItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAllTickers = async () => {
      const results = await Promise.all(
        ALL_SYMBOLS.map(async (symbol) => {
          try {
            const res = await fetch(`${SUPABASE_URL}/functions/v1/stock-data`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${SUPABASE_ANON_KEY}`, 'apikey': SUPABASE_ANON_KEY },
              body: JSON.stringify({ symbol, range: '1d', interval: '1m' }),
            });
            const data = await res.json();
            if (data.data) {
              const d = data.data;
              const change = d.previousClose ? ((d.regularMarketPrice - d.previousClose) / d.previousClose) * 100 : 0;
              return { symbol, price: d.regularMarketPrice, change, currency: getCurrency(symbol) };
            }
          } catch {}
          return { symbol, price: 0, change: 0, currency: getCurrency(symbol) };
        })
      );
      setTickers(results.filter((t) => t.price > 0));
      setLoading(false);
    };
    fetchAllTickers();
    const interval = setInterval(fetchAllTickers, 60000);
    return () => clearInterval(interval);
  }, []);

  if (loading || tickers.length === 0) {
    return (
      <div className="w-full overflow-hidden bg-glass-heavy/50 backdrop-blur-sm border-y border-glass-border py-3">
        <div className="flex gap-8 px-4 text-secondary animate-pulse">Loading live market data...</div>
      </div>
    );
  }

  const duplicatedTickers = [...tickers, ...tickers];

  return (
    <div className="w-full overflow-hidden bg-glass-heavy/50 backdrop-blur-sm border-y border-glass-border py-3">
      <div className="ticker-scroll flex gap-8 whitespace-nowrap">
        {duplicatedTickers.map((t, i) => (
          <div key={`${t.symbol}-${i}`} className="flex items-center gap-3 px-4">
            <span className="font-mono font-semibold text-white">{t.symbol}</span>
            <span className="font-mono text-secondary">{t.currency}{t.price.toFixed(2)}</span>
            <span className={`flex items-center gap-1 font-mono text-sm ${t.change >= 0 ? 'text-bull' : 'text-bear'}`}>
              {t.change >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {t.change >= 0 ? '+' : ''}{t.change.toFixed(2)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
