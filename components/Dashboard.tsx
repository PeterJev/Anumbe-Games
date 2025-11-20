import React from 'react';
import { GameState } from '../types';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Smile, Wallet } from 'lucide-react';

interface DashboardProps {
  gameState: GameState;
  theme: 'light' | 'dark';
}

const BRAND = {
  GREEN: '#0F9D58',
  BLUE: '#4285F4',
  RED: '#DB4437',
  YELLOW: '#F4B400',
  GREY: '#656565',
};

const MetricCard: React.FC<{ title: string; value: string; subtext?: string; icon: React.ReactNode; color: string; theme: 'light' | 'dark' }> = ({ title, value, subtext, icon, color, theme }) => (
  <div className={`border-l-4 p-6 rounded-lg shadow-lg flex items-center justify-between transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-800' : 'bg-white'}`} style={{ borderLeftColor: color }}>
    <div className="min-w-0">
      <p className={`text-sm uppercase font-bold tracking-wider ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>{title}</p>
      <h3 className={`text-3xl font-bold mt-2 truncate ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{value}</h3>
      {subtext && <p className={`text-xs mt-1 font-mono ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>{subtext}</p>}
    </div>
    <div className={`p-4 rounded-full shrink-0 ml-4 ${theme === 'dark' ? 'bg-slate-700/50 text-slate-200' : 'bg-gray-100 text-slate-600'}`}>
      {icon}
    </div>
  </div>
);

const Dashboard: React.FC<DashboardProps> = ({ gameState, theme }) => {
  // Calculate Happiness color
  const getHappinessColor = (val: number) => {
    if (val > 70) return BRAND.GREEN;
    if (val > 40) return BRAND.YELLOW;
    return BRAND.RED;
  };

  return (
    <div className="space-y-6">
      {/* Top Metrics - Simplified to just Net Worth and Happiness */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <MetricCard 
          title="Net Worth" 
          value={`₦${gameState.balance.toLocaleString()}`} 
          subtext={gameState.balance < 0 ? "IN DEBT" : "LIQUID"}
          icon={<Wallet size={32} />}
          color={gameState.balance < 0 ? BRAND.RED : BRAND.GREEN}
          theme={theme}
        />
        
        <div className={`border-l-4 p-6 rounded-lg shadow-lg flex flex-col justify-between transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-800' : 'bg-white'}`} style={{ borderLeftColor: BRAND.YELLOW }}>
          <div className="flex justify-between items-start mb-2">
            <div>
               <p className={`text-sm uppercase font-bold tracking-wider ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Happiness Index</p>
               <h3 className={`text-3xl font-bold mt-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{gameState.happiness}/100</h3>
            </div>
            <Smile size={32} style={{ color: BRAND.YELLOW }} />
          </div>
          <div className={`w-full h-3 rounded-full overflow-hidden mt-2 ${theme === 'dark' ? 'bg-slate-700' : 'bg-gray-200'}`}>
            <div 
              className="h-full transition-all duration-500" 
              style={{ width: `${gameState.happiness}%`, backgroundColor: getHappinessColor(gameState.happiness) }}
            />
          </div>
        </div>
      </div>

      {/* Wealth Chart - Full Width */}
      <div className={`p-6 rounded-lg shadow-lg border transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-800 border-slate-700' : 'bg-white border-gray-200'}`}>
        <div className="flex justify-between items-center mb-6">
          <h4 className={`text-sm font-bold uppercase tracking-wider ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Financial Growth Trajectory</h4>
          <span className={`text-xs font-mono ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>2023 - 2026</span>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={gameState.history} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={BRAND.GREEN} stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={BRAND.GREEN} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#334155' : '#e2e8f0'} vertical={false} />
              <XAxis 
                dataKey="turn" 
                stroke="#94a3b8" 
                tick={{fontSize: 12}} 
                tickFormatter={(val) => `M${val}`}
              />
              <YAxis 
                stroke="#94a3b8" 
                tick={{fontSize: 12}} 
                tickFormatter={(val) => `₦${val/1000}k`} 
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: theme === 'dark' ? '#1e293b' : '#ffffff', 
                  borderColor: theme === 'dark' ? '#475569' : '#e2e8f0', 
                  color: theme === 'dark' ? '#f1f5f9' : '#1e293b', 
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }}
                formatter={(value: number) => [`₦${value.toLocaleString()}`, "Net Worth"]}
                labelFormatter={(label) => `Month ${label}`}
              />
              <Area 
                type="monotone" 
                dataKey="balance" 
                stroke={BRAND.GREEN} 
                strokeWidth={3}
                fillOpacity={1} 
                fill="url(#colorBalance)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;