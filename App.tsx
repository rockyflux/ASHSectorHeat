
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
// @ts-ignore
import html2canvas from 'html2canvas';
import { fetchMarketData, fetchMajorIndices } from './services/mockData';
import { analyzeMarketData } from './services/geminiService';
import { Sector, DailyFlowData, MarketIndex } from './types';
import { formatMarketCap, formatTurnover, getIntensityColor, formatIndexValue } from './utils/formatters';
import { Legend } from './components/Legend';
import { DataTooltip } from './components/DataTooltip';
import { TrendingUp, TrendingDown, RefreshCw, MessageSquare, Activity, Star, GripVertical, LayoutGrid, Heart, Camera, ArrowUpDown, ArrowUp, ArrowDown, CalendarClock } from 'lucide-react';

const App: React.FC = () => {
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [majorIndices, setMajorIndices] = useState<MarketIndex[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [indicesLoading, setIndicesLoading] = useState<boolean>(true);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [capturing, setCapturing] = useState<boolean>(false);
  const dashboardRef = useRef<HTMLDivElement>(null);
  
  // Sorting State
  const [sortConfig, setSortConfig] = useState<{ key: 'totalChange' | 'turnover'; direction: 'desc' | 'asc' }>({ 
    key: 'totalChange', 
    direction: 'desc' 
  });

  // Time Range State (Default 15 days)
  const [daysToShow, setDaysToShow] = useState<number>(15);
  
  // View State: 'home' | 'favorites'
  const [currentView, setCurrentView] = useState<'home' | 'favorites'>('home');
  
  // Favorites State: Array of Sector IDs
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('user_favorites');
    return saved ? JSON.parse(saved) : [];
  });

  // Drag and Drop State
  const dragItem = useRef<number | null>(null);
  const dragOverItem = useRef<number | null>(null);

  // Persist favorites
  useEffect(() => {
    localStorage.setItem('user_favorites', JSON.stringify(favoriteIds));
  }, [favoriteIds]);

  // Tooltip State
  const [tooltipState, setTooltipState] = useState<{
    visible: boolean;
    x: number;
    y: number;
    data: DailyFlowData | null;
    sectorName: string;
  }>({
    visible: false,
    x: 0,
    y: 0,
    data: null,
    sectorName: '',
  });

  const fetchAnalysis = useCallback(async (currentSectors: Sector[]) => {
    if (!process.env.API_KEY) {
      setAiAnalysis("请配置 API_KEY 以使用 AI 分析功能。");
      return;
    }
    setAnalyzing(true);
    const targetSectors = currentView === 'favorites' && favoriteIds.length > 0
      ? currentSectors.filter(s => favoriteIds.includes(s.id))
      : currentSectors;

    const result = await analyzeMarketData(targetSectors);
    setAiAnalysis(result);
    setAnalyzing(false);
  }, [currentView, favoriteIds]);

  const refreshData = useCallback(async (isBackground = false) => {
    if (!isBackground) setLoading(true);
    try {
      const data = await fetchMarketData();
      setSectors(data);
      // Clear old analysis on full refresh, keep if background
      if (!isBackground) setAiAnalysis(null);
    } catch (e) {
      console.error("Error fetching data:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshIndices = useCallback(async (isBackground = false) => {
    if (!isBackground) setIndicesLoading(true);
    try {
      const data = await fetchMajorIndices();
      // Critical: Only update state if we received valid data.
      // This prevents the UI from flashing blank/skeletons if a background fetch fails.
      if (data && data.length > 0) {
        setMajorIndices(data);
      }
    } catch (e) {
      console.error("Error fetching indices:", e);
    } finally {
      setIndicesLoading(false);
    }
  }, []);

  const handleScreenshot = async () => {
    if (!dashboardRef.current) return;
    setTooltipState(prev => ({ ...prev, visible: false }));
    setCapturing(true);
    try {
      // Give UI a moment to expand to full height before capture
      await new Promise(resolve => setTimeout(resolve, 200));
      const canvas = await html2canvas(dashboardRef.current, {
        backgroundColor: '#111827',
        scale: 2,
        useCORS: true,
        logging: false,
      });
      const link = document.createElement('a');
      link.download = `A-Share-Index-Flow-${new Date().toISOString().slice(0, 10)}.png`;
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Screenshot failed:', error);
      alert('截屏失败，请重试。');
    } finally {
      setCapturing(false);
    }
  };

  // Initial Load
  useEffect(() => {
    refreshData(false);
    refreshIndices(false);
  }, []);

  // Timers - Background Refresh
  useEffect(() => {
    const interval = setInterval(() => refreshIndices(true), 15000); // 15 Seconds
    return () => clearInterval(interval);
  }, [refreshIndices]);

  useEffect(() => {
    const interval = setInterval(() => refreshData(true), 60000); // 60 Seconds
    return () => clearInterval(interval);
  }, [refreshData]);

  // Handlers
  const toggleFavorite = (id: string) => {
    setFavoriteIds(prev => {
      if (prev.includes(id)) return prev.filter(fid => fid !== id);
      return [id, ...prev];
    });
  };

  const handleSortToggle = () => {
    setSortConfig(prev => ({
      key: 'totalChange',
      direction: prev.direction === 'desc' ? 'asc' : 'desc'
    }));
  };

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, position: number) => {
    dragItem.current = position;
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>, position: number) => {
    dragOverItem.current = position;
  };

  const handleDragEnd = () => {
    const start = dragItem.current;
    const end = dragOverItem.current;
    if (start !== null && end !== null && start !== end) {
      const newFavorites = [...favoriteIds];
      const draggedContent = newFavorites[start];
      newFavorites.splice(start, 1);
      newFavorites.splice(end, 0, draggedContent);
      setFavoriteIds(newFavorites);
    }
    dragItem.current = null;
    dragOverItem.current = null;
  };

  // Data Processing
  const displayedSectors = useMemo(() => {
    let dataToDisplay: Sector[] = [];
    
    // 1. Filter by View
    if (currentView === 'home') {
      dataToDisplay = [...sectors];
    } else {
      dataToDisplay = favoriteIds
        .map(id => sectors.find(s => s.id === id))
        .filter((s): s is Sector => s !== undefined);
    }

    // 2. Slice History based on Selected Time Range
    // Create new objects to avoid mutating original state
    dataToDisplay = dataToDisplay.map(s => ({
      ...s,
      history: s.history.slice(0, daysToShow)
    }));

    // 3. Sort
    if (currentView === 'home') {
      dataToDisplay.sort((a, b) => {
        let valA = 0, valB = 0;
        if (sortConfig.key === 'totalChange') {
          // Calculate change pct based on Visible History
          const newestA = a.history[0]?.indexValue || 0;
          const oldestA = a.history[a.history.length - 1]?.indexValue || 1;
          valA = (newestA - oldestA) / oldestA;
          
          const newestB = b.history[0]?.indexValue || 0;
          const oldestB = b.history[b.history.length - 1]?.indexValue || 1;
          valB = (newestB - oldestB) / oldestB;
        } else {
          valA = a.turnover;
          valB = b.turnover;
        }
        return sortConfig.direction === 'asc' ? valA - valB : valB - valA;
      });
    }
    return dataToDisplay;
  }, [sectors, currentView, favoriteIds, sortConfig, daysToShow]);

  const dates = useMemo(() => {
    if (displayedSectors.length === 0 || !displayedSectors[0].history) return [];
    return displayedSectors[0].history.map(h => h.date);
  }, [displayedSectors]);

  const isWeekEndSeparator = (index: number) => {
    if (index >= dates.length - 1) return false;
    const currentDate = new Date(dates[index]);
    const nextDate = new Date(dates[index + 1]);
    return currentDate.getDay() < nextDate.getDay();
  };

  const handleMouseEnter = (e: React.MouseEvent, data: DailyFlowData, sectorName: string) => {
    if (capturing) return;
    setTooltipState({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      data,
      sectorName,
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (tooltipState.visible && !capturing) {
      setTooltipState(prev => ({ ...prev, x: e.clientX, y: e.clientY }));
    }
  };

  const handleMouseLeave = () => {
    setTooltipState(prev => ({ ...prev, visible: false }));
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-4 md:p-6 font-sans" ref={dashboardRef}>
      
      {/* Header Section: Title + Major Indices */}
      <div className="max-w-[1800px] mx-auto mb-4 flex flex-col lg:flex-row items-start lg:items-center gap-6 border-b border-gray-800 pb-4">
        {/* Title Block */}
        <div className="flex-shrink-0">
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-3 text-white">
            <Activity className="text-blue-500" size={28} />
            A股板块指数资金热力图
          </h1>
          <p className="text-gray-500 mt-1 text-xs flex items-center gap-2">
            <span>来源: 东方财富</span>
            <span className="w-1 h-1 bg-gray-600 rounded-full"></span>
            <span>指数更新: 15秒</span>
            <span className="w-1 h-1 bg-gray-600 rounded-full"></span>
            <span>热力图: 1分钟</span>
          </p>
        </div>

        {/* Major Indices Grid (Right of Title) */}
        <div className="flex-grow grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 w-full lg:w-auto">
          {indicesLoading && majorIndices.length === 0 ? (
            Array(6).fill(0).map((_, i) => (
              <div key={i} className="bg-gray-800/50 rounded h-14 animate-pulse"></div>
            ))
          ) : (
            majorIndices.map((idx) => {
              const isRed = idx.changePct > 0;
              return (
                <div key={idx.id} className="bg-gray-800/40 hover:bg-gray-800 rounded px-3 py-2 flex flex-col justify-center border border-gray-700/30 transition-colors">
                  <div className="flex justify-between items-baseline">
                    <span className="text-xs text-gray-400 font-medium truncate">{idx.name}</span>
                    <span className={`text-xs font-mono ${isRed ? 'text-red-500' : 'text-emerald-500'}`}>
                      {isRed ? '+' : ''}{idx.changePct.toFixed(2)}%
                    </span>
                  </div>
                  <div className={`text-lg font-bold font-mono leading-none mt-0.5 ${isRed ? 'text-red-400' : 'text-emerald-400'}`}>
                    {idx.currentValue.toFixed(2)}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Toolbar Section: Controls Justified Between */}
      <div className="max-w-[1800px] mx-auto mb-6 flex flex-col sm:flex-row justify-between items-center gap-4">
        
        {/* Left: View Toggles */}
        <div className="flex bg-gray-800 p-1 rounded-lg border border-gray-700">
          <button
            onClick={() => setCurrentView('home')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs font-medium transition-all ${
              currentView === 'home' 
                ? 'bg-gray-700 text-white shadow-sm' 
                : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
            }`}
          >
            <LayoutGrid size={14} />
            指数概览
          </button>
          <button
            onClick={() => setCurrentView('favorites')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs font-medium transition-all ${
              currentView === 'favorites' 
                ? 'bg-gray-700 text-white shadow-sm' 
                : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
            }`}
          >
            <Heart size={14} className={currentView === 'favorites' ? 'fill-red-500 text-red-500' : ''} />
            我的收藏
            {favoriteIds.length > 0 && (
              <span className="bg-gray-900 text-[10px] py-0.5 px-1.5 rounded-full text-gray-300 ml-1">
                {favoriteIds.length}
              </span>
            )}
          </button>
        </div>

        {/* Right: Action Buttons Group */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchAnalysis(sectors)}
            disabled={analyzing || loading || capturing}
            className="flex items-center gap-2 px-3 py-1.5 bg-purple-600/90 hover:bg-purple-600 text-white text-xs rounded-lg transition-colors shadow-lg shadow-purple-900/20 font-medium border border-purple-500/50"
          >
            <MessageSquare size={14} />
            {analyzing ? 'AI 分析中...' : 'AI 点评'}
          </button>

          <button
            onClick={handleScreenshot}
            disabled={loading || capturing}
            className="flex items-center gap-2 px-3 py-1.5 bg-emerald-600/90 hover:bg-emerald-600 text-white text-xs rounded-lg transition-colors shadow-lg shadow-emerald-900/20 font-medium border border-emerald-500/50"
          >
            <Camera size={14} className={capturing ? 'animate-pulse' : ''} />
            {capturing ? '生成中...' : '截屏'}
          </button>

          <button
            onClick={() => refreshData(false)} 
            disabled={loading || capturing}
            className="flex items-center gap-2 px-3 py-1.5 bg-blue-600/90 hover:bg-blue-600 text-white text-xs rounded-lg transition-colors shadow-lg shadow-blue-900/20 font-medium border border-blue-500/50"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            {loading ? '加载中...' : '刷新'}
          </button>
        </div>
      </div>

      {/* AI Analysis Panel */}
      {aiAnalysis && (
        <div className="max-w-[1800px] mx-auto bg-gradient-to-r from-purple-900/20 to-blue-900/20 border border-purple-500/20 p-5 rounded-xl mb-6 animate-fade-in backdrop-blur-sm">
          <h3 className="text-sm font-bold text-purple-300 mb-2 flex items-center gap-2">
            <span className="w-2 h-2 bg-purple-400 rounded-full animate-pulse"></span>
            Gemini 市场洞察
          </h3>
          <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">
            {aiAnalysis}
          </p>
        </div>
      )}

      {/* Legend and Time Range Selector Row */}
      <div className="max-w-[1800px] mx-auto flex flex-col md:flex-row justify-between items-end gap-4 mb-4">
        <div className="w-full md:w-auto">
          <Legend />
        </div>
        
        <div className="bg-gray-800 p-1 rounded-lg border border-gray-700 flex items-center">
           <div className="flex items-center gap-1 px-2 text-gray-400 border-r border-gray-700 mr-1">
             <CalendarClock size={14} />
             <span className="text-xs font-medium hidden sm:block">时间范围</span>
           </div>
           <div className="flex">
             {[7, 10, 15, 20, 30].map(days => (
                <button 
                  key={days}
                  onClick={() => setDaysToShow(days)}
                  className={`text-xs px-3 py-1.5 rounded transition-all font-medium ${
                    daysToShow === days 
                      ? 'bg-blue-600 text-white shadow-sm' 
                      : 'text-gray-400 hover:bg-gray-700 hover:text-gray-200'
                  }`}
                >
                   {days}天
                </button>
             ))}
           </div>
        </div>
      </div>

      {/* Main Heatmap Container - Fixed Height with Scroll */}
      <div className="max-w-[1800px] mx-auto bg-gray-800 rounded-xl shadow-2xl border border-gray-700 relative">
        {/* 
           Important: Fixed height container (h-[calc(100vh-320px)]) allows vertical scrolling WITHIN this div.
           This ensures the 'sticky top-0' header stays visible relative to this container.
           When capturing screenshot, we temporarily remove the height restriction (h-auto) to render full content.
        */}
        <div className={`overflow-auto custom-scrollbar min-h-[500px] ${capturing ? 'h-auto overflow-visible' : 'h-[calc(100vh-320px)]'}`}>
          <div className="min-w-max">
            {/* Table Header */}
            <div className="flex border-b border-gray-700 bg-gray-800 sticky top-0 z-20 shadow-sm">
              <div 
                 className={`sticky left-0 z-30 w-[240px] flex-shrink-0 bg-gray-800 p-3 border-r border-gray-700 flex items-center ${currentView === 'home' ? 'cursor-pointer hover:bg-gray-750 select-none' : ''}`}
                 onClick={currentView === 'home' ? handleSortToggle : undefined}
              >
                 <span className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1 flex items-center gap-1">
                   {currentView === 'favorites' ? '排序 / 收藏 / 指数名称' : '排名 / 指数名称 / 区间涨幅'}
                   {currentView === 'home' && (
                      sortConfig.direction === 'desc' ? <ArrowDown size={12} /> : <ArrowUp size={12} />
                   )}
                 </span>
              </div>

              {dates.map((date, index) => {
                 const showSeparator = isWeekEndSeparator(index);
                 return (
                  <div 
                    key={date} 
                    className={`w-[60px] flex-shrink-0 flex flex-col justify-center items-center p-2 border-r border-gray-700/50 ${showSeparator ? 'border-r-2 border-r-gray-500' : ''} ${index === 0 ? 'bg-gray-750' : ''}`}
                  >
                    <span className={`text-xs font-mono font-bold ${index === 0 ? 'text-blue-400' : 'text-gray-400'}`}>
                      {date.slice(5)}
                    </span>
                    <span className="text-[10px] text-gray-500 mt-0.5">
                       {['周日','周一','周二','周三','周四','周五','周六'][new Date(date).getDay()]}
                    </span>
                  </div>
                 );
              })}
            </div>

            {/* Table Body */}
            {loading ? (
               <div className="h-96 flex items-center justify-center text-gray-500">
                  <RefreshCw className="animate-spin mr-2" /> 正在连接指数行情接口...
               </div>
            ) : displayedSectors.length === 0 ? (
               <div className="h-64 flex flex-col items-center justify-center text-gray-500">
                  {currentView === 'favorites' ? (
                    <>
                      <Heart size={48} className="text-gray-700 mb-4" />
                      <p>您还没有收藏任何指数。</p>
                    </>
                  ) : (
                    <p>暂无数据</p>
                  )}
               </div>
            ) : (
              displayedSectors.map((sector, index) => {
                const isFav = favoriteIds.includes(sector.id);
                const totalDays = sector.history.length;
                const redDays = sector.history.filter(d => d.changePct > 0).length;
                const redRatio = totalDays > 0 ? (redDays / totalDays) * 100 : 0;
                const newest = sector.history[0]?.indexValue || 0;
                const oldest = sector.history[sector.history.length - 1]?.indexValue || 1;
                const totalChangePct = ((newest - oldest) / oldest) * 100;

                return (
                  <div 
                    key={sector.id} 
                    className={`flex border-b border-gray-700 hover:bg-gray-700/30 transition-colors group ${currentView === 'favorites' ? 'cursor-move' : ''}`}
                    draggable={currentView === 'favorites'}
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragEnter={(e) => handleDragEnter(e, index)}
                    onDragEnd={handleDragEnd}
                    onDragOver={(e) => e.preventDefault()}
                  >
                    {/* Sticky Sector Name */}
                    <div className="sticky left-0 z-20 w-[240px] flex-shrink-0 bg-gray-800 group-hover:bg-gray-750 p-2 border-r border-gray-700 flex items-center shadow-[4px_0_12px_-2px_rgba(0,0,0,0.5)] transition-colors gap-3">
                      
                      {currentView === 'home' && (
                        <span className={`text-xs font-mono w-5 text-right ${index < 3 ? 'text-red-400 font-bold' : 'text-gray-600'}`}>
                          {index + 1}
                        </span>
                      )}

                      {currentView === 'favorites' && (
                        <div className="text-gray-600 cursor-grab hover:text-gray-300 p-1">
                          <GripVertical size={16} />
                        </div>
                      )}

                      <button 
                        onClick={() => toggleFavorite(sector.id)}
                        className={`p-1.5 rounded-full transition-all ${isFav ? 'text-yellow-400 bg-yellow-400/10' : 'text-gray-600 hover:text-gray-300 hover:bg-gray-700'}`}
                      >
                        <Star size={14} className={isFav ? 'fill-yellow-400' : ''} />
                      </button>

                      <div className="flex flex-col justify-center flex-grow min-w-0">
                        <div className="flex items-baseline justify-between">
                           <div className="font-medium text-sm text-white truncate pr-2" title={sector.name}>{sector.name}</div>
                           {currentView === 'home' && (
                              <span className={`text-[10px] font-mono ${totalChangePct > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                                 {totalChangePct > 0 ? '+' : ''}{totalChangePct.toFixed(1)}%
                              </span>
                           )}
                        </div>

                        <div 
                          className="mt-1.5 flex items-center gap-2 cursor-help" 
                          title={`区间红盘率: ${redRatio.toFixed(0)}%`}
                        >
                          <div className="h-1 w-full bg-gray-700 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-red-500/80" 
                              style={{ width: `${redRatio}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Heatmap Cells */}
                    {sector.history.map((dayFlow, dIndex) => {
                        const showSeparator = isWeekEndSeparator(dIndex);
                        return (
                          <div 
                            key={dayFlow.date}
                            className={`w-[60px] h-[60px] flex-shrink-0 p-1 border-r border-gray-700/30 flex items-center justify-center relative ${showSeparator ? 'border-r-2 border-r-gray-600' : ''}`}
                            onMouseEnter={(e) => handleMouseEnter(e, dayFlow, sector.name)}
                            onMouseMove={handleMouseMove}
                            onMouseLeave={handleMouseLeave}
                          >
                            <div className={`w-full h-full rounded flex flex-col items-center justify-center cursor-crosshair transition-transform hover:scale-105 ${getIntensityColor(dayFlow.intensity)}`}>
                              <span className="text-[10px] font-bold text-white/90 font-mono leading-tight shadow-black drop-shadow-md">
                                {dayFlow.changePct > 0 ? '+' : ''}{dayFlow.changePct.toFixed(2)}%
                              </span>
                            </div>
                          </div>
                        );
                    })}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
      
      <div className="mt-6 text-center text-gray-600 text-xs pb-8">
          <p>注：API提供实时行情快照，历史趋势为基于实时数据的模拟推演。</p>
      </div>

      <DataTooltip 
        visible={tooltipState.visible}
        x={tooltipState.x}
        y={tooltipState.y}
        data={tooltipState.data}
        sectorName={tooltipState.sectorName}
      />
    </div>
  );
};

export default App;
