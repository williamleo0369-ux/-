import { Activity, BarChart3, TrendingUp, Waves, Layers } from 'lucide-react';

interface Props {
  indicators: { ma: boolean; ema: boolean; macd: boolean; rsi: boolean; boll: boolean; };
  onToggle: (key: keyof Props['indicators']) => void;
}

const INDICATOR_LIST = [
  { key: 'ma' as const, label: 'MA', desc: 'Moving Average', icon: TrendingUp },
  { key: 'ema' as const, label: 'EMA', desc: 'Exponential MA', icon: Activity },
  { key: 'macd' as const, label: 'MACD', desc: 'Convergence/Divergence', icon: BarChart3 },
  { key: 'boll' as const, label: 'BOLL', desc: 'Bollinger Bands', icon: Layers },
];

export default function IndicatorPanel({ indicators, onToggle }: Props) {
  return (
    <div className="glass-card p-4">
      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
        <Waves className="w-5 h-5 text-primary" />
        Quant Indicators
      </h3>
      <div className="space-y-2">
        {INDICATOR_LIST.map(({ key, label, desc, icon: Icon }) => (
          <button
            key={key}
            onClick={() => onToggle(key)}
            className={`w-full flex items-center justify-between p-3 rounded-xl transition-all duration-200 ${
              indicators[key]
                ? 'bg-primary/20 border border-primary/50 shadow-glow'
                : 'bg-glass-light border border-transparent hover:border-glass-border'
            }`}
          >
            <div className="flex items-center gap-3">
              <Icon className={`w-5 h-5 ${indicators[key] ? 'text-primary' : 'text-secondary'}`} />
              <div className="text-left">
                <div className={`font-medium ${indicators[key] ? 'text-white' : 'text-secondary'}`}>{label}</div>
                <div className="text-xs text-muted">{desc}</div>
              </div>
            </div>
            <div className={`w-3 h-3 rounded-full transition-all ${indicators[key] ? 'bg-primary glow-pulse' : 'bg-muted'}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
