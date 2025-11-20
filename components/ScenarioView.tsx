import React, { useState } from 'react';
import { Scenario } from '../types';
import { ArrowRight, BrainCircuit, Info, Globe, Radio, Megaphone, TrendingUp, TrendingDown } from 'lucide-react';

interface ScenarioViewProps {
  scenario: Scenario;
  onMakeChoice: (choiceId: string) => void;
  loading: boolean;
  theme: 'light' | 'dark';
}

const BRAND = {
  GREEN: '#0F9D58',
  BLUE: '#4285F4',
  RED: '#DB4437',
  YELLOW: '#F4B400',
};

const ScenarioView: React.FC<ScenarioViewProps> = ({ scenario, onMakeChoice, loading, theme }) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const handleSelect = (id: string) => {
    setSelectedId(id);
  };

  const handleConfirm = () => {
    if (selectedId) {
      onMakeChoice(selectedId);
      setSelectedId(null);
    }
  };

  // Breaking News Styling
  const isNews = scenario.isBreakingNews;
  const isGoodNews = scenario.newsType === 'GOOD';
  const isBadNews = scenario.newsType === 'BAD';

  // Gradient calculation based on specific brand colors
  let headerStyle = {};
  let borderColor = "";
  
  // For the main card, we use gradients but ensure text readability
  // Default: Slate/Blue mix
  // News: Specific Brand Colors
  
  if (isNews) {
    if (isGoodNews) {
        headerStyle = { background: `linear-gradient(135deg, ${BRAND.GREEN}, #065f46)` };
        borderColor = BRAND.GREEN;
    } else if (isBadNews) {
        headerStyle = { background: `linear-gradient(135deg, ${BRAND.RED}, #7f1d1d)` };
        borderColor = BRAND.RED;
    } else {
        headerStyle = { background: `linear-gradient(135deg, ${BRAND.BLUE}, #1e3a8a)` };
        borderColor = BRAND.BLUE;
    }
  } else {
    // Standard Scenario
    if (theme === 'dark') {
         headerStyle = { background: `linear-gradient(135deg, #1e293b, #0f172a)` };
         borderColor = '#334155';
    } else {
         headerStyle = { background: `linear-gradient(135deg, #ffffff, #f8fafc)` };
         borderColor = '#e2e8f0';
    }
  }

  // Text colors depend on the background (News always has dark heavy bg with white text, Normal adapts)
  const isStandard = !isNews;
  const cardTextColor = isStandard && theme === 'light' ? 'text-slate-900' : 'text-white';
  const descTextColor = isStandard && theme === 'light' ? 'text-slate-600' : 'text-slate-300';

  return (
    <div 
        className={`rounded-xl p-6 md:p-8 shadow-2xl border-2 relative overflow-hidden transition-all duration-500`}
        style={{ ...headerStyle, borderColor: borderColor }}
    >
      
      {/* Breaking News Banner */}
      {isNews && (
        <div className="absolute top-0 left-0 right-0 text-white text-xs font-bold uppercase tracking-widest py-1 px-4 flex justify-between items-center animate-pulse" style={{ backgroundColor: BRAND.RED }}>
            <span className="flex items-center gap-2"><Radio size={14} /> BREAKING NEWS • LIVE UPDATE • 2025</span>
            <span>LAGOS, NG</span>
        </div>
      )}

      {/* Decorative bg element */}
      <div className="absolute top-0 right-0 -mt-4 -mr-4 w-32 h-32 bg-white/5 rounded-full blur-3xl"></div>

      <div className={`mb-6 ${isNews ? 'mt-6' : ''}`}>
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {!isNews && (
            <span className={`px-3 py-1 text-xs font-bold uppercase rounded-full border flex items-center gap-1 ${theme === 'dark' ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30' : 'bg-indigo-50 text-indigo-600 border-indigo-200'}`}>
                <BrainCircuit size={12} /> Daily Reality
            </span>
          )}
          {isNews && (
             <span className="px-3 py-1 text-white text-xs font-bold uppercase rounded-full flex items-center gap-1 shadow-lg" style={{ backgroundColor: BRAND.RED }}>
                <Megaphone size={12} /> Economic Alert
            </span>
          )}
          {scenario.relatedSDGs && scenario.relatedSDGs.map((sdg, idx) => (
             <span key={idx} className={`px-3 py-1 text-xs font-bold uppercase rounded-full border flex items-center gap-1 ${theme === 'dark' || isNews ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-emerald-50 text-emerald-600 border-emerald-200'}`}>
                <Globe size={12} /> {sdg}
             </span>
          ))}
        </div>

        <h2 className={`text-2xl md:text-3xl font-bold mb-4 leading-tight font-serif tracking-wide ${cardTextColor}`}>
            {scenario.title}
        </h2>
        <p className={`text-lg leading-relaxed font-light ${descTextColor}`}>
            {scenario.description}
        </p>
        
        {/* Visual Indicator for Impact */}
        {isNews && (
            <div className={`mt-4 p-4 rounded-lg border flex items-center gap-4 bg-black/20 border-white/10`}>
                {isGoodNews ? <TrendingUp style={{ color: BRAND.GREEN }} size={32} /> : isBadNews ? <TrendingDown style={{ color: BRAND.RED }} size={32} /> : <Info style={{ color: BRAND.BLUE }} size={32} />}
                <div>
                    <h4 className="font-bold" style={{ color: isGoodNews ? BRAND.GREEN : isBadNews ? BRAND.RED : BRAND.BLUE }}>
                        {isGoodNews ? "Opportunity Alert!" : isBadNews ? "Economic Hit!" : "Market Update"}
                    </h4>
                    <p className="text-sm text-slate-300">The market is reacting. Choose wisely.</p>
                </div>
            </div>
        )}

        {scenario.educationalTip && !isNews && (
          <div className={`mt-4 p-3 border-l-2 rounded-r flex items-start gap-3 ${theme === 'dark' ? 'bg-slate-700/30 border-blue-400' : 'bg-blue-50 border-blue-500'}`}>
            <Info className={theme === 'dark' ? 'text-blue-400' : 'text-blue-500'} size={18} />
            <p className={`text-sm italic ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>"{scenario.educationalTip}"</p>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {scenario.choices.map((choice) => (
          <button
            key={choice.id}
            onClick={() => handleSelect(choice.id)}
            disabled={loading}
            className={`w-full text-left p-5 rounded-lg border transition-all duration-200 group relative
              ${selectedId === choice.id 
                 ? 'text-white shadow-lg scale-[1.01]' 
                 : theme === 'dark' || isNews 
                    ? 'bg-slate-800/50 border-slate-700 text-slate-300 hover:bg-slate-800' 
                    : 'bg-white border-gray-200 text-slate-700 hover:bg-gray-50 hover:border-gray-300'
              }
            `}
            style={selectedId === choice.id ? { backgroundColor: BRAND.BLUE, borderColor: BRAND.BLUE } : {}}
          >
            <div className="flex justify-between items-center">
              <span className="font-medium text-lg">{choice.text}</span>
              {selectedId === choice.id && <div className="w-3 h-3 bg-white rounded-full animate-pulse" />}
            </div>
          </button>
        ))}
      </div>

      <div className="mt-8 flex justify-end">
        <button
          onClick={handleConfirm}
          disabled={!selectedId || loading}
          className={`
            flex items-center px-8 py-3 rounded-full font-bold text-lg transition-all duration-300
            ${!selectedId || loading 
              ? 'bg-slate-500/20 text-slate-500 cursor-not-allowed' 
              : 'text-white hover:shadow-lg hover:-translate-y-0.5'
            }
          `}
          style={selectedId && !loading ? { background: `linear-gradient(to right, ${BRAND.GREEN}, #065f46)` } : {}}
        >
          {loading ? 'Processing Decision...' : 'Confirm Decision'}
          {!loading && <ArrowRight className="ml-2" size={20} />}
        </button>
      </div>
    </div>
  );
};

export default ScenarioView;