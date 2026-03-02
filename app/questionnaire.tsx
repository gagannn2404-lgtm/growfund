import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Dimensions,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColorScheme } from "react-native";
import Colors from "@/constants/colors";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  interpolate,
  Extrapolation,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import type {
  Purpose,
  Horizon,
  ReturnExpectation,
  RiskTolerance,
  InvestmentStyle,
  AmountRange,
  QuestionnaireAnswers,
} from "@/lib/recommendation";

const { width } = Dimensions.get("window");

const TOTAL_STEPS = 6;

interface Option {
  value: string;
  label: string;
  sublabel?: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const questions: { title: string; subtitle: string; options: Option[] }[] = [
  {
    title: "Why do you want to invest?",
    subtitle: "Your primary investment purpose",
    options: [
      { value: "wealth_creation", label: "Wealth Creation", sublabel: "Grow my money over time", icon: "trending-up-outline" },
      { value: "passive_income", label: "Passive Income", sublabel: "Earn monthly / regular income", icon: "cash-outline" },
      { value: "capital_safety", label: "Capital Safety", sublabel: "Protect what I have", icon: "shield-outline" },
      { value: "beat_inflation", label: "Beat Inflation", sublabel: "Stay ahead of rising prices", icon: "flame-outline" },
      { value: "specific_goal", label: "Specific Goal", sublabel: "House, car, education, retirement", icon: "flag-outline" },
    ],
  },
  {
    title: "How long can you stay invested?",
    subtitle: "Your investment time horizon",
    options: [
      { value: "short", label: "Short Term", sublabel: "0 – 1 year", icon: "time-outline" },
      { value: "medium", label: "Medium Term", sublabel: "1 – 5 years", icon: "calendar-outline" },
      { value: "long", label: "Long Term", sublabel: "5+ years", icon: "hourglass-outline" },
    ],
  },
  {
    title: "What yearly return do you aim for?",
    subtitle: "Expected annual growth",
    options: [
      { value: "6_8", label: "6 – 8% per year", sublabel: "Low risk, stable growth", icon: "leaf-outline" },
      { value: "8_12", label: "8 – 12% per year", sublabel: "Balanced growth", icon: "analytics-outline" },
      { value: "12_18", label: "12 – 18% per year", sublabel: "High growth, some volatility", icon: "rocket-outline" },
      { value: "18_plus", label: "18%+ per year", sublabel: "Very aggressive, high risk", icon: "flash-outline" },
    ],
  },
  {
    title: "How comfortable are you with market swings?",
    subtitle: "Your risk tolerance level",
    options: [
      { value: "low", label: "Low Risk", sublabel: "I prefer stability, even if returns are modest", icon: "umbrella-outline" },
      { value: "medium", label: "Medium Risk", sublabel: "Some ups and downs are okay for better returns", icon: "pulse-outline" },
      { value: "high", label: "High Risk", sublabel: "Volatility is fine — I'm focused on long-term gains", icon: "thunderstorm-outline" },
    ],
  },
  {
    title: "How do you want to invest?",
    subtitle: "Your preferred investment style",
    options: [
      { value: "lump_sum", label: "Lump Sum", sublabel: "One-time investment", icon: "wallet-outline" },
      { value: "sip", label: "Monthly SIP", sublabel: "Regular monthly contributions", icon: "repeat-outline" },
      { value: "both", label: "Both", sublabel: "Lump sum + monthly top-ups", icon: "layers-outline" },
    ],
  },
  {
    title: "How much do you plan to invest?",
    subtitle: "Approximate investment amount (optional)",
    options: [
      { value: "below_10k", label: "Below ₹10,000", sublabel: "Starting small", icon: "ellipse-outline" },
      { value: "10k_50k", label: "₹10,000 – ₹50,000", sublabel: "Moderate investment", icon: "radio-button-on-outline" },
      { value: "50k_2L", label: "₹50,000 – ₹2,00,000", sublabel: "Significant allocation", icon: "disc-outline" },
      { value: "above_2L", label: "Above ₹2,00,000", sublabel: "Large portfolio", icon: "medal-outline" },
      { value: "skip", label: "Prefer not to say", sublabel: "Skip this question", icon: "close-circle-outline" },
    ],
  },
];

function OptionCard({
  option,
  selected,
  onPress,
  C,
}: {
  option: Option;
  selected: boolean;
  onPress: () => void;
  C: (typeof Colors)["light"];
}) {
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animStyle}>
      <Pressable
        onPress={() => {
          scale.value = withSpring(0.97, { damping: 15 }, () => {
            scale.value = withSpring(1, { damping: 12 });
          });
          onPress();
        }}
        style={({ pressed }) => [
          styles.optionCard,
          {
            backgroundColor: selected
              ? "rgba(0,200,150,0.12)"
              : C.surface,
            borderColor: selected ? "#00C896" : C.border,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <View
          style={[
            styles.optionIcon,
            {
              backgroundColor: selected
                ? "rgba(0,200,150,0.2)"
                : C.background,
              borderColor: selected ? "rgba(0,200,150,0.4)" : C.border,
            },
          ]}
        >
          <Ionicons
            name={option.icon}
            size={20}
            color={selected ? "#00C896" : C.textMuted}
          />
        </View>
        <View style={styles.optionTextBlock}>
          <Text
            style={[
              styles.optionLabel,
              {
                color: selected ? "#00C896" : C.text,
                fontFamily: selected ? "DMSans_600SemiBold" : "DMSans_500Medium",
              },
            ]}
          >
            {option.label}
          </Text>
          {option.sublabel && (
            <Text
              style={[
                styles.optionSublabel,
                { color: selected ? "rgba(0,200,150,0.7)" : C.textMuted },
              ]}
            >
              {option.sublabel}
            </Text>
          )}
        </View>
        {selected && (
          <Ionicons name="checkmark-circle" size={22} color="#00C896" />
        )}
      </Pressable>
    </Animated.View>
  );
}

export default function QuestionnaireScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const C = Colors[isDark ? "dark" : "light"];

  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<QuestionnaireAnswers>>({});

  const slideX = useSharedValue(0);
  const contentOpacity = useSharedValue(1);

  const answerKeys: (keyof QuestionnaireAnswers)[] = [
    "purpose",
    "horizon",
    "returnExpectation",
    "riskTolerance",
    "investmentStyle",
    "amountRange",
  ];

  const currentKey = answerKeys[currentStep];
  const currentAnswer = answers[currentKey];
  const question = questions[currentStep];

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  function animateTransition(direction: "forward" | "back", callback: () => void) {
    const exitX = direction === "forward" ? -30 : 30;
    contentOpacity.value = withTiming(0, { duration: 180 }, () => {
      slideX.value = direction === "forward" ? 30 : -30;
      runOnJS(callback)();
      slideX.value = withSpring(0, { damping: 20 });
      contentOpacity.value = withTiming(1, { duration: 250 });
    });
  }

  const contentStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
    transform: [{ translateX: slideX.value }],
  }));

  function handleSelect(value: string) {
    Haptics.selectionAsync();
    setAnswers((prev) => ({ ...prev, [currentKey]: value as any }));
  }

  function handleNext() {
    if (!currentAnswer) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (currentStep === TOTAL_STEPS - 1) {
      const fullAnswers = answers as QuestionnaireAnswers;
      router.push({
        pathname: "/disclaimer",
        params: { answers: JSON.stringify(fullAnswers) },
      });
    } else {
      animateTransition("forward", () => setCurrentStep((s) => s + 1));
    }
  }

  function handleBack() {
    if (currentStep === 0) {
      router.back();
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      animateTransition("back", () => setCurrentStep((s) => s - 1));
    }
  }

  const progress = (currentStep + (currentAnswer ? 1 : 0)) / TOTAL_STEPS;

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <View
        style={[
          styles.topBar,
          {
            paddingTop: topInset + 8,
            backgroundColor: C.background,
            borderBottomColor: C.border,
          },
        ]}
      >
        <Pressable onPress={handleBack} style={styles.backButton} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={C.text} />
        </Pressable>

        <View style={styles.stepInfo}>
          <Text style={[styles.stepCounter, { color: C.textMuted }]}>
            Step {currentStep + 1} of {TOTAL_STEPS}
          </Text>
        </View>

        <View style={{ width: 40 }} />
      </View>

      <View style={[styles.progressBarContainer, { backgroundColor: C.border }]}>
        <Animated.View
          style={[
            styles.progressBar,
            { width: `${progress * 100}%` },
          ]}
        />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: bottomInset + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[contentStyle]}>
          <View style={styles.questionHeader}>
            <View style={[styles.stepBubble, { backgroundColor: "rgba(0,200,150,0.12)" }]}>
              <Text style={styles.stepBubbleText}>
                {currentStep + 1}
              </Text>
            </View>
            <Text style={[styles.questionTitle, { color: C.text }]}>
              {question.title}
            </Text>
            <Text style={[styles.questionSubtitle, { color: C.textMuted }]}>
              {question.subtitle}
            </Text>
          </View>

          <View style={styles.optionsList}>
            {question.options.map((option) => (
              <OptionCard
                key={option.value}
                option={option}
                selected={currentAnswer === option.value}
                onPress={() => handleSelect(option.value)}
                C={C}
              />
            ))}
          </View>
        </Animated.View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: bottomInset + 16,
            backgroundColor: C.background,
            borderTopColor: C.border,
          },
        ]}
      >
        <Pressable
          onPress={handleNext}
          disabled={!currentAnswer}
          style={({ pressed }) => [
            styles.nextButton,
            {
              opacity: currentAnswer ? (pressed ? 0.85 : 1) : 0.4,
              transform: [{ scale: pressed && !!currentAnswer ? 0.97 : 1 }],
            },
          ]}
        >
          <LinearGradient
            colors={["#00C896", "#00A07A"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.nextGradient}
          >
            <Text style={styles.nextText}>
              {currentStep === TOTAL_STEPS - 1 ? "Get My Plan" : "Continue"}
            </Text>
            <Ionicons
              name={currentStep === TOTAL_STEPS - 1 ? "sparkles-outline" : "arrow-forward"}
              size={20}
              color="#fff"
            />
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
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
  },
  stepInfo: {
    flex: 1,
    alignItems: "center",
  },
  stepCounter: {
    fontSize: 13,
    fontFamily: "DMSans_500Medium",
  },
  progressBarContainer: {
    height: 3,
    width: "100%",
  },
  progressBar: {
    height: 3,
    backgroundColor: "#00C896",
    borderRadius: 2,
  },
  scrollContent: {
    padding: 20,
  },
  questionHeader: {
    marginBottom: 24,
    gap: 8,
  },
  stepBubble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  stepBubbleText: {
    fontSize: 16,
    fontFamily: "DMSans_700Bold",
    color: "#00C896",
  },
  questionTitle: {
    fontSize: 26,
    fontFamily: "DMSans_700Bold",
    lineHeight: 34,
    letterSpacing: -0.3,
  },
  questionSubtitle: {
    fontSize: 14,
    fontFamily: "DMSans_400Regular",
    lineHeight: 20,
  },
  optionsList: {
    gap: 10,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  optionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  optionTextBlock: {
    flex: 1,
    gap: 2,
  },
  optionLabel: {
    fontSize: 15,
    lineHeight: 20,
  },
  optionSublabel: {
    fontSize: 12,
    fontFamily: "DMSans_400Regular",
    lineHeight: 16,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  nextButton: {
    borderRadius: 14,
    overflow: "hidden",
    shadowColor: "#00C896",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  nextGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
  },
  nextText: {
    fontSize: 16,
    fontFamily: "DMSans_700Bold",
    color: "#fff",
  },
});
