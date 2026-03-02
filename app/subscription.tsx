import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Dimensions,
  Platform,
  Alert,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColorScheme } from "react-native";
import Colors from "@/constants/colors";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withTiming,
  withSequence,
  withRepeat,
  Easing,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useSubscription } from "@/context/SubscriptionContext";

const { width } = Dimensions.get("window");

const MONTHLY_PRICE = 4.99;
const YEARLY_PRICE = 49.99;
const MONTHLY_IF_YEARLY = (YEARLY_PRICE / 12).toFixed(2);
const YEARLY_SAVINGS = ((MONTHLY_PRICE * 12) - YEARLY_PRICE).toFixed(2);

type Plan = "monthly" | "yearly";

const MONTHLY_BENEFITS = [
  "General investment guidance",
  "Sector-level suggestions (equity, debt, gold)",
  "Market outlook & allocation advice",
  "Risk profile analysis",
  "Asset allocation pie chart",
];

const YEARLY_EXCLUSIVE = [
  "Specific mutual fund & ETF recommendations",
  "Named fund picks with rationale",
  "Detailed portfolio guidance",
  "Long-term investment picks",
  "SIP strategy & tax planning insights",
  "Premium portfolio insights",
];

function CheckRow({ text, highlight, C }: { text: string; highlight?: boolean; C: typeof Colors["light"] }) {
  return (
    <View style={styles.checkRow}>
      <View style={[styles.checkIcon, { backgroundColor: highlight ? "rgba(0,200,150,0.2)" : "rgba(0,200,150,0.1)" }]}>
        <Ionicons name="checkmark" size={13} color="#00C896" />
      </View>
      <Text style={[
        styles.checkText,
        { color: highlight ? C.text : C.textSecondary, fontFamily: highlight ? "DMSans_500Medium" : "DMSans_400Regular" }
      ]}>
        {text}
      </Text>
    </View>
  );
}

function PlanCard({
  plan,
  selected,
  onPress,
  C,
  isDark,
}: {
  plan: Plan;
  selected: boolean;
  onPress: () => void;
  C: typeof Colors["light"];
  isDark: boolean;
}) {
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const isYearly = plan === "yearly";

  return (
    <Animated.View style={animStyle}>
      <Pressable
        onPress={() => {
          scale.value = withSpring(0.97, { damping: 15 }, () => {
            scale.value = withSpring(1, { damping: 12 });
          });
          onPress();
        }}
      >
        <LinearGradient
          colors={selected
            ? isYearly
              ? ["rgba(0,200,150,0.15)", "rgba(0,200,150,0.05)"]
              : ["rgba(14,165,233,0.12)", "rgba(14,165,233,0.04)"]
            : ["transparent", "transparent"]
          }
          style={[
            styles.planCard,
            {
              borderColor: selected
                ? isYearly ? "#00C896" : "#0EA5E9"
                : C.border,
              backgroundColor: selected ? "transparent" : C.card,
            },
          ]}
        >
          {isYearly && (
            <View style={styles.bestValueBadge}>
              <LinearGradient
                colors={["#00C896", "#00A07A"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.bestValueGradient}
              >
                <Ionicons name="star" size={10} color="#fff" />
                <Text style={styles.bestValueText}>BEST VALUE</Text>
              </LinearGradient>
            </View>
          )}

          <View style={styles.planHeader}>
            <View>
              <Text style={[styles.planName, { color: C.text }]}>
                {isYearly ? "Yearly" : "Monthly"}
              </Text>
              <View style={styles.priceRow}>
                <Text style={[styles.currency, { color: isYearly ? "#00C896" : "#0EA5E9" }]}>$</Text>
                <Text style={[styles.price, { color: isYearly ? "#00C896" : "#0EA5E9" }]}>
                  {isYearly ? YEARLY_PRICE.toFixed(2) : MONTHLY_PRICE.toFixed(2)}
                </Text>
                <Text style={[styles.pricePer, { color: C.textMuted }]}>
                  {isYearly ? "/yr" : "/mo"}
                </Text>
              </View>
              {isYearly && (
                <Text style={[styles.perMonthNote, { color: C.textMuted }]}>
                  ${MONTHLY_IF_YEARLY}/month · Save ${YEARLY_SAVINGS}/year
                </Text>
              )}
            </View>
            <View style={[
              styles.radioCircle,
              {
                borderColor: selected ? (isYearly ? "#00C896" : "#0EA5E9") : C.border,
                backgroundColor: selected ? (isYearly ? "#00C896" : "#0EA5E9") : "transparent",
              },
            ]}>
              {selected && <Ionicons name="checkmark" size={14} color="#fff" />}
            </View>
          </View>

          <View style={[styles.planDivider, { backgroundColor: selected
            ? (isYearly ? "rgba(0,200,150,0.2)" : "rgba(14,165,233,0.2)")
            : C.border }]} />

          <View style={styles.planBenefits}>
            {MONTHLY_BENEFITS.map((b, i) => (
              <CheckRow key={i} text={b} C={C} />
            ))}
            {isYearly && (
              <>
                <View style={styles.exclusiveLabel}>
                  <Ionicons name="lock-open-outline" size={12} color="#00C896" />
                  <Text style={styles.exclusiveLabelText}>Yearly Exclusive</Text>
                </View>
                {YEARLY_EXCLUSIVE.map((b, i) => (
                  <CheckRow key={`y${i}`} text={b} highlight C={C} />
                ))}
              </>
            )}
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

export default function SubscriptionScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const C = Colors[isDark ? "dark" : "light"];
  const { subscribe, restorePurchase, subscription } = useSubscription();
  const params = useLocalSearchParams<{ returnTo?: string }>();

  const [selectedPlan, setSelectedPlan] = useState<Plan>("yearly");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  const headerOpacity = useSharedValue(0);
  const headerY = useSharedValue(24);
  const cardsOpacity = useSharedValue(0);
  const buttonOpacity = useSharedValue(0);
  const glowAnim = useSharedValue(0.6);

  useEffect(() => {
    headerOpacity.value = withTiming(1, { duration: 500 });
    headerY.value = withSpring(0, { damping: 20 });
    cardsOpacity.value = withDelay(200, withTiming(1, { duration: 500 }));
    buttonOpacity.value = withDelay(400, withTiming(1, { duration: 400 }));
    glowAnim.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.6, { duration: 2000, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, []);

  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
    transform: [{ translateY: headerY.value }],
  }));

  const cardsStyle = useAnimatedStyle(() => ({ opacity: cardsOpacity.value }));
  const buttonStyle = useAnimatedStyle(() => ({ opacity: buttonOpacity.value }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: glowAnim.value }));

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  async function handleSubscribe() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsProcessing(true);
    await new Promise((r) => setTimeout(r, 1200));
    await subscribe(selectedPlan);
    setIsProcessing(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    router.back();
  }

  async function handleRestore() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsRestoring(true);
    const restored = await restorePurchase();
    setIsRestoring(false);
    if (restored) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Purchase Restored", "Your subscription has been restored successfully.");
      router.back();
    } else {
      Alert.alert("No Purchase Found", "We couldn't find an active subscription to restore.");
    }
  }

  function handleContinueFree() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  }

  return (
    <View style={[styles.container, { backgroundColor: isDark ? "#060E1A" : "#F8FAFC" }]}>
      <Animated.View style={[styles.topGlow, glowStyle]} pointerEvents="none" />

      <Pressable
        onPress={() => router.back()}
        style={[styles.closeButton, { top: topInset + 12 }]}
        hitSlop={12}
      >
        <View style={[styles.closeIcon, { backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.06)" }]}>
          <Ionicons name="close" size={20} color={C.text} />
        </View>
      </Pressable>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: topInset + 60, paddingBottom: bottomInset + 140 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[styles.header, headerStyle]}>
          <LinearGradient
            colors={["rgba(0,200,150,0.2)", "rgba(0,200,150,0.05)"]}
            style={styles.iconRing}
          >
            <View style={styles.iconInner}>
              <Ionicons name="diamond" size={28} color="#00C896" />
            </View>
          </LinearGradient>

          <Text style={[styles.headline, { color: C.text }]}>
            Unlock{"\n"}Premium Insights
          </Text>
          <Text style={[styles.subheadline, { color: C.textMuted }]}>
            Get specific fund recommendations, named picks, and expert portfolio guidance designed for Indian investors.
          </Text>
        </Animated.View>

        <Animated.View style={[styles.plansContainer, cardsStyle]}>
          <PlanCard
            plan="yearly"
            selected={selectedPlan === "yearly"}
            onPress={() => {
              Haptics.selectionAsync();
              setSelectedPlan("yearly");
            }}
            C={C}
            isDark={isDark}
          />
          <PlanCard
            plan="monthly"
            selected={selectedPlan === "monthly"}
            onPress={() => {
              Haptics.selectionAsync();
              setSelectedPlan("monthly");
            }}
            C={C}
            isDark={isDark}
          />
        </Animated.View>

        <Animated.View style={[styles.trustRow, cardsStyle]}>
          {[
            { icon: "shield-checkmark-outline" as const, label: "Secure" },
            { icon: "refresh-outline" as const, label: "Cancel Anytime" },
            { icon: "lock-closed-outline" as const, label: "Private" },
          ].map((item, i) => (
            <View key={i} style={styles.trustItem}>
              <Ionicons name={item.icon} size={16} color={C.textMuted} />
              <Text style={[styles.trustLabel, { color: C.textMuted }]}>{item.label}</Text>
            </View>
          ))}
        </Animated.View>
      </ScrollView>

      <Animated.View
        style={[
          styles.footer,
          {
            paddingBottom: bottomInset + 16,
            backgroundColor: isDark ? "#060E1A" : "#F8FAFC",
            borderTopColor: C.border,
          },
          buttonStyle,
        ]}
      >
        <Pressable
          onPress={handleSubscribe}
          disabled={isProcessing}
          style={({ pressed }) => [
            styles.subscribeButton,
            { opacity: isProcessing ? 0.7 : pressed ? 0.88 : 1, transform: [{ scale: pressed && !isProcessing ? 0.97 : 1 }] },
          ]}
        >
          <LinearGradient
            colors={["#00C896", "#00A07A"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.subscribeGradient}
          >
            {isProcessing ? (
              <Text style={styles.subscribeText}>Processing...</Text>
            ) : (
              <>
                <Ionicons name="diamond-outline" size={18} color="#fff" />
                <Text style={styles.subscribeText}>
                  Subscribe {selectedPlan === "yearly" ? `Yearly — $${YEARLY_PRICE}` : `Monthly — $${MONTHLY_PRICE}`}
                </Text>
              </>
            )}
          </LinearGradient>
        </Pressable>

        <View style={styles.secondaryRow}>
          <Pressable
            onPress={handleRestore}
            disabled={isRestoring}
            style={({ pressed }) => [styles.secondaryBtn, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Text style={[styles.secondaryBtnText, { color: C.textMuted }]}>
              {isRestoring ? "Restoring..." : "Restore Purchase"}
            </Text>
          </Pressable>

          <View style={[styles.dot, { backgroundColor: C.border }]} />

          <Pressable
            onPress={handleContinueFree}
            style={({ pressed }) => [styles.secondaryBtn, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Text style={[styles.secondaryBtnText, { color: C.textMuted }]}>
              Continue Free
            </Text>
          </Pressable>
        </View>

        <Text style={[styles.legalText, { color: C.textMuted }]}>
          Subscriptions auto-renew unless cancelled 24 hours before renewal. Prices in USD.
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topGlow: {
    position: "absolute",
    top: -60,
    left: width / 2 - 120,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "rgba(0,200,150,0.2)",
  },
  closeButton: {
    position: "absolute",
    right: 16,
    zIndex: 10,
  },
  closeIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 20,
  },
  header: {
    alignItems: "center",
    gap: 12,
    marginBottom: 4,
  },
  iconRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  iconInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(0,200,150,0.15)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(0,200,150,0.3)",
  },
  headline: {
    fontSize: 32,
    fontFamily: "DMSans_700Bold",
    textAlign: "center",
    lineHeight: 40,
    letterSpacing: -0.4,
  },
  subheadline: {
    fontSize: 14,
    fontFamily: "DMSans_400Regular",
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 12,
  },
  plansContainer: {
    gap: 12,
  },
  planCard: {
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 18,
    gap: 14,
    overflow: "hidden",
  },
  bestValueBadge: {
    position: "absolute",
    top: 14,
    right: 14,
    borderRadius: 20,
    overflow: "hidden",
  },
  bestValueGradient: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  bestValueText: {
    fontSize: 10,
    fontFamily: "DMSans_700Bold",
    color: "#fff",
    letterSpacing: 0.5,
  },
  planHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingRight: 8,
  },
  planName: {
    fontSize: 18,
    fontFamily: "DMSans_700Bold",
    marginBottom: 4,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 2,
  },
  currency: {
    fontSize: 18,
    fontFamily: "DMSans_600SemiBold",
    lineHeight: 36,
  },
  price: {
    fontSize: 32,
    fontFamily: "DMSans_700Bold",
    lineHeight: 38,
  },
  pricePer: {
    fontSize: 14,
    fontFamily: "DMSans_400Regular",
    marginBottom: 4,
  },
  perMonthNote: {
    fontSize: 12,
    fontFamily: "DMSans_400Regular",
    marginTop: 2,
  },
  radioCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  planDivider: {
    height: StyleSheet.hairlineWidth,
  },
  planBenefits: {
    gap: 8,
  },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  checkIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  checkText: {
    fontSize: 13,
    lineHeight: 18,
    flex: 1,
  },
  exclusiveLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 4,
    marginBottom: 2,
  },
  exclusiveLabelText: {
    fontSize: 11,
    fontFamily: "DMSans_600SemiBold",
    color: "#00C896",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  trustRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 24,
    marginTop: 4,
  },
  trustItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  trustLabel: {
    fontSize: 12,
    fontFamily: "DMSans_400Regular",
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  subscribeButton: {
    borderRadius: 14,
    overflow: "hidden",
    shadowColor: "#00C896",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  subscribeGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
  },
  subscribeText: {
    fontSize: 16,
    fontFamily: "DMSans_700Bold",
    color: "#fff",
  },
  secondaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  secondaryBtn: {
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontFamily: "DMSans_500Medium",
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
  legalText: {
    fontSize: 10,
    fontFamily: "DMSans_400Regular",
    textAlign: "center",
    lineHeight: 15,
  },
});
