import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameState, PersonaType, Scenario, TurnResult, Notification } from './types';
import { generateScenario, evaluateChoice } from './services/geminiService';
import Dashboard from './components/Dashboard';
import ScenarioView from './components/ScenarioView';
import NotificationSystem from './components/NotificationSystem';
import { BookOpen, RefreshCcw, Award, Trophy, Briefcase, ShoppingBag, GraduationCap, Globe, Sun, Moon } from 'lucide-react';

const INITIAL_STATE: GameState = {
  isGameActive: false,
  turn: 1,
  maxTurns: 12, // 4 Levels x 3 Turns
  persona: null,
  balance: 0,
  monthlyIncome: 0,
  monthlyExpenses: 0,
  happiness: 50,
  creditScore: 600,
  savings: 0,
  debt: 0,
  history: [],
  currentScenario: null,
  notifications: [],
  isLoading: false,
  gameOver: false,
};

const BRAND = {
  GREEN: '#0F9D58',
  BLUE: '#4285F4',
  RED: '#DB4437',
  YELLOW: '#F4B400',
  GREY: '#656565',
  DARK_BG: '#0f172a',
  WHITE: '#FFFFFF'
};

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(INITIAL_STATE);
  const [lastResult, setLastResult] = useState<TurnResult | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const dashboardRef = useRef<HTMLDivElement>(null);

  // Determine current level info for UI
  const getCurrentLevelInfo = (turn: number) => {
    const t = Math.min(turn, 12);
    if (t <= 3) return { level: 1, title: "Economic Stability", sdg: "SDG 8: Decent Work" };
    if (t <= 6) return { level: 2, title: "Health & Welfare", sdg: "SDG 3: Good Health" };
    if (t <= 9) return { level: 3, title: "Innovation", sdg: "SDG 9: Innovation" };
    return { level: 4, title: "Community", sdg: "SDG 11: Sust. Cities" };
  };

  const addNotification = useCallback((title: string, message: string, type: Notification['type']) => {
    const id = Math.random().toString(36).substr(2, 9);
    setGameState(prev => ({
      ...prev,
      notifications: [...prev.notifications, { id, title, message, type }]
    }));
    
    setTimeout(() => {
      setGameState(prev => ({
        ...prev,
        notifications: prev.notifications.filter(n => n.id !== id)
      }));
    }, 4000);
  }, []);

  const dismissNotification = (id: string) => {
    setGameState(prev => ({
      ...prev,
      notifications: prev.notifications.filter(n => n.id !== id)
    }));
  };

  const startGame = (persona: PersonaType) => {
    let initialBalance = 0;
    let initialIncome = 0;
    let initialExpenses = 0;

    switch (persona) {
      case PersonaType.CORPER:
        initialBalance = 20000;
        initialIncome = 77000; 
        initialExpenses = 45000;
        break;
      case PersonaType.VENDOR:
        initialBalance = 150000;
        initialIncome = 200000; 
        initialExpenses = 150000; 
        break;
      case PersonaType.TECH_BRO:
        initialBalance = 1200000;
        initialIncome = 950000;
        initialExpenses = 600000;
        break;
    }

    setGameState({
      ...INITIAL_STATE,
      isGameActive: true,
      persona,
      balance: initialBalance,
      monthlyIncome: initialIncome,
      monthlyExpenses: initialExpenses,
      history: [{ turn: 0, balance: initialBalance, happiness: 50 }],
    });
    
    addNotification("Welcome", "Level 1: Economic Stability Started.", "info");
  };

  const fetchNextScenario = useCallback(async () => {
    setGameState(prev => ({ ...prev, isLoading: true }));
    const scenario = await generateScenario(gameState);
    setGameState(prev => ({ 
      ...prev, 
      currentScenario: scenario, 
      isLoading: false 
    }));
  }, [gameState.turn, gameState.persona]);

  useEffect(() => {
    if (gameState.isGameActive && !gameState.currentScenario && !gameState.gameOver && !gameState.isLoading) {
      fetchNextScenario();
    }
  }, [gameState.isGameActive, gameState.currentScenario, gameState.gameOver, fetchNextScenario, gameState.isLoading]);

  const handleChoice = async (choiceId: string) => {
    if (!gameState.currentScenario) return;

    setGameState(prev => ({ ...prev, isLoading: true }));
    
    const result = await evaluateChoice(choiceId, gameState.currentScenario, gameState);
    setLastResult(result);

    const income = gameState.monthlyIncome;
    const expenses = gameState.monthlyExpenses;
    const choiceImpact = result.balanceChange;

    setGameState(prev => {
      const newBalance = prev.balance + income - expenses + choiceImpact;
      const newHappiness = Math.max(0, Math.min(100, prev.happiness + result.happinessChange));
      const newCredit = Math.max(300, Math.min(850, prev.creditScore + result.creditScoreChange));
      const nextTurn = prev.turn + 1;
      
      const isGameOver = nextTurn > prev.maxTurns || newBalance < -500000; // Increased debt limit
      const gameOverReason = newBalance < -500000 ? "Insolvency" : "Course Completed";

      return {
        ...prev,
        balance: newBalance,
        happiness: newHappiness,
        creditScore: newCredit,
        turn: nextTurn,
        history: [...prev.history, { turn: nextTurn, balance: newBalance, happiness: newHappiness }],
        currentScenario: null,
        isLoading: false,
        gameOver: isGameOver,
        gameOverReason: isGameOver ? gameOverReason : undefined
      };
    });

    setTimeout(() => {
        addNotification("Monthly Flow", `In: ₦${income/1000}k | Out: ₦${expenses/1000}k`, "income");
    }, 500);

    if (choiceImpact !== 0) {
         setTimeout(() => {
            addNotification(choiceImpact > 0 ? "Windfall" : "Payment", `${choiceImpact > 0 ? '+' : ''}₦${choiceImpact.toLocaleString()}`, choiceImpact > 0 ? "income" : "expense");
        }, 1500);
    }

    setTimeout(() => {
        dashboardRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const resetGame = () => {
    setGameState(INITIAL_STATE);
    setLastResult(null);
  };

  // --- REPORT CARD LOGIC ---
  const calculateGrade = () => {
    const { balance, happiness, creditScore, gameOverReason } = gameState;
    
    if (gameOverReason === "Insolvency") return { grade: "F", comment: "Expelled due to Bankruptcy." };
    if (happiness < 30) return { grade: "F", comment: "Failed: Mental health collapse." };

    // Scoring System
    let score = 0;
    
    // Financial Score (0-40)
    if (balance > 500000) score += 40;
    else if (balance > 100000) score += 30;
    else if (balance > 0) score += 20;
    else score += 10;

    // Happiness Score (0-30)
    if (happiness > 80) score += 30;
    else if (happiness > 60) score += 20;
    else if (happiness > 40) score += 10;

    // Credit Score (0-30)
    if (creditScore > 750) score += 30;
    else if (creditScore > 650) score += 20;
    else if (creditScore > 500) score += 10;

    if (score >= 90) return { grade: "A", comment: "Distinction! You conquered the economy." };
    if (score >= 75) return { grade: "B", comment: "Upper Credit. Solid financial management." };
    if (score >= 60) return { grade: "C", comment: "Lower Credit. You survived." };
    if (score >= 50) return { grade: "D", comment: "Pass. Barely stayed afloat." };
    return { grade: "F", comment: "Fail. Try again." };
  };

  const renderReportCard = () => {
    const { grade, comment } = calculateGrade();
    const getGradeColor = (g: string) => {
        if (g === 'A') return 'text-[#0F9D58] border-[#0F9D58]';
        if (g === 'B') return 'text-[#4285F4] border-[#4285F4]';
        if (g === 'C') return 'text-[#F4B400] border-[#F4B400]';
        if (g === 'D') return 'text-orange-400 border-orange-500';
        return 'text-[#DB4437] border-[#DB4437]';
    };

    return (
      <div className={`max-w-xl mx-auto mt-8 rounded-xl shadow-2xl overflow-hidden transition-colors duration-300 ${isDarkMode ? 'bg-white text-slate-900' : 'bg-white text-slate-900 border border-gray-200'}`}>
        <div className={`p-6 text-center border-b-4 ${isDarkMode ? 'bg-[#0f172a] border-slate-800' : 'bg-white border-gray-100'}`}>
            <div className={`flex justify-center gap-2 mb-2 ${isDarkMode ? 'text-slate-400' : 'text-gray-500'}`}>
                <Globe size={20} /> 
                <span className="uppercase tracking-widest font-bold text-xs pt-0.5">Naija Finance Quest</span>
            </div>
            <h2 className={`text-3xl font-serif font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Official Report Sheet</h2>
            <p className="text-slate-400 text-sm mt-1">Session 2023-2026</p>
        </div>

        <div className="p-8 flex flex-col items-center">
             <div className={`w-32 h-32 flex items-center justify-center rounded-full border-8 text-6xl font-black mb-6 ${getGradeColor(grade)}`}>
                {grade}
             </div>
             <p className="text-xl font-bold text-slate-800 mb-2 text-center">"{comment}"</p>
             
             <div className="w-full grid grid-cols-3 gap-4 mt-6 text-center divide-x divide-slate-200">
                <div>
                    <span className="block text-xs font-bold text-slate-500 uppercase">Net Worth</span>
                    <span className="text-lg font-mono font-bold text-slate-800">₦{gameState.balance.toLocaleString()}</span>
                </div>
                <div>
                    <span className="block text-xs font-bold text-slate-500 uppercase">Credit</span>
                    <span className="text-lg font-mono font-bold text-slate-800">{gameState.creditScore}</span>
                </div>
                <div>
                    <span className="block text-xs font-bold text-slate-500 uppercase">Happiness</span>
                    <span className="text-lg font-mono font-bold text-slate-800">{gameState.happiness}/100</span>
                </div>
             </div>

             <div className="mt-8 w-full bg-slate-50 p-4 rounded border border-slate-200 text-xs text-slate-500 italic text-center">
                "Education is the most powerful weapon which you can use to change the world." - Nelson Mandela
             </div>

             <button
                onClick={resetGame}
                className={`mt-8 w-full py-3 text-white rounded-lg font-bold transition-colors flex items-center justify-center gap-2 shadow-lg hover:opacity-90`}
                style={{ backgroundColor: BRAND.GREEN }}
            >
                <RefreshCcw size={18} /> Play Again
            </button>
        </div>
      </div>
    );
  };

  const renderOnboarding = () => (
    <div className="max-w-5xl mx-auto text-center py-12 px-4 flex flex-col min-h-[80vh]">
      <div className="mb-12">
        <div className={`inline-block p-3 rounded-full mb-4 border transition-colors duration-300 ${isDarkMode ? 'bg-[#0F9D58]/20 border-[#0F9D58]/30' : 'bg-[#0F9D58]/10 border-[#0F9D58]/30'}`}>
            <span className="font-mono text-sm font-bold" style={{ color: BRAND.GREEN }}>🇳🇬 4 Levels • 4 SDGs • 12 Months</span>
        </div>
        <h1 className={`text-5xl md:text-6xl font-extrabold mb-6 transition-colors duration-300 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
          Naija Finance <span style={{ color: BRAND.GREEN }}>Quest</span>
        </h1>
        <p className={`text-xl max-w-2xl mx-auto leading-relaxed transition-colors duration-300 ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
          A directed wealth simulation teaching Sustainable Development Goals through the lens of the Nigerian economy.
        </p>
      </div>
      
      <div className="grid md:grid-cols-3 gap-6 mb-auto">
        {[
          { 
            type: PersonaType.CORPER, 
            icon: <GraduationCap size={40} />, 
            title: "The Corper",
            desc: "Allowance: ₦77k. Goal: Survive NYSC without debt.",
            color: BRAND.YELLOW, 
            bgDark: "bg-[#F4B400]/10 border-[#F4B400]/50",
            bgLight: "bg-[#F4B400]/5 border-[#F4B400]/30 hover:bg-[#F4B400]/10"
          },
          { 
            type: PersonaType.VENDOR, 
            icon: <ShoppingBag size={40} />, 
            title: "IG Vendor",
            desc: "Income: Volatile. Goal: Scale business amidst inflation.",
            color: BRAND.BLUE, 
            bgDark: "bg-[#4285F4]/10 border-[#4285F4]/50",
            bgLight: "bg-[#4285F4]/5 border-[#4285F4]/30 hover:bg-[#4285F4]/10"
          },
          { 
            type: PersonaType.TECH_BRO, 
            icon: <Briefcase size={40} />, 
            title: "Tech Bro",
            desc: "Income: High (FX). Goal: Build wealth & solve local problems.",
            color: BRAND.GREEN, 
            bgDark: "bg-[#0F9D58]/10 border-[#0F9D58]/50",
            bgLight: "bg-[#0F9D58]/5 border-[#0F9D58]/30 hover:bg-[#0F9D58]/10"
          },
        ].map((p) => (
          <button
            key={p.type}
            onClick={() => startGame(p.type)}
            className={`p-8 rounded-2xl border-2 transition-all duration-300 group text-left relative overflow-hidden hover:-translate-y-2 hover:shadow-xl
              ${isDarkMode ? `${p.bgDark}` : `${p.bgLight} shadow-sm`}
            `}
            style={{ borderColor: isDarkMode ? undefined : p.color }}
          >
            <div className={`mb-4 p-3 rounded-xl w-fit ${isDarkMode ? 'bg-slate-900/50' : 'bg-white/80'}`} style={{ color: p.color }}>{p.icon}</div>
            <h3 className={`text-2xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>{p.title}</h3>
            <p className={`${isDarkMode ? 'text-slate-400 group-hover:text-slate-200' : 'text-slate-600 group-hover:text-slate-900'} leading-relaxed`}>{p.desc}</p>
          </button>
        ))}
      </div>

      <div className="mt-12 flex justify-center">
        <a 
          href="https://x.com/PeterJev" 
          target="_blank" 
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold transition-all duration-300 hover:scale-105 ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700' : 'bg-white hover:bg-gray-50 text-slate-800 border border-gray-200 shadow-md'}`}
        >
           <span>Want to support this project? Follow me on X: @PeterJev</span>
        </a>
      </div>

      <footer className={`mt-8 font-medium text-sm ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
        Created by Peter Jev
      </footer>
    </div>
  );

  const levelInfo = getCurrentLevelInfo(gameState.turn);

  return (
    <div className={`min-h-screen transition-colors duration-500 font-sans pb-20`} style={{ backgroundColor: isDarkMode ? BRAND.DARK_BG : BRAND.WHITE, color: isDarkMode ? '#f1f5f9' : '#1e293b' }}>
      <NotificationSystem notifications={gameState.notifications} onDismiss={dismissNotification} />
      
      <header className={`backdrop-blur-md border-b sticky top-0 z-40 transition-colors duration-300 ${isDarkMode ? 'bg-[#0f172a]/90 border-slate-800' : 'bg-white/90 border-gray-200'}`}>
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white text-lg shadow-lg" style={{ background: `linear-gradient(135deg, ${BRAND.GREEN}, #065f46)` }}>₦</div>
            <span className="font-bold text-xl tracking-tight hidden md:block">Naija<span style={{ color: BRAND.GREEN }}>Quest</span></span>
          </div>
          
          <div className="flex items-center gap-4">
            {gameState.isGameActive && !gameState.gameOver && (
                <div className="flex items-center gap-4">
                    <div className="hidden md:flex flex-col items-end">
                        <span className={`text-xs uppercase font-bold tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-gray-500'}`}>Level {levelInfo.level} / 4</span>
                        <span className="text-sm font-bold" style={{ color: BRAND.GREEN }}>{levelInfo.title}</span>
                    </div>
                    <div className={`h-8 w-px hidden md:block ${isDarkMode ? 'bg-slate-700' : 'bg-gray-300'}`}></div>
                    <div className={`text-xs font-mono px-3 py-1 rounded-full border flex items-center gap-2 ${isDarkMode ? 'bg-[#4285F4]/20 text-[#4285F4] border-[#4285F4]/50' : 'bg-[#4285F4]/10 text-[#4285F4] border-[#4285F4]/30'}`}>
                        <Globe size={12} /> {levelInfo.sdg}
                    </div>
                </div>
            )}
            
            <button 
              onClick={() => setIsDarkMode(!isDarkMode)}
              className={`p-2 rounded-full transition-all ${isDarkMode ? 'bg-slate-800 text-yellow-400 hover:bg-slate-700' : 'bg-gray-100 text-slate-600 hover:bg-gray-200'}`}
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
                {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 pt-8">
        {!gameState.isGameActive ? (
          renderOnboarding()
        ) : gameState.gameOver ? (
          renderReportCard()
        ) : (
          <div className="grid lg:grid-cols-12 gap-8">
            {/* Left: Stats & Dashboard */}
            <div className="lg:col-span-5 order-2 lg:order-1 space-y-6" ref={dashboardRef}>
               {/* Feedback Card - Moved to Top */}
               {lastResult && (
                 <div className={`border-l-4 rounded-r-lg p-5 animate-fade-in-up shadow-lg transition-colors duration-300 ${isDarkMode ? 'bg-slate-800' : 'bg-white border-gray-100'}`} style={{ borderLeftColor: BRAND.BLUE }}>
                   <div className="flex items-center gap-2 mb-3">
                     <Award size={20} style={{ color: BRAND.BLUE }} />
                     <h4 className={`font-bold uppercase text-sm tracking-wider ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Mentor Feedback</h4>
                   </div>
                   <p className={`italic text-base leading-relaxed pl-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                     "{lastResult.feedback}"
                   </p>
                   <div className={`mt-4 flex gap-4 text-sm font-mono border-t pt-3 ${isDarkMode ? 'border-slate-700' : 'border-gray-200'}`}>
                      <span style={{ color: lastResult.balanceChange >= 0 ? BRAND.GREEN : BRAND.RED }}>
                        {lastResult.balanceChange >= 0 ? '+' : ''}₦{Math.abs(lastResult.balanceChange).toLocaleString()}
                      </span>
                   </div>
                 </div>
               )}

               <Dashboard gameState={gameState} theme={isDarkMode ? 'dark' : 'light'} />
            </div>

            {/* Right: Active Scenario */}
            <div className="lg:col-span-7 order-1 lg:order-2">
              {gameState.currentScenario ? (
                <ScenarioView 
                  scenario={gameState.currentScenario} 
                  onMakeChoice={handleChoice} 
                  loading={gameState.isLoading}
                  theme={isDarkMode ? 'dark' : 'light'}
                />
              ) : (
                <div className={`h-96 flex flex-col items-center justify-center rounded-xl border transition-colors duration-300 ${isDarkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-gray-50 border-gray-200'}`}>
                  <div className="w-12 h-12 border-4 border-t-transparent rounded-full animate-spin mb-4" style={{ borderColor: `${BRAND.GREEN} transparent ${BRAND.GREEN} ${BRAND.GREEN}` }}></div>
                  <p className={`animate-pulse font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Loading Level {levelInfo.level}: {levelInfo.title}...</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;