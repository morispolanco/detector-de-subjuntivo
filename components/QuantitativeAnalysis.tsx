import React from 'react';
import type { SubjunctiveInstance } from '../types';

interface QuantitativeAnalysisProps {
  results: SubjunctiveInstance[];
}

const QuantitativeAnalysis: React.FC<QuantitativeAnalysisProps> = ({ results }) => {
  if (!results || results.length === 0) {
    return null;
  }

  const totalInstances = results.length;

  const categoryCounts = results.reduce((acc, instance) => {
    const category = instance.categoria || 'Sin categoría';
    acc[category] = (acc[category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const sortedCategories = Object.entries(categoryCounts).sort(([, countA], [, countB]) => countB - countA);

  return (
    <div>
      <h4 className="text-xl font-semibold mb-4 text-cyan-400">Análisis Cuantitativo</h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Total Instances Card */}
        <div className="bg-slate-900/50 p-4 rounded-lg flex flex-col items-center justify-center border border-slate-700">
          <span className="text-5xl font-bold text-cyan-300">{totalInstances}</span>
          <p className="text-slate-400 mt-1">Instancias de Subjuntivo</p>
        </div>
        
        {/* Category Breakdown Card */}
        <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700">
          <h5 className="font-semibold text-slate-200 mb-3 text-center">Desglose por Categoría</h5>
          <ul className="space-y-2">
            {sortedCategories.map(([category, count]) => (
              <li key={category} className="flex justify-between items-center text-sm">
                <span className="text-slate-300">{category}</span>
                <span className="font-mono bg-cyan-900/50 text-cyan-300 text-xs font-bold px-2 py-1 rounded-full">{count}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default QuantitativeAnalysis;