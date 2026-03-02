import React, { useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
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
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";

export default function DisclaimerScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const C = Colors[isDark ? "dark" : "light"];
  const params = useLocalSearchParams<{ answers: string }>();

  const iconScale = useSharedValue(0);
  const contentOpacity = useSharedValue(0);
  const buttonOpacity = useSharedValue(0);

  useEffect(() => {
    iconScale.value = withSpring(1, { damping: 12 });
    contentOpacity.value = withDelay(200, withTiming(1, { duration: 500 }));
    buttonOpacity.value = withDelay(600, withTiming(1, { duration: 400 }));
  }, []);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }],
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
  }));

  const buttonStyle = useAnimatedStyle(() => ({
    opacity: buttonOpacity.value,
  }));

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const points = [
    "This app provides general educational information about investment options available in India.",
    "All recommendations are based on a rule-based algorithm and reflect general best practices — not personalized financial advice.",
    "Projected returns are illustrative only, based on historical averages. Actual returns may vary significantly.",
    "All investments are subject to market risks. Past performance does not guarantee future results.",
    "Please consult a SEBI-registered financial advisor before making any investment decisions.",
  ];

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: topInset + 20, paddingBottom: bottomInset + 120 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[styles.iconWrapper, iconStyle]}>
          <LinearGradient
            colors={["rgba(245,166,35,0.2)", "rgba(245,166,35,0.05)"]}
            style={styles.iconCircle}
          >
            <View style={styles.iconInner}>
              <Ionicons name="information-circle" size={40} color="#F5A623" />
            </View>
          </LinearGradient>
        </Animated.View>

        <Animated.View style={contentStyle}>
          <Text style={[styles.title, { color: C.text }]}>
            Important Notice
          </Text>
          <Text style={[styles.subtitle, { color: C.textMuted }]}>
            Please read before viewing your results
          </Text>

          <View
            style={[
              styles.disclaimerCard,
              { backgroundColor: isDark ? "rgba(245,166,35,0.08)" : "#FFFBF0", borderColor: "rgba(245,166,35,0.3)" },
            ]}
          >
            {points.map((point, i) => (
              <View key={i} style={styles.pointRow}>
                <View style={styles.bulletDot} />
                <Text style={[styles.pointText, { color: C.textSecondary }]}>
                  {point}
                </Text>
              </View>
            ))}
          </View>

          <View
            style={[
              styles.sebiNotice,
              { backgroundColor: isDark ? "rgba(14,165,233,0.08)" : "#F0F9FF", borderColor: "rgba(14,165,233,0.25)" },
            ]}
          >
            <Ionicons name="shield-checkmark" size={18} color="#0EA5E9" />
            <Text style={[styles.sebiText, { color: isDark ? "#7DD3FC" : "#0369A1" }]}>
              Always verify with a SEBI-registered investment advisor before investing.
            </Text>
          </View>
        </Animated.View>
      </ScrollView>

      <Animated.View
        style={[
          styles.footer,
          {
            paddingBottom: bottomInset + 16,
            backgroundColor: C.background,
            borderTopColor: C.border,
          },
          buttonStyle,
        ]}
      >
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push({
              pathname: "/results",
              params: { answers: params.answers },
            });
          }}
          style={({ pressed }) => [
            styles.understandButton,
            { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}
        >
          <LinearGradient
            colors={["#00C896", "#00A07A"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.buttonGradient}
          >
            <Ionicons name="checkmark-circle" size={20} color="#fff" />
            <Text style={styles.buttonText}>I Understand — Show My Plan</Text>
          </LinearGradient>
        </Pressable>

        <Pressable
          onPress={() => router.back()}
          style={styles.backLink}
        >
          <Text style={[styles.backLinkText, { color: C.textMuted }]}>
            Go back
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    gap: 20,
  },
  iconWrapper: {
    alignSelf: "center",
    marginBottom: 4,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  iconInner: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(245,166,35,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 28,
    fontFamily: "DMSans_700Bold",
    textAlign: "center",
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: "DMSans_400Regular",
    textAlign: "center",
    marginTop: 4,
  },
  disclaimerCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  pointRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#F5A623",
    marginTop: 7,
    flexShrink: 0,
  },
  pointText: {
    flex: 1,
    fontSize: 14,
    fontFamily: "DMSans_400Regular",
    lineHeight: 22,
  },
  sebiNotice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  sebiText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "DMSans_500Medium",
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
    gap: 8,
  },
  understandButton: {
    borderRadius: 14,
    overflow: "hidden",
    shadowColor: "#00C896",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  buttonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
  },
  buttonText: {
    fontSize: 16,
    fontFamily: "DMSans_700Bold",
    color: "#fff",
  },
  backLink: {
    alignItems: "center",
    paddingVertical: 8,
  },
  backLinkText: {
    fontSize: 14,
    fontFamily: "DMSans_400Regular",
  },
});
