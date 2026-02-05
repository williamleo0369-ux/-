import { useState, useEffect, useRef } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';

interface Stock { symbol: string; name: string; exchange: string; market: string; }
interface Props { onSelect: (symbol: string) => void; market?: string; }

const ALL_STOCKS: Stock[] = [
  // 美股
  { symbol: 'AAPL', name: 'Apple Inc.', exchange: 'NASDAQ', market: 'US' },
  { symbol: 'MSFT', name: 'Microsoft Corporation', exchange: 'NASDAQ', market: 'US' },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', exchange: 'NASDAQ', market: 'US' },
  { symbol: 'AMZN', name: 'Amazon.com Inc.', exchange: 'NASDAQ', market: 'US' },
  { symbol: 'TSLA', name: 'Tesla Inc.', exchange: 'NASDAQ', market: 'US' },
  { symbol: 'NVDA', name: 'NVIDIA Corporation', exchange: 'NASDAQ', market: 'US' },
  { symbol: 'META', name: 'Meta Platforms Inc.', exchange: 'NASDAQ', market: 'US' },
  { symbol: 'JPM', name: 'JPMorgan Chase & Co.', exchange: 'NYSE', market: 'US' },
  // 沪市
  { symbol: '600519.SS', name: '贵州茅台', exchange: '上海', market: 'SH' },
  { symbol: '601318.SS', name: '中国平安', exchange: '上海', market: 'SH' },
  { symbol: '600036.SS', name: '招商银行', exchange: '上海', market: 'SH' },
  { symbol: '600276.SS', name: '恒瑞医药', exchange: '上海', market: 'SH' },
  { symbol: '601398.SS', name: '工商银行', exchange: '上海', market: 'SH' },
  { symbol: '600887.SS', name: '伊利股份', exchange: '上海', market: 'SH' },
  { symbol: '600900.SS', name: '长江电力', exchange: '上海', market: 'SH' },
  { symbol: '601888.SS', name: '中国中免', exchange: '上海', market: 'SH' },
  // 深市
  { symbol: '000001.SZ', name: '平安银行', exchange: '深圳', market: 'SZ' },
  { symbol: '000002.SZ', name: '万科A', exchange: '深圳', market: 'SZ' },
  { symbol: '000651.SZ', name: '格力电器', exchange: '深圳', market: 'SZ' },
  { symbol: '000333.SZ', name: '美的集团', exchange: '深圳', market: 'SZ' },
  { symbol: '000858.SZ', name: '五粮液', exchange: '深圳', market: 'SZ' },
  { symbol: '000063.SZ', name: '中兴通讯', exchange: '深圳', market: 'SZ' },
  { symbol: '002352.SZ', name: '顺丰控股', exchange: '深圳', market: 'SZ' },
  { symbol: '002594.SZ', name: '比亚迪', exchange: '深圳', market: 'SZ' },
  { symbol: '002415.SZ', name: '海康威视', exchange: '深圳', market: 'SZ' },
  { symbol: '300750.SZ', name: '宁德时代', exchange: '创业板', market: 'SZ' },
  // 港股
  { symbol: '0700.HK', name: '腾讯控股', exchange: '港交所', market: 'HK' },
  { symbol: '9988.HK', name: '阿里巴巴', exchange: '港交所', market: 'HK' },
  { symbol: '3690.HK', name: '美团', exchange: '港交所', market: 'HK' },
  { symbol: '1810.HK', name: '小米集团', exchange: '港交所', market: 'HK' },
  { symbol: '9618.HK', name: '京东集团', exchange: '港交所', market: 'HK' },
  { symbol: '9999.HK', name: '网易', exchange: '港交所', market: 'HK' },
  { symbol: '1299.HK', name: '友邦保险', exchange: '港交所', market: 'HK' },
  { symbol: '0005.HK', name: '汇丰控股', exchange: '港交所', market: 'HK' },
];

// 根据股票代码推断后缀
function inferStockSuffix(code: string): { symbol: string; exchange: string } | null {
  const cleanCode = code.replace(/[^0-9]/g, '');
  if (cleanCode.length !== 6) return null;
  
  // 60开头 → 沪市主板
  if (cleanCode.startsWith('60')) {
    return { symbol: `${cleanCode}.SS`, exchange: '沪市主板' };
  }
  // 688开头 → 科创板
  if (cleanCode.startsWith('688')) {
    return { symbol: `${cleanCode}.SS`, exchange: '科创板' };
  }
  // 000/001开头 → 深市主板
  if (cleanCode.startsWith('000') || cleanCode.startsWith('001')) {
    return { symbol: `${cleanCode}.SZ`, exchange: '深市主板' };
  }
  // 002开头 → 中小板
  if (cleanCode.startsWith('002')) {
    return { symbol: `${cleanCode}.SZ`, exchange: '中小板' };
  }
  // 300开头 → 创业板
  if (cleanCode.startsWith('300')) {
    return { symbol: `${cleanCode}.SZ`, exchange: '创业板' };
  }
  return null;
}

// 解析用户输入的股票代码
function parseStockInput(input: string): { symbol: string; exchange: string } | null {
  const trimmed = input.trim().toUpperCase();
  
  // 已经包含后缀的情况 (如 603993.SS, 000001.SZ)
  if (/^\d{6}\.(SS|SZ)$/.test(trimmed)) {
    const exchange = trimmed.endsWith('.SS') ? '上海证券交易所' : '深圳证券交易所';
    return { symbol: trimmed, exchange };
  }
  
  // 港股格式 (如 0700.HK)
  if (/^\d{4,5}\.HK$/.test(trimmed)) {
    return { symbol: trimmed, exchange: '港交所' };
  }
  
  // 纯数字的A股代码
  if (/^\d{6}$/.test(trimmed)) {
    return inferStockSuffix(trimmed);
  }
  
  return null;
}

export default function StockSearch({ onSelect, market = 'ALL' }: Props) {
  const [query, setQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [results, setResults] = useState<Stock[]>([]);
  const [directSearch, setDirectSearch] = useState<{ symbol: string; exchange: string } | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  const filteredByMarket = market === 'ALL' ? ALL_STOCKS : ALL_STOCKS.filter(s => s.market === market);

  useEffect(() => {
    if (query.length > 0) {
      const q = query.toLowerCase();
      const filtered = filteredByMarket.filter(s => 
        s.symbol.toLowerCase().includes(q) || 
        s.name.toLowerCase().includes(q)
      );
      setResults(filtered);
      
      // 检查是否可以直接搜索股票代码
      const parsed = parseStockInput(query);
      if (parsed && !filtered.some(s => s.symbol === parsed.symbol)) {
        setDirectSearch(parsed);
      } else {
        setDirectSearch(null);
      }
      
      setShowDropdown(true);
    } else {
      setResults(filteredByMarket);
      setDirectSearch(null);
      setShowDropdown(false);
    }
  }, [query, market]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setShowDropdown(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (symbol: string) => {
    setQuery('');
    setShowDropdown(false);
    setDirectSearch(null);
    onSelect(symbol);
  };

  const getPlaceholder = () => {
    switch (market) {
      case 'SH': return '输入股票代码或名称 (如: 600519, 603993)';
      case 'SZ': return '输入股票代码或名称 (如: 000001, 002594)';
      case 'HK': return '输入股票代码或名称 (如: 0700, 腾讯)';
      default: return '输入股票代码 (如: AAPL, 603993, 000001)';
    }
  };

  return (
    <div ref={ref} className="relative w-full max-w-xl mx-auto">
      <div className={`glass-card flex items-center px-6 py-4 transition-all duration-200 ${showDropdown ? 'ring-2 ring-primary shadow-glow' : ''}`}>
        <Search className="w-5 h-5 text-secondary mr-3" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setShowDropdown(true)}
          placeholder={getPlaceholder()}
          className="flex-1 bg-transparent outline-none text-white placeholder-secondary"
        />
        {query && (
          <button onClick={() => { setQuery(''); setShowDropdown(false); setDirectSearch(null); }} className="text-secondary hover:text-white">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>
      {showDropdown && (
        <div className="absolute top-full left-0 right-0 mt-2 glass-card overflow-hidden z-50 max-h-80 overflow-y-auto">
          {/* 直接搜索选项 */}
          {directSearch && (
            <button
              onClick={() => handleSelect(directSearch.symbol)}
              className="w-full px-6 py-3 flex items-center justify-between bg-primary/10 hover:bg-primary/20 transition-colors text-left border-b border-glass-light"
            >
              <div className="flex items-center">
                <ArrowRight className="w-4 h-4 text-primary mr-2" />
                <span className="text-primary font-medium">直接搜索:</span>
                <span className="ml-2 font-semibold text-white">{directSearch.symbol}</span>
              </div>
              <span className="text-xs text-muted">{directSearch.exchange}</span>
            </button>
          )}
          {/* 预设股票列表 */}
          {results.length > 0 ? results.map((stock) => (
            <button
              key={stock.symbol}
              onClick={() => handleSelect(stock.symbol)}
              className="w-full px-6 py-3 flex items-center justify-between hover:bg-glass-light transition-colors text-left"
            >
              <div>
                <span className="font-semibold text-white">{stock.symbol}</span>
                <span className="ml-2 text-secondary text-sm">{stock.name}</span>
              </div>
              <span className="text-xs text-muted">{stock.exchange}</span>
            </button>
          )) : !directSearch && (
            <div className="px-6 py-4 text-secondary text-center">未找到结果，请输入6位股票代码</div>
          )}
        </div>
      )}
    </div>
  );
}
