import React from 'react';
import { FlowIntensity } from '../types';
import { getIntensityColor, getIntensityLabel } from '../utils/formatters';

const LegendItem: React.FC<{ intensity: FlowIntensity }> = ({ intensity }) => (
  <div className="flex items-center space-x-2">
    <div className={`w-6 h-6 rounded ${getIntensityColor(intensity)} shadow-sm`}></div>
    <span className="text-xs text-gray-400">{getIntensityLabel(intensity)}</span>
  </div>
);

export const Legend: React.FC = () => {
  const levels = [
    FlowIntensity.STRONG_IN,
    FlowIntensity.MEDIUM_IN,
    FlowIntensity.WEAK_IN,
    FlowIntensity.WEAK_OUT,
    FlowIntensity.MEDIUM_OUT,
    FlowIntensity.STRONG_OUT,
  ];

  return (
    <div className="flex flex-wrap gap-4 bg-gray-800 p-4 rounded-lg border border-gray-700 h-full items-center">
      <span className="text-sm font-semibold text-gray-300 mr-2 self-center">指数资金流向:</span>
      {levels.map(level => (
        <LegendItem key={level} intensity={level} />
      ))}
    </div>
  );
};