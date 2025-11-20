import { GoogleGenAI, Type, Schema } from "@google/genai";
import { GameState, PersonaType, Scenario, TurnResult } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = "gemini-2.5-flash";

// Schema for generating a scenario
const scenarioSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "Headline or Title" },
    description: { type: Type.STRING, description: "Narrative description set in Nigeria (2023-2026 timeline)." },
    isBreakingNews: { type: Type.BOOLEAN, description: "True if this is a major economic event" },
    newsType: { type: Type.STRING, enum: ["GOOD", "BAD", "NEUTRAL"], description: "Sentiment of the event" },
    educationalTip: { type: Type.STRING, description: "Financial tip relevant to the situation" },
    relatedSDGs: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING }, 
      description: "Must match the current Level's SDG." 
    },
    choices: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          text: { type: Type.STRING, description: "Action the user takes" },
          financialImpact: { type: Type.STRING, description: "Hidden context for calculation" }
        },
        required: ["id", "text", "financialImpact"]
      }
    }
  },
  required: ["title", "description", "choices", "educationalTip", "relatedSDGs"]
};

// Schema for evaluating a choice
const evaluationSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    balanceChange: { type: Type.INTEGER, description: "Impact in Naira" },
    happinessChange: { type: Type.INTEGER, description: "Impact on happiness (-10 to 10)" },
    creditScoreChange: { type: Type.INTEGER, description: "Impact on credit (-20 to 20)." },
    feedback: { type: Type.STRING, description: "Witty Nigerian feedback." }
  },
  required: ["balanceChange", "happinessChange", "creditScoreChange", "feedback"]
};

const getLevelContext = (turn: number) => {
  if (turn <= 3) {
    return {
      level: 1,
      name: "Foundations & Survival",
      sdg: "SDG 8: Decent Work & Economic Growth",
      focus: "Securing stable income, budgeting 101, and avoiding predatory loans.",
      part: turn
    };
  } else if (turn <= 6) {
    return {
      level: 2,
      name: "Health & Resilience",
      sdg: "SDG 3: Good Health and Well-being",
      focus: "Managing health shocks, mental health (sanity), and insurance.",
      part: turn - 3
    };
  } else if (turn <= 9) {
    return {
      level: 3,
      name: "Innovation & Consumption",
      sdg: "SDG 9: Industry, Innovation & SDG 12: Responsible Consumption",
      focus: "Upgrading tech/tools, energy independence (Solar), and smart purchasing.",
      part: turn - 6
    };
  } else {
    return {
      level: 4,
      name: "Community & Legacy",
      sdg: "SDG 11: Sustainable Cities and Communities",
      focus: "Housing decisions, helping family (Black Tax vs Charity), and long-term investments.",
      part: turn - 9
    };
  }
};

export const generateScenario = async (gameState: GameState): Promise<Scenario> => {
  let personaContext = "";
  
  // 2023-2026 Context
  const timelineContext = "Current Era: 2023-2026 Nigeria. Fuel is ~₦1000+, Dollar is ~₦1600, Subsidy is gone.";

  switch (gameState.persona) {
    case PersonaType.CORPER:
      personaContext = "Persona: Youth Corper (NYSC). Income: ₦77,000. Young, ambitious, but broke.";
      break;
    case PersonaType.TECH_BRO:
      personaContext = "Persona: Tech Bro/Sis. Income: High but erratic. Remote worker. High cost of living.";
      break;
    case PersonaType.VENDOR:
      personaContext = "Persona: Instagram Vendor. Income: Unpredictable. Relies on logistics and social media.";
      break;
    default:
      personaContext = "General Nigerian Resident.";
  }

  const level = getLevelContext(gameState.turn);

  const prompt = `
    Act as the Game Master for "Naija Finance Quest".
    ${timelineContext}
    ${personaContext}
    
    CURRENT LEVEL: ${level.level} - ${level.name}
    TARGET SDG: ${level.sdg}
    STORY PART: ${level.part} of 3
    
    Instruction:
    Create a scenario specifically teaching **${level.sdg}**.
    This is Part ${level.part} of a 3-part directed storyline about "${level.focus}".
    If Part 1: Introduce a problem related to the SDG.
    If Part 2: Complicate the problem or offer a partial solution.
    If Part 3: Resolution or Climax of this specific theme.
    
    Stats: Turn ${gameState.turn}/${gameState.maxTurns}, Balance ₦${gameState.balance}.

    Generate a scenario.
    - 20% chance of "Breaking News" (Must be relevant to the Level theme).
    - 80% chance of Directed Storyline event.
    
    The choices must reflect:
    1. A short-term fix (often unsustainable).
    2. A balanced approach.
    3. A long-term/sustainable solution (aligned with the SDG).
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: scenarioSchema,
        systemInstruction: "You are a Nigerian financial education engine. You teach SDGs through local realities.",
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response");
    return JSON.parse(text) as Scenario;
  } catch (error) {
    console.error("Error generating scenario:", error);
    return {
      title: "System Update",
      description: "The simulation is recalibrating.",
      educationalTip: "Patience is a virtue.",
      relatedSDGs: [level.sdg],
      isBreakingNews: false,
      choices: [
        { id: "1", text: "Continue", financialImpact: "None" }
      ]
    };
  }
};

export const evaluateChoice = async (
  choiceId: string, 
  scenario: Scenario, 
  gameState: GameState
): Promise<TurnResult> => {
  const selectedChoice = scenario.choices.find(c => c.id === choiceId);
  
  const prompt = `
    Player chose: "${selectedChoice?.text}".
    Context: "${selectedChoice?.financialImpact}".
    Scenario: "${scenario.title}".
    Persona: ${gameState.persona}.

    Calculate impact in Naira (2024 economy).
    
    Rules:
    - Evaluate based on sustainability (SDG alignment).
    - Sustainable choices -> Higher Credit Score/Happiness (even if expensive).
    - Short-term fixes -> Lower Credit/Happiness (even if cheap).
    
    Provide witty Nigerian feedback.
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: evaluationSchema,
      },
    });

    const text = response.text;
    if (!text) throw new Error("No evaluation");
    return JSON.parse(text) as TurnResult;
  } catch (error) {
    return {
      balanceChange: 0,
      happinessChange: 0,
      creditScoreChange: 0,
      feedback: "Noted."
    };
  }
};