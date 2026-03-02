import type { QuestionnaireAnswers } from "./recommendation";

export interface FundRecommendation {
  name: string;
  category: string;
  why: string;
  risk: "Low" | "Moderate" | "High";
  horizon: string;
}

export interface PremiumInsight {
  title: string;
  body: string;
  tag: string;
}

export interface PremiumContent {
  funds: FundRecommendation[];
  insights: PremiumInsight[];
  portfolioNote: string;
}

export function getPremiumContent(answers: QuestionnaireAnswers): PremiumContent {
  const { horizon, riskTolerance, purpose } = answers;

  const allFunds: Record<string, FundRecommendation[]> = {
    "low-short": [
      { name: "HDFC Liquid Fund", category: "Liquid Fund", why: "Highly liquid, suitable for parking surplus funds short-term with minimal risk.", risk: "Low", horizon: "1–3 months" },
      { name: "ICICI Pru Savings Fund", category: "Debt – Ultra Short", why: "Better returns than liquid funds with slightly longer holding.", risk: "Low", horizon: "3–6 months" },
      { name: "SBI Arbitrage Opportunities Fund", category: "Arbitrage", why: "Equity-like taxation with near-debt risk; ideal for 3–6 month horizon.", risk: "Low", horizon: "3–6 months" },
    ],
    "low-medium": [
      { name: "Nippon India Short Term Fund", category: "Debt – Short Term", why: "Stable returns from corporate bond exposure over 1–3 year horizon.", risk: "Low", horizon: "1–3 years" },
      { name: "HDFC Corporate Bond Fund", category: "Debt – Corporate Bond", why: "Quality corporate debt with regular income potential.", risk: "Low", horizon: "2–4 years" },
      { name: "Kotak Gold ETF (KOTAKGOLD)", category: "Gold ETF", why: "Electronically held gold. Good inflation hedge for medium-term portfolios.", risk: "Low", horizon: "2–5 years" },
    ],
    "low-long": [
      { name: "PPF (Public Provident Fund)", category: "Government Scheme", why: "Tax-free, sovereign-backed, 7.1% p.a. — ideal for conservative long-term wealth.", risk: "Low", horizon: "15 years" },
      { name: "HDFC Banking & PSU Debt Fund", category: "Debt – Banking & PSU", why: "High-quality government & PSU bonds for stable long-term income.", risk: "Low", horizon: "3–5 years" },
      { name: "Nippon India Gold Savings Fund", category: "Gold FoF", why: "SIP-friendly gold exposure for long-term inflation protection.", risk: "Low", horizon: "5+ years" },
    ],
    "medium-short": [
      { name: "ICICI Pru Balanced Advantage Fund", category: "Dynamic Asset Allocation", why: "Dynamically shifts between equity & debt based on market valuation — suitable for short-medium balanced exposure.", risk: "Moderate", horizon: "1–2 years" },
      { name: "HDFC Hybrid Equity Fund", category: "Aggressive Hybrid", why: "70–80% equity core with 20–30% debt cushion.", risk: "Moderate", horizon: "1–3 years" },
      { name: "Nippon India Nifty 50 Index ETF", category: "Index ETF", why: "Broad market exposure with no fund manager risk. Low cost.", risk: "Moderate", horizon: "2+ years" },
    ],
    "medium-medium": [
      { name: "Mirae Asset Hybrid Equity Fund", category: "Aggressive Hybrid", why: "Consistent performer across market cycles with disciplined allocation.", risk: "Moderate", horizon: "3–5 years" },
      { name: "UTI Nifty 50 Index Fund", category: "Index Fund", why: "Low-cost passive fund tracking India's 50 largest companies.", risk: "Moderate", horizon: "3–5 years" },
      { name: "SBI Gold Fund", category: "Gold FoF", why: "SIP mode gold investment as portfolio diversifier.", risk: "Low", horizon: "3–5 years" },
      { name: "HDFC Medium Term Debt Fund", category: "Debt – Medium Term", why: "Moderate duration exposure for stability in the portfolio.", risk: "Moderate", horizon: "3–4 years" },
    ],
    "medium-long": [
      { name: "Parag Parikh Flexi Cap Fund", category: "Flexi Cap Equity", why: "International + domestic equity mix. Consistently top-rated for long-term wealth creation.", risk: "Moderate", horizon: "5–7 years" },
      { name: "UTI Nifty 50 Index Fund", category: "Index Fund", why: "Cost-efficient core equity holding. Mirror the market over long term.", risk: "Moderate", horizon: "5+ years" },
      { name: "ICICI Pru Gilt Fund", category: "Debt – Gilt", why: "Government securities fund; adds stability to long-term portfolio.", risk: "Moderate", horizon: "5+ years" },
      { name: "Nippon India ETF Gold BeES", category: "Gold ETF", why: "India's most liquid gold ETF. Long-term inflation hedge.", risk: "Low", horizon: "5+ years" },
    ],
    "high-short": [
      { name: "ICICI Pru Aggressive Hybrid Fund", category: "Aggressive Hybrid", why: "Higher equity tilt (70–80%) with some debt cushion. Best aggressive option for short holding.", risk: "High", horizon: "1–2 years" },
      { name: "Axis Flexi Cap Fund", category: "Flexi Cap", why: "Multi-cap exposure across large, mid, small segments for growth.", risk: "High", horizon: "2+ years" },
    ],
    "high-medium": [
      { name: "Mirae Asset Large & Midcap Fund", category: "Large & Mid Cap", why: "Blends blue-chip stability with midcap growth potential.", risk: "High", horizon: "3–5 years" },
      { name: "Nippon India Nifty Midcap 150 Index Fund", category: "Midcap Index", why: "Passive midcap exposure. Higher returns potential than large-cap over medium term.", risk: "High", horizon: "4–5 years" },
      { name: "Motilal Oswal Nasdaq 100 FoF", category: "International – US Tech", why: "Exposure to US tech giants (Apple, Microsoft, Google, etc.) via Indian fund.", risk: "High", horizon: "3–5 years" },
      { name: "Nippon India Gold ETF", category: "Gold ETF", why: "Inflation hedge to counterbalance equity volatility.", risk: "Low", horizon: "3+ years" },
    ],
    "high-long": [
      { name: "Axis Small Cap Fund", category: "Small Cap", why: "High-conviction small-cap bets. Potential for 15–20%+ CAGR over 7+ year horizon.", risk: "High", horizon: "7+ years" },
      { name: "Parag Parikh Flexi Cap Fund", category: "Flexi Cap Equity", why: "Global + India exposure in one fund. Proven long-term compounder.", risk: "Moderate", horizon: "5–7 years" },
      { name: "UTI Nifty 50 Index Fund", category: "Index Fund", why: "Core large-cap holding. Stay invested through market cycles.", risk: "Moderate", horizon: "5+ years" },
      { name: "Motilal Oswal Nasdaq 100 FoF", category: "International – US Tech", why: "US tech diversification for long-term global growth.", risk: "High", horizon: "5+ years" },
      { name: "Nippon India ETF Nifty BeES", category: "Nifty ETF", why: "India's first and most liquid ETF. Low-cost market exposure.", risk: "Moderate", horizon: "5+ years" },
    ],
  };

  const key = `${riskTolerance}-${horizon}`;
  const funds = allFunds[key] || allFunds["medium-long"];

  const insights: PremiumInsight[] = [
    {
      title: "SIP Timing Strategy",
      body: "Consider staggering SIP dates across 3 dates of the month (e.g., 1st, 10th, 20th) to average purchase price across monthly market cycles. This is known as 'date diversification' within SIP.",
      tag: "Strategy",
    },
    {
      title: "Tax-Loss Harvesting",
      body: "In equity mutual funds, long-term capital gains (LTCG) above ₹1 lakh are taxed at 10%. Consider redeeming and reinvesting underperforming units before the ₹1L limit to reset cost basis and defer tax.",
      tag: "Tax Planning",
    },
    {
      title: "Rebalancing Frequency",
      body: `For a ${riskTolerance === "high" ? "high-risk" : riskTolerance === "medium" ? "balanced" : "conservative"} portfolio, annual rebalancing is recommended. If any asset class deviates >5% from target, trigger an early rebalance.`,
      tag: "Portfolio Management",
    },
  ];

  const portfolioNotes: Record<string, string> = {
    "low-short": "Keep at least 3 months of expenses in liquid funds before investing. Avoid equity for this time horizon.",
    "low-medium": "Ladder your Fixed Deposits across 1, 2, and 3 year tenures for liquidity at different intervals.",
    "low-long": "PPF + Debt funds form a reliable core. Add gold at 10–15% for currency and inflation protection.",
    "medium-short": "Use balanced advantage funds as the core. Avoid small/midcap for this horizon.",
    "medium-medium": "Nifty 50 index + hybrid fund combo covers most market scenarios cost-effectively.",
    "medium-long": "Start with large-cap index funds, add midcap exposure as your confidence grows. Stay the course through corrections.",
    "high-short": "Even aggressive investors should limit equity to 60–70% if horizon is under 2 years. Market timing risk is real.",
    "high-medium": "Midcap and flexi-cap funds offer best risk-adjusted returns for 3–5 year horizon. Avoid small-cap short term.",
    "high-long": "The earlier you start small-cap SIPs, the more market cycles you benefit from. 7+ year horizon is non-negotiable for small cap.",
  };

  return {
    funds,
    insights,
    portfolioNote: portfolioNotes[key] || portfolioNotes["medium-long"],
  };
}
