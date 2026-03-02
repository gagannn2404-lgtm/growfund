import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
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
  withTiming,
  withDelay,
  withSpring,
  Easing,
  interpolate,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";

const { width, height } = Dimensions.get("window");

function FloatingOrb({ delay, x, y, size, opacity: opacityVal }: { delay: number; x: number; y: number; size: number; opacity: number }) {
  const translateY = useSharedValue(0);
  const fadeIn = useSharedValue(0);

  useEffect(() => {
    fadeIn.value = withDelay(delay, withTiming(1, { duration: 1000 }));
    const animate = () => {
      translateY.value = withTiming(-18, { duration: 2800, easing: Easing.inOut(Easing.sin) });
      setTimeout(() => {
        translateY.value = withTiming(0, { duration: 2800, easing: Easing.inOut(Easing.sin) });
        setTimeout(animate, 2800);
      }, 2800);
    };
    const t = setTimeout(animate, delay);
    return () => clearTimeout(t);
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: fadeIn.value * opacityVal,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.orb,
        { left: x, top: y, width: size, height: size, borderRadius: size / 2 },
        style,
      ]}
    />
  );
}

function StepBadge({ number, delay }: { number: number; delay: number }) {
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    scale.value = withDelay(delay, withSpring(1, { damping: 12 }));
    opacity.value = withDelay(delay, withTiming(1, { duration: 400 }));
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={[styles.stepBadge, style]}>
      <Text style={styles.stepBadgeNumber}>{number}</Text>
    </Animated.View>
  );
}

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const C = Colors[isDark ? "dark" : "light"];

  const titleOpacity = useSharedValue(0);
  const titleTranslateY = useSharedValue(30);
  const subtitleOpacity = useSharedValue(0);
  const buttonScale = useSharedValue(0.8);
  const buttonOpacity = useSharedValue(0);
  const cardsOpacity = useSharedValue(0);

  useEffect(() => {
    titleOpacity.value = withDelay(200, withTiming(1, { duration: 700 }));
    titleTranslateY.value = withDelay(200, withSpring(0, { damping: 18 }));
    subtitleOpacity.value = withDelay(500, withTiming(1, { duration: 600 }));
    cardsOpacity.value = withDelay(800, withTiming(1, { duration: 600 }));
    buttonScale.value = withDelay(1000, withSpring(1, { damping: 14 }));
    buttonOpacity.value = withDelay(1000, withTiming(1, { duration: 400 }));
  }, []);

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleTranslateY.value }],
  }));

  const subtitleStyle = useAnimatedStyle(() => ({
    opacity: subtitleOpacity.value,
  }));

  const cardsStyle = useAnimatedStyle(() => ({
    opacity: cardsOpacity.value,
  }));

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
    opacity: buttonOpacity.value,
  }));

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: C.navy }]}>
      <LinearGradient
        colors={["#0A1628", "#112240", "#0A1628"]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      <FloatingOrb delay={0} x={-40} y={height * 0.1} size={200} opacity={0.15} />
      <FloatingOrb delay={400} x={width - 80} y={height * 0.3} size={150} opacity={0.1} />
      <FloatingOrb delay={800} x={width * 0.2} y={height * 0.65} size={120} opacity={0.08} />

      <View style={[styles.content, { paddingTop: topInset + 24, paddingBottom: bottomInset + 24 }]}>
        <View style={styles.header}>
          <Animated.View style={[styles.logoRow, titleStyle]}>
            <View style={styles.logoIcon}>
              <Ionicons name="trending-up" size={28} color="#00C896" />
            </View>
            <Text style={styles.appName}>InvestPath</Text>
          </Animated.View>

          <Animated.View style={titleStyle}>
            <Text style={styles.headline}>
              Find Your{"\n"}Investment Path
            </Text>
          </Animated.View>

          <Animated.View style={subtitleStyle}>
            <Text style={styles.subtitle}>
              Get personalized investment guidance based on your goals, time horizon, and risk comfort. Educational insights for Indian investors.
            </Text>
          </Animated.View>
        </View>

        <Animated.View style={[styles.stepsRow, cardsStyle]}>
          {[
            { icon: "flag-outline" as const, label: "Set Goals" },
            { icon: "time-outline" as const, label: "Time Horizon" },
            { icon: "shield-checkmark-outline" as const, label: "Risk Profile" },
          ].map((item, i) => (
            <View key={i} style={[styles.stepCard, { backgroundColor: "rgba(255,255,255,0.07)" }]}>
              <Ionicons name={item.icon} size={22} color="#00C896" />
              <Text style={styles.stepCardText}>{item.label}</Text>
            </View>
          ))}
        </Animated.View>

        <Animated.View style={[styles.bottomSection, cardsStyle]}>
          <View style={styles.stepsIndicator}>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <StepBadge key={n} number={n} delay={900 + n * 80} />
            ))}
            <Text style={styles.stepsLabel}>6-step questionnaire</Text>
          </View>
        </Animated.View>

        <Animated.View style={buttonStyle}>
          <Pressable
            style={({ pressed }) => [
              styles.ctaButton,
              { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push("/questionnaire");
            }}
          >
            <LinearGradient
              colors={["#00C896", "#00A07A"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.ctaGradient}
            >
              <Text style={styles.ctaText}>Start My Investment Plan</Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </LinearGradient>
          </Pressable>

          <Text style={styles.disclaimer}>
            Educational guidance only · Not financial advice
          </Text>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  orb: {
    position: "absolute",
    backgroundColor: "#00C896",
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "space-between",
  },
  header: {
    gap: 16,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logoIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(0,200,150,0.15)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(0,200,150,0.3)",
  },
  appName: {
    fontSize: 22,
    fontFamily: "DMSans_700Bold",
    color: "#fff",
    letterSpacing: 0.3,
  },
  headline: {
    fontSize: 44,
    fontFamily: "DMSans_700Bold",
    color: "#fff",
    lineHeight: 52,
    letterSpacing: -0.5,
    marginTop: 8,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: "DMSans_400Regular",
    color: "rgba(255,255,255,0.6)",
    lineHeight: 24,
    marginTop: 4,
  },
  stepsRow: {
    flexDirection: "row",
    gap: 10,
  },
  stepCard: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 10,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  stepCardText: {
    fontSize: 12,
    fontFamily: "DMSans_500Medium",
    color: "rgba(255,255,255,0.7)",
    textAlign: "center",
  },
  bottomSection: {
    gap: 12,
  },
  stepsIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  stepBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(0,200,150,0.2)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(0,200,150,0.4)",
  },
  stepBadgeNumber: {
    fontSize: 11,
    fontFamily: "DMSans_600SemiBold",
    color: "#00C896",
  },
  stepsLabel: {
    fontSize: 12,
    fontFamily: "DMSans_400Regular",
    color: "rgba(255,255,255,0.4)",
    marginLeft: 4,
  },
  ctaButton: {
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#00C896",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
  },
  ctaGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 18,
    paddingHorizontal: 24,
  },
  ctaText: {
    fontSize: 17,
    fontFamily: "DMSans_700Bold",
    color: "#fff",
    letterSpacing: 0.2,
  },
  disclaimer: {
    fontSize: 12,
    fontFamily: "DMSans_400Regular",
    color: "rgba(255,255,255,0.3)",
    textAlign: "center",
    marginTop: 14,
  },
});
