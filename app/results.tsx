import React, { useEffect, useRef, useState } from "react";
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
  withSequence,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { G, Path, Circle } from "react-native-svg";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  generateRecommendation,
  calculateProjection,
  formatCurrency,
  horizonYearsMap,
  type QuestionnaireAnswers,
  type Recommendation,
} from "@/lib/recommendation";

const { width } = Dimensions.get("window");
const PIE_SIZE = 200;
const RADIUS = 80;
const CENTER = PIE_SIZE / 2;
const STROKE_WIDTH = 28;

function polarToCartesian(cx: number, cy: number, r: number, angle: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const s = polarToCartesian(cx, cy, r, startAngle);
  const e = polarToCartesian(cx, cy, r, endAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${largeArc} 1 ${e.x} ${e.y}`;
}

function PieChart({ allocations }: { allocations: { label: string; percentage: number }[] }) {
  let startAngle = 0;
  const segments = allocations.map((a, i) => {
    const sweep = (a.percentage / 100) * 360;
    const end = startAngle + sweep;
    const seg = { ...a, color: chartColors[i % chartColors.length], startAngle, endAngle: end - 1 };
    startAngle = end;
    return seg;
  });

  return (
    <View style={pieStyles.container}>
      <Svg width={PIE_SIZE} height={PIE_SIZE} viewBox={`0 0 ${PIE_SIZE} ${PIE_SIZE}`}>
        <G>
          {segments.map((seg, i) => (
            <Path
              key={i}
              d={describeArc(CENTER, CENTER, RADIUS, seg.startAngle, seg.endAngle)}
              fill="none"
              stroke={seg.color}
              strokeWidth={STROKE_WIDTH}
              strokeLinecap="round"
            />
          ))}
        </G>
      </Svg>
    </View>
  );
}

const pieStyles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
});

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
  C: (typeof Colors)["light"];
}) {
  const width = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withDelay(delay, withTiming(1, { duration: 400 }));
    width.value = withDelay(delay + 200, withSpring(percentage, { damping: 20 }));
  }, []);

  const barStyle = useAnimatedStyle(() => ({
    width: `${width.value}%`,
  }));

  const rowStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={[rowStyle, styles.allocationRow]}>
      <View style={styles.allocationHeader}>
        <View style={styles.allocationLabelRow}>
          <View style={[styles.colorDot, { backgroundColor: color }]} />
          <Text style={[styles.allocationLabel, { color: C.text }]}>{label}</Text>
        </View>
        <Text style={[styles.allocationPercent, { color: color }]}>{percentage}%</Text>
      </View>
      <View style={[styles.barTrack, { backgroundColor: C.border }]}>
        <Animated.View style={[styles.barFill, barStyle, { backgroundColor: color }]} />
      </View>
      <Text style={[styles.allocationDesc, { color: C.textMuted }]}>{description}</Text>
    </Animated.View>
  );
}

function ProjectionCard({
  label,
  value,
  sub,
  color,
  icon,
  C,
}: {
  label: string;
  value: string;
  sub?: string;
  color: string;
  icon: keyof typeof Ionicons.glyphMap;
  C: (typeof Colors)["light"];
}) {
  return (
    <View
      style={[
        styles.projCard,
        { backgroundColor: C.card, borderColor: C.border },
      ]}
    >
      <View style={[styles.projIconBox, { backgroundColor: color + "20" }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <Text style={[styles.projLabel, { color: C.textMuted }]}>{label}</Text>
      <Text style={[styles.projValue, { color: C.text }]}>{value}</Text>
      {sub && <Text style={[styles.projSub, { color: C.textMuted }]}>{sub}</Text>}
    </View>
  );
}

export default function ResultsScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const C = Colors[isDark ? "dark" : "light"];
  const params = useLocalSearchParams<{ answers: string }>();

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const answers: QuestionnaireAnswers = params.answers
    ? JSON.parse(params.answers)
    : null;

  const recommendation: Recommendation | null = answers
    ? generateRecommendation(answers)
    : null;

  const years = answers ? horizonYearsMap[answers.horizon] : 3;
  const projection = answers && recommendation
    ? calculateProjection(
        answers.amountRange,
        answers.investmentStyle,
        recommendation.estimatedReturnLow,
        recommendation.estimatedReturnHigh,
        years
      )
    : null;

  const headerOpacity = useSharedValue(0);
  const headerY = useSharedValue(20);
  const pieOpacity = useSharedValue(0);
  const pieScale = useSharedValue(0.7);

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    headerOpacity.value = withTiming(1, { duration: 600 });
    headerY.value = withSpring(0, { damping: 18 });
    pieOpacity.value = withDelay(300, withTiming(1, { duration: 500 }));
    pieScale.value = withDelay(300, withSpring(1, { damping: 14 }));

    if (answers && recommendation) {
      saveResult(answers, recommendation);
    }
  }, []);

  async function saveResult(a: QuestionnaireAnswers, r: Recommendation) {
    try {
      const existing = await AsyncStorage.getItem("investpath_history");
      const history = existing ? JSON.parse(existing) : [];
      const entry = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
        date: new Date().toISOString(),
        profile: r.profile,
        answers: a,
      };
      history.unshift(entry);
      const trimmed = history.slice(0, 10);
      await AsyncStorage.setItem("investpath_history", JSON.stringify(trimmed));
    } catch (e) {
      console.log("Failed to save result", e);
    }
  }

  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
    transform: [{ translateY: headerY.value }],
  }));

  const pieStyle = useAnimatedStyle(() => ({
    opacity: pieOpacity.value,
    transform: [{ scale: pieScale.value }],
  }));

  if (!recommendation || !answers) {
    return (
      <View style={[styles.container, { backgroundColor: C.background, alignItems: "center", justifyContent: "center" }]}>
        <Text style={[styles.errorText, { color: C.textMuted }]}>Something went wrong. Please try again.</Text>
        <Pressable onPress={() => router.replace("/")} style={[styles.retryBtn, { backgroundColor: "#00C896" }]}>
          <Text style={{ color: "#fff", fontFamily: "DMSans_700Bold", fontSize: 15 }}>Start Over</Text>
        </Pressable>
      </View>
    );
  }

  const profileBg = {
    Conservative: isDark ? "rgba(14,165,233,0.1)" : "#F0F9FF",
    Balanced: isDark ? "rgba(0,200,150,0.1)" : "#F0FDF9",
    Aggressive: isDark ? "rgba(245,166,35,0.1)" : "#FFFBF0",
  }[recommendation.profile];

  const profileBorder = {
    Conservative: "rgba(14,165,233,0.3)",
    Balanced: "rgba(0,200,150,0.3)",
    Aggressive: "rgba(245,166,35,0.3)",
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
            <View style={[styles.successIconBox, { backgroundColor: "rgba(0,200,150,0.15)" }]}>
              <Ionicons name="checkmark-circle" size={28} color="#00C896" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.successTitle, { color: C.text }]}>Your Investment Plan</Text>
              <Text style={[styles.successSub, { color: C.textMuted }]}>Based on your responses</Text>
            </View>
          </View>

          <View
            style={[
              styles.profileCard,
              { backgroundColor: profileBg, borderColor: profileBorder },
            ]}
          >
            <View style={styles.profileTop}>
              <View>
                <Text style={[styles.profileLabel, { color: C.textMuted }]}>Risk Profile</Text>
                <Text style={[styles.profileName, { color: recommendation.profileColor }]}>
                  {recommendation.profile}
                </Text>
                <Text style={[styles.profileHeadline, { color: C.text }]}>
                  {recommendation.headline}
                </Text>
              </View>
              <View
                style={[
                  styles.profileBadge,
                  { backgroundColor: recommendation.profileColor + "20" },
                ]}
              >
                <Ionicons
                  name={
                    recommendation.profile === "Conservative"
                      ? "shield-outline"
                      : recommendation.profile === "Balanced"
                      ? "analytics-outline"
                      : "rocket-outline"
                  }
                  size={28}
                  color={recommendation.profileColor}
                />
              </View>
            </View>

            <Text style={[styles.explanation, { color: C.textSecondary }]}>
              {recommendation.explanation}
            </Text>

            <View style={[styles.returnRange, { borderTopColor: profileBorder }]}>
              <Ionicons name="trending-up" size={14} color={recommendation.profileColor} />
              <Text style={[styles.returnText, { color: recommendation.profileColor }]}>
                Illustrative return range: {recommendation.estimatedReturnLow}% – {recommendation.estimatedReturnHigh}% per year
              </Text>
            </View>
          </View>
        </Animated.View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: C.text }]}>Asset Allocation</Text>
          <Text style={[styles.sectionSub, { color: C.textMuted }]}>
            Suggested distribution across asset classes
          </Text>

          <Animated.View style={[styles.pieSection, pieStyle]}>
            <PieChart allocations={recommendation.allocations} />
            <View style={styles.pieLegend}>
              {recommendation.allocations.map((a, i) => (
                <View key={i} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: chartColors[i % chartColors.length] }]} />
                  <Text style={[styles.legendText, { color: C.textSecondary }]}>
                    {a.label} <Text style={{ color: chartColors[i % chartColors.length], fontFamily: "DMSans_600SemiBold" }}>{a.percentage}%</Text>
                  </Text>
                </View>
              ))}
            </View>
          </Animated.View>

          <View style={styles.allocationList}>
            {recommendation.allocations.map((a, i) => (
              <AllocationRow
                key={i}
                label={a.label}
                percentage={a.percentage}
                description={a.description}
                color={chartColors[i % chartColors.length]}
                delay={i * 100}
                C={C}
              />
            ))}
          </View>
        </View>

        {projection && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: C.text }]}>Illustrative Projection</Text>
            <Text style={[styles.sectionSub, { color: C.textMuted }]}>
              Based on historical averages — not guaranteed
            </Text>

            <View style={styles.projRow}>
              <ProjectionCard
                label={`After ${years} Year${years > 1 ? "s" : ""} (Low)`}
                value={formatCurrency(projection.low)}
                icon="trending-up-outline"
                color="#0EA5E9"
                C={C}
              />
              <ProjectionCard
                label={`After ${years} Year${years > 1 ? "s" : ""} (High)`}
                value={formatCurrency(projection.high)}
                icon="rocket-outline"
                color="#00C896"
                C={C}
              />
            </View>

            <View
              style={[
                styles.projDisclaimer,
                { backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "#F8FAFC", borderColor: C.border },
              ]}
            >
              <Ionicons name="alert-circle-outline" size={14} color={C.textMuted} />
              <Text style={[styles.projDisclaimerText, { color: C.textMuted }]}>
                Illustrative only. Actual returns depend on market conditions, fund selection, charges, and timing.
              </Text>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: C.text }]}>Suggested Approach</Text>
          <View
            style={[
              styles.approachCard,
              { backgroundColor: isDark ? "rgba(0,200,150,0.08)" : "#F0FDF9", borderColor: "rgba(0,200,150,0.2)" },
            ]}
          >
            <Ionicons name="bulb-outline" size={18} color="#00C896" style={{ marginTop: 2 }} />
            <Text style={[styles.approachText, { color: C.textSecondary }]}>
              {recommendation.suggestedApproach}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.mandatoryDisclaimer,
            { backgroundColor: isDark ? "rgba(245,166,35,0.08)" : "#FFFBF0", borderColor: "rgba(245,166,35,0.25)" },
          ]}
        >
          <Ionicons name="information-circle" size={16} color="#F5A623" />
          <Text style={[styles.mandatoryDisclaimerText, { color: isDark ? "#FCD34D" : "#92400E" }]}>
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
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.replace("/");
          }}
          style={({ pressed }) => [
            styles.startOverButton,
            { borderColor: C.border, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Ionicons name="refresh-outline" size={18} color={C.textSecondary} />
          <Text style={[styles.startOverText, { color: C.textSecondary }]}>Start Over</Text>
        </Pressable>

        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
          style={({ pressed }) => [
            styles.saveButton,
            { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}
        >
          <LinearGradient
            colors={["#00C896", "#00A07A"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.saveGradient}
          >
            <Ionicons name="bookmark-outline" size={18} color="#fff" />
            <Text style={styles.saveText}>Plan Saved</Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 24,
  },
  errorText: {
    fontSize: 16,
    fontFamily: "DMSans_400Regular",
    textAlign: "center",
    marginBottom: 16,
  },
  retryBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  successBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  successIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  successTitle: {
    fontSize: 20,
    fontFamily: "DMSans_700Bold",
    lineHeight: 26,
  },
  successSub: {
    fontSize: 13,
    fontFamily: "DMSans_400Regular",
  },
  profileCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  profileTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  profileLabel: {
    fontSize: 11,
    fontFamily: "DMSans_500Medium",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 2,
  },
  profileName: {
    fontSize: 26,
    fontFamily: "DMSans_700Bold",
    lineHeight: 32,
  },
  profileHeadline: {
    fontSize: 14,
    fontFamily: "DMSans_500Medium",
    marginTop: 2,
  },
  profileBadge: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  explanation: {
    fontSize: 14,
    fontFamily: "DMSans_400Regular",
    lineHeight: 22,
  },
  returnRange: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  returnText: {
    fontSize: 13,
    fontFamily: "DMSans_600SemiBold",
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: "DMSans_700Bold",
    letterSpacing: -0.2,
  },
  sectionSub: {
    fontSize: 13,
    fontFamily: "DMSans_400Regular",
    marginTop: -6,
  },
  pieSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
    paddingVertical: 8,
  },
  pieLegend: {
    flex: 1,
    gap: 8,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    flexShrink: 0,
  },
  legendText: {
    fontSize: 12,
    fontFamily: "DMSans_400Regular",
    flex: 1,
  },
  allocationList: {
    gap: 16,
  },
  allocationRow: {
    gap: 6,
  },
  allocationHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  allocationLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  allocationLabel: {
    fontSize: 14,
    fontFamily: "DMSans_600SemiBold",
  },
  allocationPercent: {
    fontSize: 16,
    fontFamily: "DMSans_700Bold",
  },
  barTrack: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  barFill: {
    height: 6,
    borderRadius: 3,
  },
  allocationDesc: {
    fontSize: 12,
    fontFamily: "DMSans_400Regular",
  },
  projRow: {
    flexDirection: "row",
    gap: 10,
  },
  projCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 4,
  },
  projIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  projLabel: {
    fontSize: 11,
    fontFamily: "DMSans_500Medium",
    lineHeight: 16,
  },
  projValue: {
    fontSize: 20,
    fontFamily: "DMSans_700Bold",
    lineHeight: 26,
  },
  projSub: {
    fontSize: 11,
    fontFamily: "DMSans_400Regular",
  },
  projDisclaimer: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
  },
  projDisclaimerText: {
    flex: 1,
    fontSize: 12,
    fontFamily: "DMSans_400Regular",
    lineHeight: 18,
  },
  approachCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
  },
  approachText: {
    flex: 1,
    fontSize: 14,
    fontFamily: "DMSans_400Regular",
    lineHeight: 22,
  },
  mandatoryDisclaimer: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 8,
  },
  mandatoryDisclaimerText: {
    flex: 1,
    fontSize: 12,
    fontFamily: "DMSans_400Regular",
    lineHeight: 20,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 10,
  },
  startOverButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  startOverText: {
    fontSize: 14,
    fontFamily: "DMSans_600SemiBold",
  },
  saveButton: {
    flex: 1,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#00C896",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  saveGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
  },
  saveText: {
    fontSize: 15,
    fontFamily: "DMSans_700Bold",
    color: "#fff",
  },
});
