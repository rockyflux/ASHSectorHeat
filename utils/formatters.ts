import { FlowIntensity } from '../types';

export const formatMoney = (amount: number): string => {
  const absAmount = Math.abs(amount);
  let formatted = '';

  if (absAmount >= 100000000) {
    formatted = (absAmount / 100000000).toFixed(2) + '亿';
  } else if (absAmount >= 10000) {
    formatted = (absAmount / 10000).toFixed(2) + '万';
  } else {
    formatted = absAmount.toFixed(0);
  }

  return (amount < 0 ? '-' : '+') + formatted;
};

export const formatMarketCap = (cap: number): string => {
  return (cap / 100000000).toFixed(0) + '亿';
};

export const formatTurnover = (val: number): string => {
  if (val >= 100000000) {
    return (val / 100000000).toFixed(1) + '亿';
  }
  if (val >= 10000) {
    return (val / 10000).toFixed(1) + '万';
  }
  return val.toFixed(0);
};

export const formatIndexValue = (val: number): string => {
  return val.toFixed(2);
};

export const getIntensityColor = (intensity: FlowIntensity): string => {
  switch (intensity) {
    case FlowIntensity.STRONG_IN:
      return 'bg-red-700 text-white';
    case FlowIntensity.MEDIUM_IN:
      return 'bg-red-500 text-white';
    case FlowIntensity.WEAK_IN:
      return 'bg-red-400/80 text-white'; // Slightly transparent for weak
    case FlowIntensity.WEAK_OUT:
      return 'bg-emerald-400/80 text-white';
    case FlowIntensity.MEDIUM_OUT:
      return 'bg-emerald-500 text-white';
    case FlowIntensity.STRONG_OUT:
      return 'bg-emerald-700 text-white';
    default:
      return 'bg-gray-700 text-gray-300';
  }
};

export const getIntensityLabel = (intensity: FlowIntensity): string => {
  switch (intensity) {
    case FlowIntensity.STRONG_IN: return '强入';
    case FlowIntensity.MEDIUM_IN: return '中入';
    case FlowIntensity.WEAK_IN: return '弱入';
    case FlowIntensity.WEAK_OUT: return '弱出';
    case FlowIntensity.MEDIUM_OUT: return '中出';
    case FlowIntensity.STRONG_OUT: return '强出';
    default: return '-';
  }
};

export const calculateIntensity = (inflow: number): FlowIntensity => {
  // Thresholds in absolute value (Yuan)
  const STRONG_THRESHOLD = 2000000000; // 2 Billion
  const MEDIUM_THRESHOLD = 500000000;  // 500 Million

  if (inflow > STRONG_THRESHOLD) return FlowIntensity.STRONG_IN;
  if (inflow > MEDIUM_THRESHOLD) return FlowIntensity.MEDIUM_IN;
  if (inflow > 0) return FlowIntensity.WEAK_IN;
  if (inflow < -STRONG_THRESHOLD) return FlowIntensity.STRONG_OUT;
  if (inflow < -MEDIUM_THRESHOLD) return FlowIntensity.MEDIUM_OUT;
  return FlowIntensity.WEAK_OUT;
};