import { useState, useEffect, useRef } from 'react';
import ParticleBackground from './components/ParticleBackground';
import StockSearch from './components/StockSearch';
import CandlestickChart from './components/CandlestickChart';
import IndicatorPanel from './components/IndicatorPanel';
import TickerStrip from './components/TickerStrip';
import StockDetails from './components/StockDetails';
import { LineChart, Zap, Brain, Shield, X } from 'lucide-react';

type MarketType = 'ALL' | 'US' | 'SH' | 'SZ' | 'HK';

const MARKETS: { key: MarketType; label: string; flag: string }[] = [
  { key: 'ALL', label: '全部', flag: '🌐' },
  { key: 'US', label: '美股', flag: '🇺🇸' },
  { key: 'SH', label: '沪市', flag: '🇨🇳' },
  { key: 'SZ', label: '深市', flag: '🇨🇳' },
  { key: 'HK', label: '港股', flag: '🇭🇰' },
];

function App() {
  const [symbol, setSymbol] = useState<string | null>(null);
  const [market, setMarket] = useState<MarketType>('ALL');
  const [indicators, setIndicators] = useState({ ma: true, ema: false, macd: true, rsi: false, boll: false });
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const [activeFeature, setActiveFeature] = useState<number | null>(null);
  const dashboardRef = useRef<HTMLDivElement>(null);

  const toggleIndicator = (key: keyof typeof indicators) => {
    setIndicators((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    const elements = document.querySelectorAll('[data-animate]');
    if (elements.length === 0) return;
    
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.target.id) {
            setVisibleSections((prev) => new Set(prev).add(entry.target.id));
          }
        });
      },
      { threshold: 0.1 }
    );
    
    elements.forEach((el) => observer.observe(el));
    
    return () => {
      observer.disconnect();
    };
  }, []);

  const features = [
    { icon: LineChart, title: 'Real-time Analytics', desc: 'Live market data with millisecond updates', detail: 'Access real-time stock prices, volume data, and market movements powered by Yahoo Finance API. Track multiple stocks simultaneously with our live ticker strip.', action: 'Try with AAPL', symbol: 'AAPL' },
    { icon: Brain, title: 'Deep Quant Analysis', desc: 'Advanced indicators: MA, MACD, RSI, Bollinger', detail: 'Professional-grade technical analysis tools including Moving Averages (MA20, MA50), MACD with Signal Line, RSI oscillator, and Bollinger Bands for comprehensive market analysis.', action: '查看茅台', symbol: '600519.SS' },
    { icon: Zap, title: 'Lightning Fast', desc: 'Optimized performance for instant insights', detail: 'Built with React and ECharts for smooth, responsive charting. Data updates in real-time without page refreshes. Optimized rendering for complex candlestick visualizations.', action: '查看腾讯', symbol: '0700.HK' },
    { icon: Shield, title: 'Secure & Reliable', desc: 'Enterprise-grade data protection', detail: 'Powered by Supabase Edge Functions for secure API proxying. All data transmissions are encrypted. No personal data collection - purely educational stock analysis.', action: 'Try with MSFT', symbol: 'MSFT' },
  ];

  return (
    <div className="min-h-screen relative">
      <ParticleBackground />
      {!symbol ? (
        <div className="min-h-screen flex flex-col">
          <header className="p-6 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <LineChart className="w-8 h-8 text-primary" />
              <span className="text-xl font-bold">Visual Quant</span>
            </div>
          </header>
          <TickerStrip />
          <main className="flex-1 flex flex-col items-center justify-center px-6 py-16">
            <div className="text-center mb-12 animate-fadeInUp">
              <h1 className="text-5xl md:text-6xl font-bold mb-4 bg-gradient-to-r from-white via-primary to-primary-hover bg-clip-text text-transparent">
                Visual Quant
              </h1>
              <p className="text-xl text-secondary max-w-xl mx-auto">
                专业股票分析平台，支持美股、A股、港股实时数据与量化指标
              </p>
            </div>
            
            {/* Market Tabs */}
            <div className="flex gap-2 mb-6 animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
              {MARKETS.map((m) => (
                <button
                  key={m.key}
                  onClick={() => setMarket(m.key)}
                  className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                    market === m.key
                      ? 'bg-primary text-white shadow-glow'
                      : 'glass-light text-secondary hover:text-white hover:bg-glass-light'
                  }`}
                >
                  <span className="mr-1">{m.flag}</span>
                  {m.label}
                </button>
              ))}
            </div>
            
            <div className="w-full max-w-2xl animate-fadeInUp" style={{ animationDelay: '0.2s' }}>
              <StockSearch onSelect={setSymbol} market={market} />
            </div>
            <div className="mt-24 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl w-full">
              {features.map(({ icon: Icon, title, desc }, i) => (
                <button
                  key={title}
                  id={`feature-${i}`}
                  data-animate
                  onClick={() => setActiveFeature(i)}
                  className={`glass-light p-6 text-left cursor-pointer group transition-all duration-300 hover:-translate-y-2 hover:shadow-glow hover:border-primary/50 ${visibleSections.has(`feature-${i}`) ? 'animate-fadeInUp' : 'opacity-0'}`}
                  style={{ animationDelay: `${0.3 + i * 0.1}s` }}
                >
                  <Icon className="w-10 h-10 text-primary mb-4 group-hover:scale-110 transition-transform" />
                  <h3 className="text-lg font-semibold mb-2 group-hover:text-primary transition-colors">{title}</h3>
                  <p className="text-secondary text-sm">{desc}</p>
                  <div className="mt-3 text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity">Click to learn more</div>
                </button>
              ))}
            </div>
            {activeFeature !== null && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setActiveFeature(null)}>
                <div className="glass-card p-8 max-w-lg w-full relative animate-fadeInUp" onClick={(e) => e.stopPropagation()}>
                  <button onClick={() => setActiveFeature(null)} className="absolute top-4 right-4 text-secondary hover:text-white transition-colors">
                    <X className="w-6 h-6" />
                  </button>
                  {(() => { const f = features[activeFeature]; const Icon = f.icon; return (
                    <>
                      <Icon className="w-12 h-12 text-primary mb-4" />
                      <h2 className="text-2xl font-bold mb-3">{f.title}</h2>
                      <p className="text-secondary mb-6">{f.detail}</p>
                      <button onClick={() => { setSymbol(f.symbol); setActiveFeature(null); }} className="w-full py-3 bg-primary hover:bg-primary-hover text-white rounded-xl font-semibold transition-colors">
                        {f.action}
                      </button>
                    </>
                  ); })()}
                </div>
              </div>
            )}
          </main>
          <footer className="text-center py-6 text-muted text-sm border-t border-glass-border">
            <p>Visual Quant - Stock Data for Educational Purposes Only</p>
            <p className="mt-1">Data provided by simulated market feed. Not financial advice.</p>
          </footer>
        </div>
      ) : (
        <div ref={dashboardRef} className="min-h-screen">
          <header className="p-4 flex items-center justify-between border-b border-glass-border bg-glass-heavy/50 backdrop-blur-sm sticky top-0 z-40">
            <div className="flex items-center gap-4">
              <button onClick={() => setSymbol(null)} className="flex items-center gap-2 hover:text-primary transition-colors">
                <LineChart className="w-6 h-6 text-primary" />
                <span className="font-bold">Visual Quant</span>
              </button>
            </div>
            <div className="w-96">
              <StockSearch onSelect={setSymbol} market="ALL" />
            </div>
          </header>
          <TickerStrip />
          <main className="p-6">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <div className="lg:col-span-3 space-y-6">
                <div id="chart" data-animate className={visibleSections.has('chart') ? 'animate-fadeInUp' : ''}>
                  <CandlestickChart symbol={symbol} indicators={indicators} />
                </div>
              </div>
              <div className="space-y-6">
                <div id="details" data-animate className={visibleSections.has('details') ? 'animate-fadeInUp' : ''} style={{ animationDelay: '0.1s' }}>
                  <StockDetails symbol={symbol} />
                </div>
                <div id="indicators" data-animate className={visibleSections.has('indicators') ? 'animate-fadeInUp' : ''} style={{ animationDelay: '0.2s' }}>
                  <IndicatorPanel indicators={indicators} onToggle={toggleIndicator} />
                </div>
              </div>
            </div>
          </main>
        </div>
      )}
    </div>
  );
}

export default App;
