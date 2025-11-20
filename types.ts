export enum PersonaType {
  CORPER = 'The Corper (NYSC)',
  TECH_BRO = 'The Tech Bro/Sis',
  VENDOR = 'The IG Vendor',
}

export interface Persona {
  type: PersonaType;
  initialBalance: number;
  initialIncome: number;
  initialExpenses: number;
  description: string;
}

export interface Choice {
  id: string;
  text: string;
  financialImpact: string; // Description for the AI to parse, not displayed initially
}

export interface Scenario {
  title: string;
  description: string;
  choices: Choice[];
  educationalTip: string; // A tip relevant to the scenario
  relatedSDGs: string[]; // List of relevant UN SDGs
  isBreakingNews?: boolean; // Triggers special UI
  newsType?: 'GOOD' | 'BAD' | 'NEUTRAL'; // Determines color scheme
}

export interface TurnResult {
  balanceChange: number;
  happinessChange: number;
  creditScoreChange: number;
  feedback: string; // AI commentary on the user's choice
}

export interface Notification {
  id: string;
  title: string; // e.g., "Credit Alert"
  message: string; // e.g., "Acct: 123** Amt: N77,000"
  type: 'income' | 'expense' | 'info' | 'alert';
}

export interface GameState {
  isGameActive: boolean;
  turn: number;
  maxTurns: number;
  persona: PersonaType | null;
  
  // Metrics
  balance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  happiness: number; // 0-100
  creditScore: number; // 300-850
  savings: number;
  debt: number;

  // History for charts
  history: {
    turn: number;
    balance: number;
    happiness: number;
  }[];
  
  currentScenario: Scenario | null;
  notifications: Notification[];
  isLoading: boolean;
  gameOver: boolean;
  gameOverReason?: string;
}