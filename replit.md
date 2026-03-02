# InvestPath — Goal-Based Investment Guidance App

A clean, modern mobile app for Indian investors that provides educational investment guidance based on goals, time horizon, and risk appetite. Built with Expo Router + Express.

## Architecture

- **Frontend**: Expo React Native (port 8081) — file-based routing via expo-router
- **Backend**: Express.js (port 5000) — serves API and landing page
- **State**: AsyncStorage for local persistence (subscription, history, last answers)
- **Font**: DM Sans (Google Fonts via @expo-google-fonts/dm-sans)

## Key Features

### Free Tier
- 6-step questionnaire (purpose, horizon, return expectation, risk, style, amount)
- Rule-based risk profile: Conservative / Balanced / Aggressive
- Asset allocation pie chart (react-native-svg)
- Illustrative growth projections
- Dark/light mode support

### Premium Subscription
- **Monthly plan**: $4.99/mo — sector-level guidance, allocation advice
- **Yearly plan**: $49.99/yr — specific fund recommendations (named Indian mutual funds/ETFs), portfolio insights, SIP strategy, tax planning tips
- Subscription stored in AsyncStorage (`investpath_subscription` key)
- Subscription managed via `context/SubscriptionContext.tsx`

## File Structure

```
app/
  _layout.tsx          — Root layout with fonts, QueryClient, SubscriptionProvider
  index.tsx            — Welcome screen
  questionnaire.tsx    — 6-step questionnaire with animations
  disclaimer.tsx       — Mandatory disclaimer (SEBI compliance)
  results.tsx          — Results with free + premium gated content
  subscription.tsx     — Paywall screen (modal presentation)

context/
  SubscriptionContext.tsx  — Subscription state, subscribe/cancel/restore

lib/
  recommendation.ts    — Rule-based recommendation engine
  premiumContent.ts    — Premium fund recommendations by risk/horizon
  query-client.ts      — React Query + API config

constants/
  colors.ts            — Navy/Emerald theme (light + dark)

server/
  index.ts             — Express server
  routes.ts            — API routes (currently minimal)
```

## Important Notes

- **No real payments implemented** — subscription is simulated for demo. To add real payments, connect RevenueCat (requires paid Replit plan) or Stripe.
- **RevenueCat integration** is available via Replit integrations when on a paid plan.
- Answers are persisted in AsyncStorage (`investpath_last_answers`) so returning from subscription modal restores context.
- All investment content is educational only — not financial advice (SEBI compliance text shown).

## Subscription Flow

1. User completes questionnaire → results screen
2. Fund Recommendations section is gated ("Premium Content Locked")
3. Tapping "Go Premium" or "Unlock Premium" → opens subscription modal
4. User selects monthly/yearly → taps subscribe → `SubscriptionContext.subscribe()` saves to AsyncStorage
5. Modal closes → results screen detects subscription → unlocks fund recommendations

## AsyncStorage Keys

- `investpath_subscription` — subscription state (plan, expiry, purchase date)
- `investpath_history` — past questionnaire results (max 10)
- `investpath_last_answers` — most recent questionnaire answers (for returning from subscription modal)
