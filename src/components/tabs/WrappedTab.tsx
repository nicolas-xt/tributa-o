import { useRef, useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Download, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatCurrency } from '../../lib/utils/currency';
import { useApp } from '../../lib/context/AppContext';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi
} from '../ui/carousel';
import html2canvas from 'html2canvas';
import { Logo } from '../Logo';
import { toast } from 'sonner';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface MonthlyStats {
  month: string;
  profit: number;
  trades: number;
  wins: number;
  bestAsset?: string;
}

interface AssetStats {
  symbol: string;
  profit: number;
  trades: number;
}

export function WrappedTab() {
  const { processedTrades } = useApp();
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  const [count, setCount] = useState(0);
  const cardRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});

  // Monitor carousel changes
  useEffect(() => {
    if (!api) return;

    setCount(api.scrollSnapList().length);
    setCurrent(api.selectedScrollSnap());

    api.on('select', () => {
      setCurrent(api.selectedScrollSnap());
    });
  }, [api]);

  if (!processedTrades || processedTrades.length === 0) {
    return (
      <div className="text-center py-16 animate-fade-in-up">
        <div className="glass-card p-8 max-w-md mx-auto border-2 border-accent/30">
          <Logo className="h-16 w-auto mx-auto mb-6" />
          <h3 className="text-xl text-accent mb-3">Nenhum Dado Disponível</h3>
          <p className="text-muted">
            Importe seus trades para visualizar o XTraders Report 2024
          </p>
        </div>
      </div>
    );
  }

  // Calculate statistics
  const stats = {
    netResult: processedTrades.reduce((sum, t) => sum + t.realizedPnL, 0),
    totalTrades: processedTrades.length,
    winningTrades: processedTrades.filter(t => t.realizedPnL > 0).length,
    losingTrades: processedTrades.filter(t => t.realizedPnL < 0).length,
    winRate: (processedTrades.filter(t => t.realizedPnL > 0).length / processedTrades.length) * 100,
    biggestWin: Math.max(...processedTrades.map(t => t.realizedPnL)),
    biggestLoss: Math.min(...processedTrades.map(t => t.realizedPnL)),
    avgWin: processedTrades.filter(t => t.realizedPnL > 0).reduce((sum, t) => sum + t.realizedPnL, 0) / processedTrades.filter(t => t.realizedPnL > 0).length,
    avgLoss: processedTrades.filter(t => t.realizedPnL < 0).reduce((sum, t) => sum + t.realizedPnL, 0) / processedTrades.filter(t => t.realizedPnL < 0).length,
    profitFactor: Math.abs(processedTrades.filter(t => t.realizedPnL > 0).reduce((sum, t) => sum + t.realizedPnL, 0) / processedTrades.filter(t => t.realizedPnL < 0).reduce((sum, t) => sum + t.realizedPnL, 0)),
  };

  // Monthly data
  const monthlyMap = new Map<string, MonthlyStats>();
  processedTrades.forEach(trade => {
    const date = new Date(trade.date);
    const monthKey = date.toLocaleString('pt-BR', { month: 'short', year: '2-digit' });
    const existing = monthlyMap.get(monthKey) || { month: monthKey, profit: 0, trades: 0, wins: 0 };
    existing.profit += trade.realizedPnL;
    existing.trades += 1;
    if (trade.realizedPnL > 0) existing.wins += 1;
    monthlyMap.set(monthKey, existing);
  });
  stats.monthlyData = Array.from(monthlyMap.values());
  stats.activeMonths = stats.monthlyData.length;
  stats.bestMonth = stats.monthlyData.reduce((best, m) => m.profit > best.profit ? m : best, stats.monthlyData[0]);
  stats.worstMonth = stats.monthlyData.reduce((worst, m) => m.profit < worst.profit ? m : worst, stats.monthlyData[0]);

  // Top assets
  const assetMap = new Map<string, AssetStats>();
  processedTrades.forEach(trade => {
    const existing = assetMap.get(trade.symbol) || { symbol: trade.symbol, profit: 0, trades: 0 };
    existing.profit += trade.realizedPnL;
    existing.trades += 1;
    assetMap.set(trade.symbol, existing);
  });
  stats.topAssets = Array.from(assetMap.values())
    .sort((a, b) => b.profit - a.profit)
    .slice(0, 5);

  // Export individual card
  const exportCard = async (cardIndex: number) => {
    const cardElement = cardRefs.current[cardIndex];
    if (!cardElement) {
      toast.error('Erro ao exportar card');
      return;
    }

    try {
      toast.loading('Gerando imagem...');
      const canvas = await html2canvas(cardElement, {
        backgroundColor: '#191919',
        scale: 2,
        logging: false
      });

      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `xtraders-wrapped-2024-${cardIndex + 1}.png`;
          link.click();
          URL.revokeObjectURL(url);
          toast.dismiss();
          toast.success('Card exportado com sucesso!');
        }
      });
    } catch (error) {
      toast.dismiss();
      toast.error('Erro ao exportar card');
    }
  };

  const cards = [
    // === CARD 1: INTRO WRAPPED ===
    <div key="intro" ref={(el) => (cardRefs.current[0] = el)} className="h-full">
      <div className="relative w-[450px] h-[800px] bg-[#191919] rounded-[43px] border border-[#9c7b0e] overflow-hidden">
        {/* XTRADERS no topo */}
        <div className="absolute top-[81px] left-1/2 -translate-x-1/2">
          <div className="font-['Copperplate_Gothic_Bold',sans-serif] text-[60px] text-white tracking-[0.6px] text-center whitespace-nowrap">
            XTRADERS
          </div>
        </div>

        {/* Logo X gigante no centro */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <Logo className="h-[360px] w-auto opacity-10" />
        </div>

        {/* WRAPPED embaixo */}
        <div className="absolute bottom-[81px] left-1/2 -translate-x-1/2">
          <div className="font-['Copperplate_Gothic_Bold',sans-serif] text-[60px] text-white tracking-[0.6px] text-center whitespace-nowrap">
            WRAPPED
          </div>
        </div>
      </div>
    </div>,

    // === CARD 2: VISÃO GERAL ===
    <div key="overview" ref={(el) => (cardRefs.current[1] = el)} className="h-full">
      <div className="relative w-[450px] h-[800px] bg-[#191919] rounded-[43px] border border-[#9c7b0e] overflow-hidden p-10">
        {/* Título */}
        <div className="absolute top-[106px] left-1/2 -translate-x-1/2">
          <div className="font-['Sora',sans-serif] font-bold text-[41px] text-white tracking-[0.41px] whitespace-nowrap">
            VISÃO GERAL
          </div>
        </div>

        {/* Card principal - Resultado Líquido */}
        <div className="absolute top-[335px] left-1/2 -translate-x-1/2 w-[370px] h-[162px] bg-[rgba(156,123,14,0.07)] rounded-[20px] border border-[#9c7b0e] flex flex-col items-center justify-center">
          <div className="font-['Sora',sans-serif] font-bold text-[30px] bg-gradient-to-r from-[#d4af37] via-[#ffee99] to-[#d4af37] bg-clip-text text-transparent tracking-[0.3px] mb-4">
            RESULTADO LÍQUIDO ANUAL
          </div>
          <div className={`font-['Sora',sans-serif] font-bold text-[53px] tracking-[0.53px] ${stats.netResult >= 0 ? 'text-white' : 'text-[#ff0a0a]'}`}>
            {formatCurrency(stats.netResult)}
          </div>
        </div>

        {/* Total de Trades */}
        <div className="absolute top-[556px] left-[calc(50%-174px)] -translate-x-1/2 w-[157px] h-[162px] bg-[rgba(240,240,240,0.05)] rounded-[20px] border border-[#9c7b0e] flex flex-col items-center justify-center">
          <div className="font-['Sora',sans-serif] font-bold text-[15px] bg-gradient-to-r from-[#d4af37] via-[#ffee99] to-[#d4af37] bg-clip-text text-transparent tracking-[0.15px] mb-3 text-center">
            TOTAL DE TRADES
          </div>
          <div className="font-['Sora',sans-serif] font-bold text-[53px] text-white tracking-[0.53px]">
            {stats.totalTrades}
          </div>
        </div>

        {/* Meses Ativos */}
        <div className="absolute top-[556px] left-[calc(50%+174px)] -translate-x-1/2 w-[157px] h-[162px] bg-[rgba(240,240,240,0.05)] rounded-[20px] border border-[#9c7b0e] flex flex-col items-center justify-center">
          <div className="font-['Sora',sans-serif] font-bold text-[15px] bg-gradient-to-r from-[#d4af37] via-[#ffee99] to-[#d4af37] bg-clip-text text-transparent tracking-[0.15px] mb-3 text-center">
            MESES ATIVOS
          </div>
          <div className="font-['Sora',sans-serif] font-bold text-[53px] text-white tracking-[0.53px]">
            {stats.activeMonths}
          </div>
        </div>

        {/* Logo X pequeno embaixo */}
        <div className="absolute bottom-[76px] left-1/2 -translate-x-1/2">
          <Logo className="h-[76px] w-auto opacity-10" />
        </div>
      </div>
    </div>,

    // === CARD 3: RESULTADO + ATIVO #1 + GRÁFICO ===
    <div key="detailed" ref={(el) => (cardRefs.current[2] = el)} className="h-full">
      <div className="relative w-[450px] h-[800px] bg-[#191919] rounded-[43px] border border-[#9c7b0e] overflow-hidden p-10">
        {/* XTRADERS no topo */}
        <div className="absolute top-[43px] left-1/2 -translate-x-1/2">
          <div className="font-['Copperplate_Gothic_Bold',sans-serif] text-[27px] text-white tracking-[0.27px] text-center whitespace-nowrap">
            XTRADERS
          </div>
        </div>

        {/* Logo X decorativo */}
        <div className="absolute top-[135px] left-1/2 -translate-x-1/2">
          <Logo className="h-[220px] w-auto opacity-[0.27]" />
        </div>

        {/* Resultado Líquido Anual */}
        <div className="absolute top-[209px] left-1/2 -translate-x-1/2 text-center">
          <div className="font-['Sora',sans-serif] font-bold text-[34px] bg-gradient-to-r from-[#d4af37] via-[#ffee99] to-[#d4af37] bg-clip-text text-transparent tracking-[0.34px] mb-4">
            RESULTADO LÍQUIDO ANUAL
          </div>
          <div className={`font-['Sora',sans-serif] font-bold text-[50px] tracking-[0.5px] ${stats.netResult >= 0 ? 'text-white' : 'text-[#ff0a0a]'}`}>
            {formatCurrency(stats.netResult)}
          </div>
        </div>

        {/* Maior Ganho */}
        <div className="absolute top-[323px] left-[calc(50%-138px)] -translate-x-1/2 w-[128px] h-[94px] bg-[#121212] opacity-50 rounded-[20px] border border-[#121212] flex flex-col items-center justify-center shadow-[5px_0px_0px_0px_inset_#0aff39]">
          <div className="font-['Sora',sans-serif] font-bold text-[15px] text-[#f0f0f0] tracking-[0.15px] mb-2">
            MAIOR GANHO
          </div>
          <div className="font-['Sora',sans-serif] font-bold text-[29px] text-[#f0f0f0] tracking-[0.29px]">
            {formatCurrency(stats.biggestWin)}
          </div>
        </div>

        {/* Taxa de Acerto */}
        <div className="absolute top-[323px] left-[calc(50%+139.5px)] -translate-x-1/2 w-[127.5px] h-[94px] bg-[#121212] opacity-50 rounded-[20px] border border-[#121212] flex flex-col items-center justify-center shadow-[5px_0px_0px_0px_inset_#0aff39]">
          <div className="font-['Sora',sans-serif] font-bold text-[15px] text-[#f0f0f0] tracking-[0.15px] mb-2">
            TAXA DE ACERTO
          </div>
          <div className="font-['Sora',sans-serif] font-bold text-[29px] text-[#f0f0f0] tracking-[0.29px]">
            {stats.winRate.toFixed(1)}%
          </div>
        </div>

        {/* Ativo #1 */}
        <div className="absolute top-[435px] left-1/2 -translate-x-1/2 w-[266px] h-[85px] bg-[rgba(240,240,240,0.05)] rounded-[20px] border border-[#9c7b0e] shadow-[5px_0px_0px_0px_inset_#ffee99] flex items-center justify-between px-6">
          <div className="font-['Sora',sans-serif] font-bold text-[30px] bg-gradient-to-r from-[#d4af37] via-[#ffee99] to-[#d4af37] bg-clip-text text-transparent tracking-[0.3px]">
            #1
          </div>
          <div className="font-['Sora',sans-serif] font-bold text-[15px] text-[#f0f0f0] tracking-[0.15px]">
            {stats.topAssets[0]?.symbol || 'N/A'}
          </div>
          <div className="text-right">
            <div className="font-['Sora',sans-serif] font-bold text-[15px] text-[#f0f0f0] tracking-[0.15px] text-xs mb-1">
              VALOR FEITO
            </div>
          </div>
        </div>

        {/* Gráfico Evolução Mensal */}
        <div className="absolute top-[548px] left-[50px] w-[273.5px] h-[150px]">
          <Line
            data={{
              labels: stats.monthlyData.map(m => m.month),
              datasets: [{
                data: stats.monthlyData.map(m => m.profit),
                borderColor: '#D4AF37',
                backgroundColor: 'rgba(212, 175, 55, 0.1)',
                fill: true,
                tension: 0.4,
                borderWidth: 3,
                pointBackgroundColor: '#D4AF37',
                pointBorderColor: '#191919',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7
              }]
            }}
            options={{
              maintainAspectRatio: false,
              responsive: true,
              plugins: { 
                legend: { display: false },
                tooltip: {
                  backgroundColor: 'rgba(0, 0, 0, 0.9)',
                  padding: 10,
                  titleFont: { size: 10 },
                  bodyFont: { size: 12 },
                  displayColors: false,
                  callbacks: {
                    label: (context) => formatCurrency(context.parsed.y)
                  }
                }
              },
              scales: {
                y: {
                  ticks: {
                    color: '#FFFFFF60',
                    font: { size: 8 },
                    callback: (value: any) => 'R$ ' + (value / 1000).toFixed(0) + 'k'
                  },
                  grid: { color: 'rgba(255, 255, 255, 0.05)' },
                  border: { display: false }
                },
                x: {
                  ticks: { color: '#FFFFFF60', font: { size: 8 } },
                  grid: { display: false },
                  border: { display: false }
                }
              }
            }}
          />
        </div>

        {/* WRAPPED embaixo */}
        <div className="absolute bottom-[76px] left-1/2 -translate-x-1/2">
          <div className="font-['Copperplate_Gothic_Bold',sans-serif] text-[60px] text-white tracking-[0.6px] text-center whitespace-nowrap">
            WRAPPED
          </div>
        </div>
      </div>
    </div>,

    // === CARD 4: TOP 5 ATIVOS ===
    <div key="top-assets" ref={(el) => (cardRefs.current[3] = el)} className="h-full">
      <div className="relative w-[450px] h-[800px] bg-[#191919] rounded-[43px] border border-[#9c7b0e] overflow-hidden p-10">
        {/* Título */}
        <div className="absolute top-[80px] left-1/2 -translate-x-1/2">
          <div className="font-['Sora',sans-serif] font-bold text-[41px] text-white tracking-[0.41px] whitespace-nowrap">
            TOP 5 ATIVOS
          </div>
        </div>

        {/* Lista de Ativos */}
        <div className="absolute top-[180px] left-1/2 -translate-x-1/2 w-[370px] space-y-4">
          {stats.topAssets.map((asset, index) => (
            <div
              key={index}
              className={`h-[100px] rounded-[20px] flex items-center justify-between px-6 ${
                index === 0
                  ? 'bg-gradient-to-r from-[rgba(212,175,55,0.2)] via-[rgba(212,175,55,0.1)] to-transparent border-2 border-[#d4af37]'
                  : 'bg-gradient-to-r from-[rgba(240,240,240,0.05)] to-transparent border border-[#9c7b0e]'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className={`flex items-center justify-center w-14 h-14 rounded-full text-sm ${
                  index === 0 ? 'bg-[#d4af37] text-[#191919]' : 'bg-[rgba(212,175,55,0.2)] text-[#d4af37]'
                }`}>
                  <span className="font-['Sora',sans-serif] font-bold">#{index + 1}</span>
                </div>
                <div className={`font-['Sora',sans-serif] font-bold text-[24px] ${
                  index === 0 ? 'text-[#d4af37]' : 'text-white'
                }`}>
                  {asset.symbol}
                </div>
              </div>
              <div className={`font-['Sora',sans-serif] font-bold text-[22px] ${
                asset.profit >= 0 ? 'text-[#0aff39]' : 'text-[#ff0a0a]'
              }`}>
                {formatCurrency(asset.profit)}
              </div>
            </div>
          ))}
        </div>

        {/* Logo X embaixo */}
        <div className="absolute bottom-[50px] left-1/2 -translate-x-1/2">
          <Logo className="h-[60px] w-auto opacity-10" />
        </div>
      </div>
    </div>,

    // === CARD 5: ANÁLISE MENSAL ===
    <div key="monthly" ref={(el) => (cardRefs.current[4] = el)} className="h-full">
      <div className="relative w-[450px] h-[800px] bg-[#191919] rounded-[43px] border border-[#9c7b0e] overflow-hidden p-10">
        {/* Título */}
        <div className="absolute top-[80px] left-1/2 -translate-x-1/2">
          <div className="font-['Sora',sans-serif] font-bold text-[41px] text-white tracking-[0.41px] whitespace-nowrap">
            ANÁLISE MENSAL
          </div>
        </div>

        {/* Gráfico */}
        <div className="absolute top-[180px] left-1/2 -translate-x-1/2 w-[370px] h-[280px] bg-[rgba(18,18,18,0.5)] rounded-[20px] border border-[#9c7b0e] p-4">
          <Line
            data={{
              labels: stats.monthlyData.map(m => m.month),
              datasets: [{
                data: stats.monthlyData.map(m => m.profit),
                borderColor: '#D4AF37',
                backgroundColor: 'rgba(212, 175, 55, 0.1)',
                fill: true,
                tension: 0.4,
                borderWidth: 3,
                pointBackgroundColor: '#D4AF37',
                pointBorderColor: '#191919',
                pointBorderWidth: 2,
                pointRadius: 6,
                pointHoverRadius: 8
              }]
            }}
            options={{
              maintainAspectRatio: false,
              responsive: true,
              plugins: { 
                legend: { display: false },
                tooltip: {
                  backgroundColor: 'rgba(0, 0, 0, 0.9)',
                  padding: 12,
                  titleFont: { size: 12 },
                  bodyFont: { size: 14 },
                  displayColors: false,
                  callbacks: {
                    label: (context) => formatCurrency(context.parsed.y)
                  }
                }
              },
              scales: {
                y: {
                  ticks: {
                    color: '#FFFFFF80',
                    font: { size: 11 },
                    callback: (value: any) => 'R$ ' + (value / 1000).toFixed(0) + 'k'
                  },
                  grid: { color: 'rgba(255, 255, 255, 0.05)' },
                  border: { display: false }
                },
                x: {
                  ticks: { color: '#FFFFFF80', font: { size: 11 } },
                  grid: { display: false },
                  border: { display: false }
                }
              }
            }}
          />
        </div>

        {/* Melhor Mês */}
        <div className="absolute top-[500px] left-[calc(50%-100px)] -translate-x-1/2 w-[165px] h-[140px] bg-gradient-to-br from-[rgba(10,255,57,0.2)] to-transparent rounded-[20px] border border-[rgba(10,255,57,0.3)] flex flex-col items-center justify-center">
          <div className="font-['Sora',sans-serif] font-bold text-[15px] text-[#b3b3b3] tracking-[0.15px] mb-2 uppercase">
            MELHOR MÊS
          </div>
          <div className="font-['Sora',sans-serif] font-bold text-[18px] text-[#d4af37] tracking-[0.18px] mb-2">
            {stats.bestMonth.month}
          </div>
          <div className="font-['Sora',sans-serif] font-bold text-[24px] text-[#0aff39] tracking-[0.24px]">
            {formatCurrency(stats.bestMonth.profit)}
          </div>
        </div>

        {/* Pior Mês */}
        <div className="absolute top-[500px] left-[calc(50%+100px)] -translate-x-1/2 w-[165px] h-[140px] bg-gradient-to-br from-[rgba(255,10,10,0.2)] to-transparent rounded-[20px] border border-[rgba(255,10,10,0.3)] flex flex-col items-center justify-center">
          <div className="font-['Sora',sans-serif] font-bold text-[15px] text-[#b3b3b3] tracking-[0.15px] mb-2 uppercase">
            PIOR MÊS
          </div>
          <div className="font-['Sora',sans-serif] font-bold text-[18px] text-[#d4af37] tracking-[0.18px] mb-2">
            {stats.worstMonth.month}
          </div>
          <div className="font-['Sora',sans-serif] font-bold text-[24px] text-[#ff0a0a] tracking-[0.24px]">
            {formatCurrency(stats.worstMonth.profit)}
          </div>
        </div>

        {/* Logo X embaixo */}
        <div className="absolute bottom-[50px] left-1/2 -translate-x-1/2">
          <Logo className="h-[60px] w-auto opacity-10" />
        </div>
      </div>
    </div>
  ];

  return (
    <div className="container mx-auto py-8 animate-fade-in-up">
      <div className="text-center mb-8">
        <h2 className="text-3xl mb-2 bg-gradient-to-r from-[#D4AF37] via-[#FFEE99] to-[#D4AF37] bg-clip-text text-transparent">
          XTraders Wrapped 2024
        </h2>
        <p className="text-muted">Seu ano em números • Navegue pelos cards em formato stories</p>
      </div>

      <div className="relative px-4 md:px-12 max-w-lg mx-auto">
        <Carousel
          opts={{
            align: "center",
            loop: true,
          }}
          className="w-full"
          setApi={setApi}
        >
          <CarouselContent>
            {cards.map((card, index) => (
              <CarouselItem key={index} className="basis-full">
                <div className="flex justify-center">
                  {card}
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="border-accent text-accent hover:bg-accent hover:text-background -left-12" />
          <CarouselNext className="border-accent text-accent hover:bg-accent hover:text-background -right-12" />
        </Carousel>

        {/* Indicador de posição */}
        <div className="text-center mt-6">
          <div className="flex justify-center gap-2">
            {Array.from({ length: count }).map((_, idx) => (
              <div
                key={idx}
                className={`h-2 rounded-full transition-all ${
                  idx === current ? 'w-8 bg-accent' : 'w-2 bg-accent/30'
                }`}
              />
            ))}
          </div>
          <div className="text-sm text-muted mt-2">
            {current + 1} de {count}
          </div>
        </div>
      </div>

      {/* Export Button */}
      <div className="text-center mt-8">
        <Button
          onClick={() => exportCard(current)}
          className="bg-gradient-to-r from-accent/90 to-accent hover:from-accent hover:to-accent/90 text-background border-2 border-accent/50 shadow-lg hover:shadow-accent/50 transition-all duration-300"
        >
          <Download className="mr-2 h-4 w-4" />
          Exportar Card Atual
        </Button>
      </div>
    </div>
  );
}
