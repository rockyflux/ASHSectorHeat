import React from 'react';
import { createPortal } from 'react-dom';
import { formatMoney, getIntensityLabel, formatIndexValue } from '../utils/formatters';
import { DailyFlowData } from '../types';

interface DataTooltipProps {
  visible: boolean;
  x: number;
  y: number;
  data: DailyFlowData | null;
  sectorName: string;
}

export const DataTooltip: React.FC<DataTooltipProps> = ({ visible, x, y, data, sectorName }) => {
  if (!visible || !data) return null;

  const style: React.CSSProperties = {
    position: 'fixed',
    left: x + 15,
    top: y + 15,
    zIndex: 9999,
  };

  const isRed = data.changePct > 0;

  return createPortal(
    <div style={style} className="bg-gray-900 border border-gray-600 p-3 rounded shadow-2xl pointer-events-none min-w-[160px]">
      <div className="text-sm font-bold text-white mb-1">{sectorName}</div>
      <div className="text-xs text-gray-400 mb-3 border-b border-gray-700 pb-1">{data.date}</div>
      
      <div className="flex justify-between items-center text-xs mb-1">
        <span className="text-gray-400">指数点位:</span>
        <span className="font-mono text-white">{formatIndexValue(data.indexValue)}</span>
      </div>
      
      <div className="flex justify-between items-center text-xs mb-2">
        <span className="text-gray-400">涨跌幅:</span>
        <span className={`font-mono font-bold ${isRed ? 'text-red-400' : 'text-emerald-400'}`}>
          {data.changePct > 0 ? '+' : ''}{data.changePct.toFixed(2)}%
        </span>
      </div>

      <div className="flex justify-between items-center text-xs mb-1">
        <span className="text-gray-400">净流入:</span>
        <span className={`font-mono font-bold ${data.netInflow > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
          {formatMoney(data.netInflow)}
        </span>
      </div>
      
      <div className="flex justify-between items-center text-xs">
        <span className="text-gray-400">流向等级:</span>
        <span className="text-white">{getIntensityLabel(data.intensity)}</span>
      </div>
    </div>,
    document.body
  );
};