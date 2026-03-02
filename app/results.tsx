import React, { useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Dimensions,
  Platform,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColorScheme } from "react-native";
import Colors, { chartColors } from "@/constants/colors";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  generateRecommendation,
  calculateProjection,
  formatCurrency,
  horizonYearsMap,
  type QuestionnaireAnswers,
  type Recommendation,
} from "@/lib/recommendation";
import { getPremiumContent, type FundRecommendation, type PremiumInsight } from "@/lib/premiumContent";
import { useSubscription } from "@/context/SubscriptionContext";

const { width } = Dimensions.get("window");
const PIE_SIZE = 190;
const RADIUS = 72;
const CENTER = PIE_SIZE / 2;
const STROKE = 26;

function polarToCartesian(cx: number, cy: number, r: number, angle: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, s: number, e: number) {
  const start = polarToCartesian(cx, cy, r, s);
  const end = polarToCartesian(cx, cy, r, e);
  const large = e - s > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${large} 1 ${end.x} ${end.y}`;
}

function PieChart({ allocations }: { allocations: { label: string; percentage: number }[] }) {
  let start = 0;
  const segments = allocations.map((a, i) => {
    const sweep = (a.percentage / 100) * 360;
    const seg = { ...a, color: chartColors[i % chartColors.length], start, end: start + sweep - 1 };
    start += sweep;
    return seg;
  });

  return (
    <View style={{ alignItems: "center", justifyContent: "center" }}>
      <Svg width={PIE_SIZE} height={PIE_SIZE} viewBox={`0 0 ${PIE_SIZE} ${PIE_SIZE}`}>
        {segments.map((seg, i) => (
          <Path
            key={i}
            d={describeArc(CENTER, CENTER, RADIUS, seg.start, seg.end)}
            fill="none"
            stroke={seg.color}
            strokeWidth={STROKE}
            strokeLinecap="round"
          />
        ))}
      </Svg>
    </View>
  );
}

function AllocationRow({
  label,
  percentage,
  description,
  color,
  delay,
  C,
}: {
  label: string;
  percentage: number;
  description: string;
  color: string;
  delay: number;
  C: typeof Colors["light"];
}) {
  const barWidth = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withDelay(delay, withTiming(1, { duration: 400 }));
    barWidth.value = withDelay(delay + 150, withSpring(percentage, { damping: 20 }));
  }, []);

  const barStyle = useAnimatedStyle(() => ({ width: `${barWidth.value}%` as any }));
  const rowStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={[rowStyle, styles.allocationRow]}>
      <View style={styles.allocationHeader}>
        <View style={styles.allocationLabelRow}>
          <View style={[styles.colorDot, { backgroundColor: color }]} />
          <Text style={[styles.allocationLabel, { color: C.text }]}>{label}</Text>
        </View>
        <Text style={[styles.allocationPercent, { color }]}>{percentage}%</Text>
      </View>
      <View style={[styles.barTrack, { backgroundColor: C.border }]}>
        <Animated.View style={[styles.barFill, barStyle, { backgroundColor: color }]} />
      </View>
      <Text style={[styles.allocationDesc, { color: C.textMuted }]}>{description}</Text>
    </Animated.View>
  );
}

function FundCard({
  fund,
  index,
  C,
  isDark,
}: {
  fund: FundRecommendation;
  index: number;
  C: typeof Colors["light"];
  isDark: boolean;
}) {
  const riskColors = { Low: "#0EA5E9", Moderate: "#00C896", High: "#F5A623" };
  const color = riskColors[fund.risk];

  return (
    <View
      style={[
        styles.fundCard,
        { backgroundColor: isDark ? "rgba(255,255,255,0.05)" : C.card, borderColor: C.border },
      ]}
    >
      <View style={styles.fundHeader}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.fundName, { color: C.text }]}>{fund.name}</Text>
          <Text style={[styles.fundCategory, { color: C.textMuted }]}>{fund.category}</Text>
        </View>
        <View style={[styles.riskTag, { backgroundColor: color + "20", borderColor: color + "40" }]}>
          <Text style={[styles.riskTagText, { color }]}>{fund.risk}</Text>
        </View>
      </View>
      <Text style={[styles.fundWhy, { color: C.textSecondary }]}>{fund.why}</Text>
      <View style={styles.fundMeta}>
        <Ionicons name="time-outline" size={12} color={C.textMuted} />
        <Text style={[styles.fundHorizon, { color: C.textMuted }]}>{fund.horizon}</Text>
      </View>
    </View>
  );
}

function InsightCard({
  insight,
  C,
  isDark,
}: {
  insight: PremiumInsight;
  C: typeof Colors["light"];
  isDark: boolean;
}) {
  return (
    <View
      style={[
        styles.insightCard,
        { backgroundColor: isDark ? "rgba(0,200,150,0.06)" : "#F0FDF9", borderColor: "rgba(0,200,150,0.2)" },
      ]}
    >
      <View style={styles.insightHeader}>
        <Text style={[styles.insightTag, { color: "#00C896" }]}>{insight.tag}</Text>
        <Text style={[styles.insightTitle, { color: C.text }]}>{insight.title}</Text>
      </View>
      <Text style={[styles.insightBody, { color: C.textSecondary }]}>{insight.body}</Text>
    </View>
  );
}

function PremiumGate({ C, isDark, answers }: { C: typeof Colors["light"]; isDark: boolean; answers: QuestionnaireAnswers }) {
  return (
    <View
      style={[
        styles.premiumGate,
        { backgroundColor: isDark ? "rgba(255,255,255,0.03)" : "#F8FAFC", borderColor: C.border },
      ]}
    >
      <LinearGradient
        colors={isDark
          ? ["rgba(0,200,150,0.08)", "rgba(0,0,0,0)"]
          : ["rgba(0,200,150,0.06)", "rgba(248,250,252,0)"]}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.premiumGateContent}>
        <View style={[styles.lockCircle, { backgroundColor: "rgba(0,200,150,0.12)" }]}>
          <Ionicons name="lock-closed" size={26} color="#00C896" />
        </View>

        <Text style={[styles.gateTitle, { color: C.text }]}>
          Premium Content Locked
        </Text>
        <Text style={[styles.gateSubtitle, { color: C.textMuted }]}>
          Subscribe to unlock specific mutual fund recommendations, named ETF picks, and detailed portfolio guidance tailored to your profile.
        </Text>

        <View style={styles.gateBenefitList}>
          {[
            "Specific fund & ETF recommendations",
            "Named picks with rationale",
            "SIP strategy & tax planning",
            "Long-term investment picks",
          ].map((b, i) => (
            <View key={i} style={styles.gateBenefit}>
              <View style={[styles.gateDot, { backgroundColor: "#00C896" }]} />
              <Text style={[styles.gateBenefitText, { color: C.textSecondary }]}>{b}</Text>
            </View>
          ))}
        </View>

        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push({
              pathname: "/subscription",
              params: { returnTo: "/results" },
            });
          }}
          style={({ pressed }) => [
            styles.unlockButton,
            { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}
        >
          <LinearGradient
            colors={["#00C896", "#00A07A"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.unlockGradient}
          >
            <Ionicons name="diamond-outline" size={18} color="#fff" />
            <Text style={styles.unlockText}>Unlock Premium — from $4.99/mo</Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

function ManageSubscriptionBanner({ C, isDark, planType, expiryDate }: {
  C: typeof Colors["light"]; isDark: boolean; planType: string | null; expiryDate: string | null
}) {
  const expiry = expiryDate ? new Date(expiryDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : null;

  return (
    <View style={[styles.manageBanner, { backgroundColor: isDark ? "rgba(0,200,150,0.08)" : "#F0FDF9", borderColor: "rgba(0,200,150,0.2)" }]}>
      <View style={styles.manageBannerLeft}>
        <View style={[styles.activeTag, { backgroundColor: "rgba(0,200,150,0.15)" }]}>
          <View style={styles.activeDot} />
          <Text style={styles.activeTagText}>Active</Text>
        </View>
        <Text style={[styles.managePlanName, { color: C.text }]}>
          {planType === "yearly" ? "Yearly Premium" : "Monthly Premium"}
        </Text>
        {expiry && <Text style={[styles.manageExpiry, { color: C.textMuted }]}>Renews {expiry}</Text>}
      </View>
      <Pressable
        onPress={() => router.push("/subscription")}
        style={({ pressed }) => [styles.manageBtn, { opacity: pressed ? 0.6 : 1 }]}
      >
        <Text style={styles.manageBtnText}>Manage</Text>
      </Pressable>
    </View>
  );
}

export default function ResultsScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const C = Colors[isDark ? "dark" : "light"];
  const params = useLocalSearchParams<{ answers: string }>();
  const { hasActivePlan, hasYearlyPlan, subscription } = useSubscription();

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const [answers, setAnswers] = React.useState<QuestionnaireAnswers | null>(
    params.answers ? JSON.parse(params.answers) : null
  );
  const [answersLoading, setAnswersLoading] = React.useState(!params.answers);

  useEffect(() => {
    async function loadAnswers() {
      if (params.answers) {
        const parsed: QuestionnaireAnswers = JSON.parse(params.answers);
        setAnswers(parsed);
        await AsyncStorage.setItem("investpath_last_answers", params.answers);
        setAnswersLoading(false);
      } else {
        const saved = await AsyncStorage.getItem("investpath_last_answers");
        if (saved) setAnswers(JSON.parse(saved));
        setAnswersLoading(false);
      }
    }
    loadAnswers();
  }, [params.answers]);

  const recommendation: Recommendation | null = answers ? generateRecommendation(answers) : null;
  const premiumContent = answers ? getPremiumContent(answers) : null;

  const years = answers ? horizonYearsMap[answers.horizon] : 3;
  const projection = answers && recommendation
    ? calculateProjection(answers.amountRange, answers.investmentStyle, recommendation.estimatedReturnLow, recommendation.estimatedReturnHigh, years)
    : null;

  const headerOpacity = useSharedValue(0);
  const headerY = useSharedValue(20);
  const pieScale = useSharedValue(0.7);
  const pieOpacity = useSharedValue(0);

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    headerOpacity.value = withTiming(1, { duration: 600 });
    headerY.value = withSpring(0, { damping: 18 });
    pieScale.value = withDelay(300, withSpring(1, { damping: 14 }));
    pieOpacity.value = withDelay(300, withTiming(1, { duration: 500 }));

    if (answers && recommendation) {
      saveResult(answers, recommendation).catch(() => {});
    }
  }, []);

  async function saveResult(a: QuestionnaireAnswers, r: Recommendation) {
    const existing = await AsyncStorage.getItem("investpath_history");
    const history = existing ? JSON.parse(existing) : [];
    history.unshift({ id: Date.now().toString(), date: new Date().toISOString(), profile: r.profile, answers: a });
    await AsyncStorage.setItem("investpath_history", JSON.stringify(history.slice(0, 10)));
  }

  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
    transform: [{ translateY: headerY.value }],
  }));

  const pieStyle = useAnimatedStyle(() => ({
    opacity: pieOpacity.value,
    transform: [{ scale: pieScale.value }],
  }));

  if (answersLoading) {
    return (
      <View style={[styles.container, { backgroundColor: C.background, alignItems: "center", justifyContent: "center" }]}>
        <Ionicons name="hourglass-outline" size={32} color="#00C896" />
        <Text style={[styles.errorText, { color: C.textMuted, marginTop: 12 }]}>Loading your plan...</Text>
      </View>
    );
  }

  if (!recommendation || !answers) {
    return (
      <View style={[styles.container, { backgroundColor: C.background, alignItems: "center", justifyContent: "center" }]}>
        <Text style={[styles.errorText, { color: C.textMuted }]}>Something went wrong.</Text>
        <Pressable onPress={() => router.replace("/")} style={[styles.retryBtn, { backgroundColor: "#00C896" }]}>
          <Text style={{ color: "#fff", fontFamily: "DMSans_700Bold", fontSize: 15 }}>Start Over</Text>
        </Pressable>
      </View>
    );
  }

  const profileBg = {
    Conservative: isDark ? "rgba(14,165,233,0.08)" : "#F0F9FF",
    Balanced: isDark ? "rgba(0,200,150,0.08)" : "#F0FDF9",
    Aggressive: isDark ? "rgba(245,166,35,0.08)" : "#FFFBF0",
  }[recommendation.profile];

  const profileBorder = {
    Conservative: "rgba(14,165,233,0.25)",
    Balanced: "rgba(0,200,150,0.25)",
    Aggressive: "rgba(245,166,35,0.25)",
  }[recommendation.profile];

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: topInset + 16, paddingBottom: bottomInset + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={headerStyle}>
          <View style={styles.successBanner}>
            <View style={[styles.successIcon, { backgroundColor: "rgba(0,200,150,0.12)" }]}>
              <Ionicons name="checkmark-circle" size={26} color="#00C896" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.successTitle, { color: C.text }]}>Your Investment Plan</Text>
              <Text style={[styles.successSub, { color: C.textMuted }]}>Based on your responses</Text>
            </View>
            {hasActivePlan && (
              <View style={[styles.premiumBadge, { backgroundColor: "rgba(0,200,150,0.12)" }]}>
                <Ionicons name="diamond" size={12} color="#00C896" />
                <Text style={styles.premiumBadgeText}>Premium</Text>
              </View>
            )}
          </View>

          <View style={[styles.profileCard, { backgroundColor: profileBg, borderColor: profileBorder }]}>
            <View style={styles.profileTop}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.profileLabel, { color: C.textMuted }]}>Risk Profile</Text>
                <Text style={[styles.profileName, { color: recommendation.profileColor }]}>
                  {recommendation.profile}
                </Text>
                <Text style={[styles.profileHeadline, { color: C.text }]}>{recommendation.headline}</Text>
              </View>
              <View style={[styles.profileIconBox, { backgroundColor: recommendation.profileColor + "20" }]}>
                <Ionicons
                  name={recommendation.profile === "Conservative" ? "shield-outline" : recommendation.profile === "Balanced" ? "analytics-outline" : "rocket-outline"}
                  size={26}
                  color={recommendation.profileColor}
                />
              </View>
            </View>
            <Text style={[styles.explanation, { color: C.textSecondary }]}>{recommendation.explanation}</Text>
            <View style={[styles.returnBand, { borderTopColor: profileBorder }]}>
              <Ionicons name="trending-up" size={13} color={recommendation.profileColor} />
              <Text style={[styles.returnText, { color: recommendation.profileColor }]}>
                Illustrative return: {recommendation.estimatedReturnLow}–{recommendation.estimatedReturnHigh}% per year
              </Text>
            </View>
          </View>
        </Animated.View>

        {hasActivePlan && (
          <ManageSubscriptionBanner
            C={C}
            isDark={isDark}
            planType={subscription.planType}
            expiryDate={subscription.expiryDate}
          />
        )}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: C.text }]}>Asset Allocation</Text>
          <Text style={[styles.sectionSub, { color: C.textMuted }]}>Suggested distribution across asset classes</Text>

          <Animated.View style={[styles.pieRow, pieStyle]}>
            <PieChart allocations={recommendation.allocations} />
            <View style={styles.pieLegend}>
              {recommendation.allocations.map((a, i) => (
                <View key={i} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: chartColors[i % chartColors.length] }]} />
                  <Text style={[styles.legendText, { color: C.textSecondary }]}>
                    {a.label}{" "}
                    <Text style={{ color: chartColors[i % chartColors.length], fontFamily: "DMSans_600SemiBold" }}>{a.percentage}%</Text>
                  </Text>
                </View>
              ))}
            </View>
          </Animated.View>

          <View style={styles.allocationList}>
            {recommendation.allocations.map((a, i) => (
              <AllocationRow key={i} label={a.label} percentage={a.percentage} description={a.description} color={chartColors[i % chartColors.length]} delay={i * 100} C={C} />
            ))}
          </View>
        </View>

        {projection && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: C.text }]}>Illustrative Projection</Text>
            <Text style={[styles.sectionSub, { color: C.textMuted }]}>Historical averages — not guaranteed</Text>
            <View style={styles.projRow}>
              <View style={[styles.projCard, { backgroundColor: C.card, borderColor: C.border }]}>
                <View style={[styles.projIconBox, { backgroundColor: "#0EA5E920" }]}>
                  <Ionicons name="trending-up-outline" size={16} color="#0EA5E9" />
                </View>
                <Text style={[styles.projLabel, { color: C.textMuted }]}>Low Estimate ({years}yr)</Text>
                <Text style={[styles.projValue, { color: C.text }]}>{formatCurrency(projection.low)}</Text>
              </View>
              <View style={[styles.projCard, { backgroundColor: C.card, borderColor: C.border }]}>
                <View style={[styles.projIconBox, { backgroundColor: "#00C89620" }]}>
                  <Ionicons name="rocket-outline" size={16} color="#00C896" />
                </View>
                <Text style={[styles.projLabel, { color: C.textMuted }]}>High Estimate ({years}yr)</Text>
                <Text style={[styles.projValue, { color: C.text }]}>{formatCurrency(projection.high)}</Text>
              </View>
            </View>
            <View style={[styles.projNote, { backgroundColor: isDark ? "rgba(255,255,255,0.04)" : "#F8FAFC", borderColor: C.border }]}>
              <Ionicons name="alert-circle-outline" size={13} color={C.textMuted} />
              <Text style={[styles.projNoteText, { color: C.textMuted }]}>
                Illustrative only. Actual returns depend on market conditions, fund charges, and timing.
              </Text>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <Text style={[styles.sectionTitle, { color: C.text }]}>Fund Recommendations</Text>
            {!hasActivePlan && (
              <View style={[styles.lockBadge, { backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "#F1F5F9" }]}>
                <Ionicons name="lock-closed" size={11} color={C.textMuted} />
                <Text style={[styles.lockBadgeText, { color: C.textMuted }]}>Premium</Text>
              </View>
            )}
          </View>

          {hasActivePlan && premiumContent ? (
            <>
              <Text style={[styles.sectionSub, { color: C.textMuted }]}>Curated for your risk profile and horizon</Text>
              {premiumContent.funds.map((fund, i) => (
                <FundCard key={i} fund={fund} index={i} C={C} isDark={isDark} />
              ))}
              <View style={[styles.portfolioNote, { backgroundColor: isDark ? "rgba(0,200,150,0.06)" : "#F0FDF9", borderColor: "rgba(0,200,150,0.15)" }]}>
                <Ionicons name="bulb-outline" size={15} color="#00C896" />
                <Text style={[styles.portfolioNoteText, { color: C.textSecondary }]}>{premiumContent.portfolioNote}</Text>
              </View>
            </>
          ) : (
            <PremiumGate C={C} isDark={isDark} answers={answers} />
          )}
        </View>

        {hasActivePlan && premiumContent && (
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <Text style={[styles.sectionTitle, { color: C.text }]}>Premium Insights</Text>
              <View style={[styles.lockBadge, { backgroundColor: "rgba(0,200,150,0.12)", borderColor: "rgba(0,200,150,0.2)" }]}>
                <Ionicons name="diamond" size={11} color="#00C896" />
                <Text style={[styles.lockBadgeText, { color: "#00C896" }]}>
                  {hasYearlyPlan ? "Yearly" : "Monthly"}
                </Text>
              </View>
            </View>
            <Text style={[styles.sectionSub, { color: C.textMuted }]}>Expert strategies for your investment journey</Text>
            {premiumContent.insights.map((insight, i) => (
              <InsightCard key={i} insight={insight} C={C} isDark={isDark} />
            ))}
          </View>
        )}

        <View
          style={[
            styles.mandatoryDisclaimer,
            { backgroundColor: isDark ? "rgba(245,166,35,0.06)" : "#FFFBF0", borderColor: "rgba(245,166,35,0.2)" },
          ]}
        >
          <Ionicons name="information-circle" size={15} color="#F5A623" />
          <Text style={[styles.mandatoryText, { color: isDark ? "#FCD34D" : "#92400E" }]}>
            This is general educational information only and does not constitute financial, investment, or legal advice. Market investments are subject to risk. Please consult a SEBI-registered financial advisor before making investment decisions.
          </Text>
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          { paddingBottom: bottomInset + 16, backgroundColor: C.background, borderTopColor: C.border },
        ]}
      >
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.replace("/");
          }}
          style={({ pressed }) => [styles.startOverBtn, { borderColor: C.border, opacity: pressed ? 0.7 : 1 }]}
        >
          <Ionicons name="refresh-outline" size={16} color={C.textSecondary} />
          <Text style={[styles.startOverText, { color: C.textSecondary }]}>Start Over</Text>
        </Pressable>

        {!hasActivePlan ? (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push("/subscription");
            }}
            style={({ pressed }) => [styles.premiumBtn, { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
          >
            <LinearGradient
              colors={["#00C896", "#00A07A"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.premiumBtnGradient}
            >
              <Ionicons name="diamond-outline" size={16} color="#fff" />
              <Text style={styles.premiumBtnText}>Go Premium</Text>
            </LinearGradient>
          </Pressable>
        ) : (
          <View style={[styles.savedIndicator, { backgroundColor: "rgba(0,200,150,0.1)" }]}>
            <Ionicons name="bookmark" size={14} color="#00C896" />
            <Text style={[styles.savedText, { color: "#00C896" }]}>Plan Saved</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, gap: 24 },
  errorText: { fontSize: 16, fontFamily: "DMSans_400Regular", textAlign: "center", marginBottom: 16 },
  retryBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  successBanner: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  successIcon: { width: 50, height: 50, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  successTitle: { fontSize: 20, fontFamily: "DMSans_700Bold" },
  successSub: { fontSize: 13, fontFamily: "DMSans_400Regular", marginTop: 1 },
  premiumBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  premiumBadgeText: { fontSize: 11, fontFamily: "DMSans_600SemiBold", color: "#00C896" },
  profileCard: { borderRadius: 18, borderWidth: 1, padding: 18, gap: 12 },
  profileTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  profileLabel: { fontSize: 10, fontFamily: "DMSans_500Medium", textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 },
  profileName: { fontSize: 26, fontFamily: "DMSans_700Bold", lineHeight: 32 },
  profileHeadline: { fontSize: 13, fontFamily: "DMSans_500Medium", marginTop: 2 },
  profileIconBox: { width: 52, height: 52, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  explanation: { fontSize: 14, fontFamily: "DMSans_400Regular", lineHeight: 22 },
  returnBand: { flexDirection: "row", alignItems: "center", gap: 6, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  returnText: { fontSize: 13, fontFamily: "DMSans_600SemiBold" },
  manageBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  manageBannerLeft: { gap: 2 },
  activeTag: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, alignSelf: "flex-start" },
  activeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#00C896" },
  activeTagText: { fontSize: 11, fontFamily: "DMSans_600SemiBold", color: "#00C896" },
  managePlanName: { fontSize: 15, fontFamily: "DMSans_700Bold" },
  manageExpiry: { fontSize: 12, fontFamily: "DMSans_400Regular" },
  manageBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: "rgba(0,200,150,0.3)" },
  manageBtnText: { fontSize: 13, fontFamily: "DMSans_600SemiBold", color: "#00C896" },
  section: { gap: 12 },
  sectionTitleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { fontSize: 20, fontFamily: "DMSans_700Bold", letterSpacing: -0.2 },
  sectionSub: { fontSize: 13, fontFamily: "DMSans_400Regular", marginTop: -6 },
  lockBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20, borderWidth: 1 },
  lockBadgeText: { fontSize: 11, fontFamily: "DMSans_600SemiBold" },
  pieRow: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 4 },
  pieLegend: { flex: 1, gap: 8 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 8 },
  legendDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  legendText: { fontSize: 12, fontFamily: "DMSans_400Regular", flex: 1 },
  allocationList: { gap: 16 },
  allocationRow: { gap: 5 },
  allocationHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  allocationLabelRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  colorDot: { width: 9, height: 9, borderRadius: 5 },
  allocationLabel: { fontSize: 14, fontFamily: "DMSans_600SemiBold" },
  allocationPercent: { fontSize: 15, fontFamily: "DMSans_700Bold" },
  barTrack: { height: 5, borderRadius: 3, overflow: "hidden" },
  barFill: { height: 5, borderRadius: 3 },
  allocationDesc: { fontSize: 12, fontFamily: "DMSans_400Regular" },
  projRow: { flexDirection: "row", gap: 10 },
  projCard: { flex: 1, borderRadius: 14, borderWidth: 1, padding: 14, gap: 4 },
  projIconBox: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center", marginBottom: 2 },
  projLabel: { fontSize: 11, fontFamily: "DMSans_500Medium", lineHeight: 15 },
  projValue: { fontSize: 20, fontFamily: "DMSans_700Bold" },
  projNote: { flexDirection: "row", alignItems: "flex-start", gap: 7, borderRadius: 10, borderWidth: 1, padding: 10 },
  projNoteText: { flex: 1, fontSize: 12, fontFamily: "DMSans_400Regular", lineHeight: 18 },
  premiumGate: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
  },
  premiumGateContent: {
    padding: 24,
    alignItems: "center",
    gap: 14,
  },
  lockCircle: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center" },
  gateTitle: { fontSize: 18, fontFamily: "DMSans_700Bold", textAlign: "center" },
  gateSubtitle: { fontSize: 13, fontFamily: "DMSans_400Regular", textAlign: "center", lineHeight: 20 },
  gateBenefitList: { alignSelf: "stretch", gap: 8 },
  gateBenefit: { flexDirection: "row", alignItems: "center", gap: 10 },
  gateDot: { width: 6, height: 6, borderRadius: 3, flexShrink: 0 },
  gateBenefitText: { fontSize: 13, fontFamily: "DMSans_400Regular", flex: 1 },
  unlockButton: {
    borderRadius: 14,
    overflow: "hidden",
    alignSelf: "stretch",
    marginTop: 4,
    shadowColor: "#00C896",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  unlockGradient: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14 },
  unlockText: { fontSize: 15, fontFamily: "DMSans_700Bold", color: "#fff" },
  fundCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 8 },
  fundHeader: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  fundName: { fontSize: 15, fontFamily: "DMSans_700Bold", lineHeight: 20 },
  fundCategory: { fontSize: 12, fontFamily: "DMSans_400Regular", marginTop: 1 },
  riskTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, borderWidth: 1, flexShrink: 0 },
  riskTagText: { fontSize: 11, fontFamily: "DMSans_600SemiBold" },
  fundWhy: { fontSize: 13, fontFamily: "DMSans_400Regular", lineHeight: 20 },
  fundMeta: { flexDirection: "row", alignItems: "center", gap: 5 },
  fundHorizon: { fontSize: 11, fontFamily: "DMSans_500Medium" },
  portfolioNote: { flexDirection: "row", alignItems: "flex-start", gap: 10, borderRadius: 12, borderWidth: 1, padding: 14 },
  portfolioNoteText: { flex: 1, fontSize: 13, fontFamily: "DMSans_400Regular", lineHeight: 20 },
  insightCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 8 },
  insightHeader: { gap: 3 },
  insightTag: { fontSize: 10, fontFamily: "DMSans_600SemiBold", textTransform: "uppercase", letterSpacing: 0.8 },
  insightTitle: { fontSize: 15, fontFamily: "DMSans_700Bold" },
  insightBody: { fontSize: 13, fontFamily: "DMSans_400Regular", lineHeight: 21 },
  mandatoryDisclaimer: { flexDirection: "row", alignItems: "flex-start", gap: 9, borderRadius: 12, borderWidth: 1, padding: 13 },
  mandatoryText: { flex: 1, fontSize: 12, fontFamily: "DMSans_400Regular", lineHeight: 19 },
  footer: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    paddingHorizontal: 20, paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row", gap: 10,
  },
  startOverBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 13, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1.5 },
  startOverText: { fontSize: 13, fontFamily: "DMSans_600SemiBold" },
  premiumBtn: { flex: 1, borderRadius: 12, overflow: "hidden", shadowColor: "#00C896", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10, elevation: 6 },
  premiumBtnGradient: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 13 },
  premiumBtnText: { fontSize: 15, fontFamily: "DMSans_700Bold", color: "#fff" },
  savedIndicator: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 12, paddingVertical: 13 },
  savedText: { fontSize: 14, fontFamily: "DMSans_600SemiBold" },
});
