export type Purpose =
  | "wealth_creation"
  | "passive_income"
  | "capital_safety"
  | "beat_inflation"
  | "specific_goal";

export type Horizon = "short" | "medium" | "long";
export type ReturnExpectation = "6_8" | "8_12" | "12_18" | "18_plus";
export type RiskTolerance = "low" | "medium" | "high";
export type InvestmentStyle = "lump_sum" | "sip" | "both";
export type AmountRange = "below_10k" | "10k_50k" | "50k_2L" | "above_2L" | "skip";

export interface QuestionnaireAnswers {
  purpose: Purpose;
  horizon: Horizon;
  returnExpectation: ReturnExpectation;
  riskTolerance: RiskTolerance;
  investmentStyle: InvestmentStyle;
  amountRange: AmountRange;
}

export interface AssetAllocation {
  label: string;
  percentage: number;
  description: string;
}

export interface Recommendation {
  profile: "Conservative" | "Balanced" | "Aggressive";
  profileColor: string;
  headline: string;
  explanation: string;
  allocations: AssetAllocation[];
  suggestedApproach: string;
  estimatedReturnLow: number;
  estimatedReturnHigh: number;
}

function getRiskScore(answers: QuestionnaireAnswers): number {
  let score = 0;

  if (answers.riskTolerance === "low") score += 0;
  else if (answers.riskTolerance === "medium") score += 2;
  else score += 4;

  if (answers.horizon === "short") score += 0;
  else if (answers.horizon === "medium") score += 1;
  else score += 2;

  if (answers.returnExpectation === "6_8") score += 0;
  else if (answers.returnExpectation === "8_12") score += 1;
  else if (answers.returnExpectation === "12_18") score += 2;
  else score += 3;

  if (answers.purpose === "capital_safety") score -= 1;
  else if (answers.purpose === "wealth_creation" || answers.purpose === "specific_goal") score += 1;

  return score;
}

export function generateRecommendation(answers: QuestionnaireAnswers): Recommendation {
  const score = getRiskScore(answers);
  const horizon = answers.horizon;

  if (score <= 2) {
    return getConservativeRecommendation(horizon);
  } else if (score <= 5) {
    return getBalancedRecommendation(horizon);
  } else {
    return getAggressiveRecommendation(horizon);
  }
}

function getConservativeRecommendation(horizon: Horizon): Recommendation {
  const allocations: AssetAllocation[] = horizon === "short"
    ? [
        { label: "Fixed Deposits", percentage: 40, description: "Safe, fixed returns from banks/NBFCs" },
        { label: "Liquid Mutual Funds", percentage: 35, description: "High liquidity, low risk debt funds" },
        { label: "Arbitrage Funds", percentage: 25, description: "Near-equity taxation, FD-like safety" },
      ]
    : horizon === "medium"
    ? [
        { label: "Debt Mutual Funds", percentage: 35, description: "Corporate/government bond-based funds" },
        { label: "Fixed Deposits", percentage: 30, description: "Safe, fixed returns from banks" },
        { label: "Gold ETFs", percentage: 20, description: "Hedge against inflation, electronically held" },
        { label: "Hybrid Funds", percentage: 15, description: "Conservative mix of equity & debt" },
      ]
    : [
        { label: "PPF / Bonds", percentage: 40, description: "Tax-free sovereign-backed instruments" },
        { label: "Debt Mutual Funds", percentage: 35, description: "Steady income, low equity exposure" },
        { label: "Gold ETFs", percentage: 25, description: "Inflation hedge for long-term wealth" },
      ];

  return {
    profile: "Conservative",
    profileColor: "#0EA5E9",
    headline: "Capital-First Approach",
    explanation:
      "Your responses suggest you prioritize stability over high returns. A capital-preservation strategy with low-risk instruments may help grow your wealth steadily while protecting against market fluctuations.",
    allocations,
    suggestedApproach:
      horizon === "short"
        ? "Focus on highly liquid instruments. Avoid equity exposure for now."
        : "Gradually build a debt-heavy portfolio with some inflation hedges like gold.",
    estimatedReturnLow: 5,
    estimatedReturnHigh: 8,
  };
}

function getBalancedRecommendation(horizon: Horizon): Recommendation {
  const allocations: AssetAllocation[] = horizon === "short"
    ? [
        { label: "Hybrid Mutual Funds", percentage: 40, description: "Balanced mix of equity & debt" },
        { label: "Liquid / Debt Funds", percentage: 25, description: "Stability for short-term portion" },
        { label: "Gold ETFs", percentage: 20, description: "Safe-haven asset and inflation hedge" },
        { label: "Index Funds", percentage: 15, description: "Passive equity exposure, low cost" },
      ]
    : horizon === "medium"
    ? [
        { label: "Hybrid Mutual Funds", percentage: 40, description: "Core balanced allocation" },
        { label: "Debt Funds", percentage: 25, description: "Stability and regular income component" },
        { label: "Gold ETFs", percentage: 20, description: "Portfolio diversification asset" },
        { label: "Equity Mutual Funds", percentage: 15, description: "Growth potential over medium term" },
      ]
    : [
        { label: "Index Funds", percentage: 35, description: "Low-cost broad market equity exposure" },
        { label: "Hybrid Mutual Funds", percentage: 30, description: "Core balanced long-term holding" },
        { label: "Debt Funds", percentage: 20, description: "Stability amid equity volatility" },
        { label: "Gold ETFs", percentage: 15, description: "Long-term inflation protection" },
      ];

  return {
    profile: "Balanced",
    profileColor: "#00C896",
    headline: "Growth with Stability",
    explanation:
      "A balanced approach may suit you well. By combining equity growth with debt stability, this strategy aims for steady wealth creation while managing risk. Market ups and downs are expected, but diversification helps cushion volatility.",
    allocations,
    suggestedApproach:
      horizon === "short"
        ? "Keep majority in safer assets. Small equity allocation for potential upside."
        : "A well-diversified portfolio across equity, debt, and gold may offer growth with manageable risk.",
    estimatedReturnLow: 8,
    estimatedReturnHigh: 12,
  };
}

function getAggressiveRecommendation(horizon: Horizon): Recommendation {
  const allocations: AssetAllocation[] = horizon === "short"
    ? [
        { label: "Aggressive Hybrid Funds", percentage: 50, description: "Higher equity mix, actively managed" },
        { label: "Diversified Equity Funds", percentage: 30, description: "Broad market equity exposure" },
        { label: "Gold ETFs", percentage: 20, description: "Portfolio hedge during volatile periods" },
      ]
    : horizon === "medium"
    ? [
        { label: "Diversified Equity Funds", percentage: 50, description: "Multi-cap equity exposure" },
        { label: "International Equity ETFs", percentage: 20, description: "Global diversification for growth" },
        { label: "Gold ETFs", percentage: 15, description: "Inflation and currency hedge" },
        { label: "Debt Funds", percentage: 15, description: "Small stability buffer in portfolio" },
      ]
    : [
        { label: "Index Mutual Funds", percentage: 40, description: "Cost-efficient long-term equity core" },
        { label: "Diversified Equity Funds", percentage: 35, description: "Active management for alpha" },
        { label: "International Equity ETFs", percentage: 15, description: "Global growth diversification" },
        { label: "Gold ETFs", percentage: 10, description: "Long-term inflation protection" },
      ];

  return {
    profile: "Aggressive",
    profileColor: "#F5A623",
    headline: "High-Growth Strategy",
    explanation:
      "Your risk comfort and long-term outlook suggest an equity-heavy approach. Such portfolios can be volatile in the short term, but historically equity markets in India have generated strong long-term returns. Patience is key.",
    allocations,
    suggestedApproach:
      horizon === "short"
        ? "Even aggressive investors should be cautious short-term. Consider reducing equity if needed soon."
        : "Stay invested through market cycles. Equity wealth creation typically requires 5+ year commitment.",
    estimatedReturnLow: 12,
    estimatedReturnHigh: 18,
  };
}

export function calculateProjection(
  amountRange: AmountRange,
  style: InvestmentStyle,
  returnLow: number,
  returnHigh: number,
  horizonYears: number
): { low: number; high: number; monthlyLow?: number; monthlyHigh?: number } {
  const amounts: Record<AmountRange, number> = {
    below_10k: 7500,
    "10k_50k": 30000,
    "50k_2L": 125000,
    above_2L: 300000,
    skip: 50000,
  };

  const lumpSum = amounts[amountRange];
  const monthlyAmt = lumpSum * 0.1;

  const lowRate = returnLow / 100;
  const highRate = returnHigh / 100;

  if (style === "sip") {
    const monthlyLow = monthlyAmt * ((Math.pow(1 + lowRate / 12, horizonYears * 12) - 1) / (lowRate / 12)) * (1 + lowRate / 12);
    const monthlyHigh = monthlyAmt * ((Math.pow(1 + highRate / 12, horizonYears * 12) - 1) / (highRate / 12)) * (1 + highRate / 12);
    return { low: monthlyLow, high: monthlyHigh, monthlyLow: monthlyAmt, monthlyHigh: monthlyAmt };
  }

  const low = lumpSum * Math.pow(1 + lowRate, horizonYears);
  const high = lumpSum * Math.pow(1 + highRate, horizonYears);
  return { low, high };
}

export function formatCurrency(amount: number): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  } else if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  } else if (amount >= 1000) {
    return `₹${(amount / 1000).toFixed(1)}K`;
  }
  return `₹${Math.round(amount)}`;
}

export const horizonYearsMap: Record<Horizon, number> = {
  short: 1,
  medium: 3,
  long: 7,
};
