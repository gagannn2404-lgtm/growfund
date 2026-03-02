import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type PlanType = "monthly" | "yearly" | null;

export interface SubscriptionState {
  isSubscribed: boolean;
  planType: PlanType;
  expiryDate: string | null;
  purchaseDate: string | null;
}

export interface SubscriptionContextValue {
  subscription: SubscriptionState;
  isLoading: boolean;
  subscribe: (plan: PlanType) => Promise<void>;
  cancelSubscription: () => Promise<void>;
  restorePurchase: () => Promise<boolean>;
  hasYearlyPlan: boolean;
  hasActivePlan: boolean;
}

const STORAGE_KEY = "investpath_subscription";

const defaultState: SubscriptionState = {
  isSubscribed: false,
  planType: null,
  expiryDate: null,
  purchaseDate: null,
};

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

function calculateExpiry(plan: "monthly" | "yearly"): string {
  const now = new Date();
  if (plan === "monthly") {
    now.setMonth(now.getMonth() + 1);
  } else {
    now.setFullYear(now.getFullYear() + 1);
  }
  return now.toISOString();
}

function isExpired(expiryDate: string | null): boolean {
  if (!expiryDate) return true;
  return new Date(expiryDate) < new Date();
}

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const [subscription, setSubscription] =
    useState<SubscriptionState>(defaultState);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSubscription();
  }, []);

  async function loadSubscription() {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved: SubscriptionState = JSON.parse(raw);
        if (saved.isSubscribed && isExpired(saved.expiryDate)) {
          const expired: SubscriptionState = {
            ...defaultState,
          };
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(expired));
          setSubscription(expired);
        } else {
          setSubscription(saved);
        }
      }
    } catch (e) {
      console.log("Failed to load subscription:", e);
    } finally {
      setIsLoading(false);
    }
  }

  async function subscribe(plan: PlanType) {
    if (!plan) return;
    const newState: SubscriptionState = {
      isSubscribed: true,
      planType: plan,
      expiryDate: calculateExpiry(plan),
      purchaseDate: new Date().toISOString(),
    };
    setSubscription(newState);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
  }

  async function cancelSubscription() {
    const cancelled: SubscriptionState = { ...defaultState };
    setSubscription(cancelled);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(cancelled));
  }

  async function restorePurchase(): Promise<boolean> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved: SubscriptionState = JSON.parse(raw);
        if (saved.isSubscribed && !isExpired(saved.expiryDate)) {
          setSubscription(saved);
          return true;
        }
      }
      return false;
    } catch {
      return false;
    }
  }

  const value = useMemo<SubscriptionContextValue>(
    () => ({
      subscription,
      isLoading,
      subscribe,
      cancelSubscription,
      restorePurchase,
      hasYearlyPlan:
        subscription.isSubscribed && subscription.planType === "yearly",
      hasActivePlan: subscription.isSubscribed,
    }),
    [subscription, isLoading]
  );

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription(): SubscriptionContextValue {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) {
    throw new Error("useSubscription must be used inside SubscriptionProvider");
  }
  return ctx;
}
