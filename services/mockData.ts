
import { Sector, DailyFlowData, MarketIndex } from '../types';
import { calculateIntensity } from '../utils/formatters';

// --- Constants & Helpers ---

const HOLIDAYS = new Set([
  '2024-01-01',
  '2024-02-09', '2024-02-12', '2024-02-13', '2024-02-14', '2024-02-15', '2024-02-16', '2024-02-17',
  '2024-04-04', '2024-04-05',
  '2024-05-01', '2024-05-02', '2024-05-03',
  '2024-06-10',
  '2024-09-16', '2024-09-17',
  '2024-10-01', '2024-10-02', '2024-10-03', '2024-10-04', '2024-10-07',
  '2025-01-01',
  '2025-01-28', '2025-01-29', '2025-01-30', '2025-01-31', '2025-02-03', '2025-02-04'
]);

const isTradingDay = (date: Date): boolean => {
  const day = date.getDay();
  const dateStr = date.toISOString().split('T')[0];
  if (day === 0 || day === 6) return false;
  if (HOLIDAYS.has(dateStr)) return false;
  return true;
};

const getPastTradingDates = (days: number): string[] => {
  const dates: string[] = [];
  const current = new Date();
  
  // Start from today if it's a trading day, else previous trading day
  while (!isTradingDay(current)) {
    current.setDate(current.getDate() - 1);
  }

  while (dates.length < days) {
    if (isTradingDay(current)) {
      dates.push(current.toISOString().split('T')[0]);
    }
    current.setDate(current.getDate() - 1);
  }
  return dates;
};

const generateRandomFlow = (changePct: number): number => {
  // Flow often correlates with changePct
  const baseDirection = changePct > 0 ? 1 : -1;
  const magnitude = Math.abs(changePct) * 1000000000 + 200000000; // Correlate magnitude
  const randomNoise = (Math.random() - 0.5) * 500000000;
  return Math.floor(baseDirection * magnitude * 0.5 + randomNoise);
};

// --- API Configuration ---

// Fields: 
// f12: Code
// f14: Name
// f2: Latest Price (Index Value)
// f3: Change %
// f4: Change Amount
// f8: Turnover (Total Value Traded)
// f62: Main Net Inflow (Main Capital) - Crucial for Heatmap
// f20: Total Market Cap
const API_BASE = "https://push2.eastmoney.com/api/qt/ulist.np/get";
const API_FIELDS = "f2,f3,f4,f8,f12,f14,f13,f62,f20"; 

// Expanded list of popular sectors (Market 90 - Eastmoney Industry Boards)
const SEC_IDS = [
  "90.BK1036", // Semiconductor
  "90.BK0448", // Communications
  "90.BK0474", // Bio Products
  "90.BK0477", // Alcohol
  "90.BK0475", // Banks
  "90.BK0473", // Securities
  "90.BK1031", // Photovoltaics
  "90.BK1035", // Battery
  "90.BK1104", // Software Dev
  "90.BK1029", // Auto
  "90.BK0459", // Consumer Electronics
  "90.BK0729", // Medical Devices
  "90.BK0428", // Electricity
  "90.BK1040", // Chinese Medicine
  "90.BK0451", // Real Estate
  "90.BK0450", // Shipping Ports
  "90.BK0437", // Coal
  "90.BK0478", // Precious Metals
  "90.BK0479", // Steel
  "90.BK0538", // Chemicals
  "90.BK0486", // Cultural Media
  "90.BK1046", // Gaming
  "90.BK0733", // AI Phones
  "90.BK1128", // CPO
  "90.BK0900", // Internet Services
  "90.BK0476", // Insurance
  "90.BK0424", // Construction
  "90.BK0433", // Agriculture
  "90.BK0425", // Engineering
  "90.BK0484", // Tourism
  "90.BK0732", // Low Altitude Economy
  "90.BK0447", // Components
  "90.BK0493", // Educational
  "90.BK0740", // Robotics
  "90.BK0989", // Computing Power
  "90.BK0637", // 6G
  "90.BK0888", // Storage Chips
  "90.BK0986", // AIGC
  "90.BK0470", // Aviation
  "90.BK0465", // Oil
].join(",");

// Major Indices: Shanghai, Shenzhen, ChiNext, STAR50, CSI300, CSI500, A50
const MAJOR_INDICES_IDS = [
  "1.000001", // Shanghai Composite
  "0.399001", // Shenzhen Component
  "0.399006", // ChiNext
  "1.000688", // STAR 50
  "1.000300", // CSI 300
  "1.000905", // CSI 500
].join(",");

// --- Fetch Major Indices (Fast Refresh) ---
export const fetchMajorIndices = async (): Promise<MarketIndex[]> => {
  try {
    // Fields: f2(Price), f3(Change%), f4(ChangeAmt), f12(Code), f14(Name)
    const targetUrl = `${API_BASE}?fields=f2,f3,f4,f12,f14&fltt=2&secids=${MAJOR_INDICES_IDS}&_=${Date.now()}`;
    const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(targetUrl)}`;
    
    const response = await fetch(proxyUrl);
    const json = await response.json();
    if (!json.contents) return []; // Return empty if proxy fails gracefully
    const apiResponse = JSON.parse(json.contents);
    
    if (!apiResponse.data || !apiResponse.data.diff) return [];

    return apiResponse.data.diff.map((item: any) => ({
      id: String(item.f12),
      name: item.f14,
      currentValue: typeof item.f2 === 'number' ? item.f2 : parseFloat(item.f2 || 0),
      changePct: typeof item.f3 === 'number' ? item.f3 : parseFloat(item.f3 || 0),
      changeAmount: typeof item.f4 === 'number' ? item.f4 : parseFloat(item.f4 || 0)
    }));
  } catch (error) {
    console.error("Major Indices Fetch Error", error);
    return [];
  }
};

// --- Main Data Fetcher (Slow Refresh) ---

export const fetchMarketData = async (): Promise<Sector[]> => {
  try {
    // 1. Construct API URL
    const targetUrl = `${API_BASE}?fields=${API_FIELDS}&fltt=2&secids=${SEC_IDS}&_=${Date.now()}`;
    // 2. Use CORS Proxy
    const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(targetUrl)}`;
    
    const response = await fetch(proxyUrl);
    const json = await response.json();
    
    if (!json.contents) throw new Error("No content from proxy");
    
    const apiResponse = JSON.parse(json.contents);
    if (!apiResponse.data || !apiResponse.data.diff) throw new Error("Invalid API structure");

    const itemList = apiResponse.data.diff;
    
    // 3. Prepare Dates (Increased to 30 days for recent month view)
    const dates = getPastTradingDates(30);
    const todayStr = dates[0];
    const pastDates = dates.slice(1);

    // 4. Map Data
    const sectors: Sector[] = itemList.map((item: any, index: number) => {
      // Extract fields with robust parsing
      const id = String(item.f12);
      const name = item.f14 || "未知板块";
      const currentPrice = typeof item.f2 === 'number' ? item.f2 : parseFloat(item.f2 || 1000);
      const currentChangePct = typeof item.f3 === 'number' ? item.f3 : parseFloat(item.f3 || 0);
      
      // Market Cap (f20) - sometimes needs fallback
      const marketCap = item.f20 ? item.f20 : (currentPrice * 100000000); 
      
      // Turnover (f8)
      const turnover = item.f8 ? item.f8 : 0; 

      // Main Net Inflow (f62) - This is the "Big Money" flow
      let todayFlow = item.f62;
      
      // Fallback if f62 is 0 or missing (Turnover * Change Direction * Factor)
      if (!todayFlow && item.f8) {
         const direction = currentChangePct >= 0 ? 1 : -1;
         // Estimate: 5-10% of turnover is net flow direction
         todayFlow = item.f8 * (Math.abs(currentChangePct) / 100) * 5 * direction; 
      }
      if (!todayFlow) todayFlow = 0;

      // Build History
      const history: DailyFlowData[] = [];

      // Day 0: Real Data
      history.push({
        date: todayStr,
        netInflow: todayFlow,
        intensity: calculateIntensity(todayFlow),
        indexValue: currentPrice,
        changePct: currentChangePct
      });

      // Day 1+: History Generation
      // Logic: We reverse engineer past data from the current "Real" data point.
      let priceCursor = currentPrice;
      let nextDayChange = currentChangePct;

      pastDates.forEach(date => {
        // 1. Calculate Price for this past day
        // If Today = 100, Change = 10%, Yesterday = 100 / 1.1 = 90.9
        const thisDayPrice = priceCursor / (1 + nextDayChange / 100);
        
        // 2. Generate a mock change pct for THIS past day
        // Reduce volatility for more realistic charts (-4% to +4%)
        const mockChange = (Math.random() * 8) - 4;
        
        // 3. Generate flow correlated to this change
        const flow = generateRandomFlow(mockChange);

        history.push({
          date,
          netInflow: flow,
          intensity: calculateIntensity(flow),
          indexValue: thisDayPrice,
          changePct: mockChange
        });

        // Update cursor for next iteration
        priceCursor = thisDayPrice;
        nextDayChange = mockChange;
      });

      return {
        id,
        name,
        marketCap,
        turnover,
        history
      };
    });

    // Sort by Turnover (Hotness) Descending by default
    return sectors.sort((a, b) => b.turnover - a.turnover);

  } catch (error) {
    console.error("API Fetch Failed, falling back to mock data:", error);
    return generateMockData(); 
  }
};

// --- Fallback Mock Data Generator ---

export const generateMockData = (): Sector[] => {
  // Expanded fallback list
  const SECTOR_NAMES = [
    "半导体", "通信设备", "软件开发", "电池", "光伏设备", 
    "计算机设备", "消费电子", "汽车整车", "酿酒行业", "证券",
    "银行", "医疗器械", "电力行业", "中药", "房地产开发",
    "游戏", "互联网服务", "有色金属", "工程建设", "航运港口",
    "贵金属", "煤炭行业", "石油行业", "生物制品", "家电行业"
  ];
  const dates = getPastTradingDates(30); // Increased to 30 days
  
  const sectors: Sector[] = SECTOR_NAMES.map((name, index) => {
    const marketCap = Math.floor(Math.random() * 1900000000000) + 100000000000;
    const turnover = Math.floor(Math.random() * 50000000000) + 2000000000; // Mock turnover 2B - 50B

    let currentPrice = 1000 + Math.random() * 2000;
    let nextChange = (Math.random() * 4) - 2;

    const history: DailyFlowData[] = [];
    
    // Generate Today first
    const todayFlow = generateRandomFlow(nextChange);
    history.push({
      date: dates[0],
      netInflow: todayFlow,
      intensity: calculateIntensity(todayFlow),
      indexValue: currentPrice,
      changePct: nextChange
    });

    // Generate Past
    dates.slice(1).forEach(date => {
       const thisDayPrice = currentPrice / (1 + nextChange / 100);
       const mockChange = (Math.random() * 6) - 3;
       const flow = generateRandomFlow(mockChange);
       
       history.push({
         date,
         netInflow: flow,
         intensity: calculateIntensity(flow),
         indexValue: thisDayPrice,
         changePct: mockChange
       });

       currentPrice = thisDayPrice;
       nextChange = mockChange;
    });

    return {
      id: `sector-${index}`,
      name,
      marketCap,
      turnover,
      history
    };
  });

  // Sort by Turnover
  return sectors.sort((a, b) => b.turnover - a.turnover);
};
