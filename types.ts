
export enum FlowIntensity {
  STRONG_IN = 'STRONG_IN',
  MEDIUM_IN = 'MEDIUM_IN',
  WEAK_IN = 'WEAK_IN',
  WEAK_OUT = 'WEAK_OUT',
  MEDIUM_OUT = 'MEDIUM_OUT',
  STRONG_OUT = 'STRONG_OUT',
}

export interface DailyFlowData {
  date: string; // YYYY-MM-DD
  netInflow: number; // In Yuan (CNY)
  intensity: FlowIntensity;
  indexValue: number; // The closing index points/price
  changePct: number; // Percentage change (+/-)
}

export interface Sector {
  id: string;
  name: string;
  marketCap: number; // In Billions (CNY)
  turnover: number; // Turnover in Yuan (CNY)
  history: DailyFlowData[]; // Array of daily data, 0 is newest
}

export interface MarketIndex {
  id: string;
  name: string;
  currentValue: number;
  changePct: number;
  changeAmount: number;
}

export interface MarketAnalysisResponse {
  summary: string;
  hotSectors: string[];
  riskSectors: string[];
}
