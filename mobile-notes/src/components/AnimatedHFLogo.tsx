import { useEffect } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

type Props = {
  size?: "small" | "large";
};

export default function AnimatedHFLogo({ size = "large" }: Props) {
  const scaleAnim = new Animated.Value(1);
  const huggingFaceEmoji = "\u{1F917}";

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.15,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [scaleAnim]);

  const fontSize = size === "large" ? 100 : 50;

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          {
            fontSize,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <Text style={[styles.emoji, { fontSize }]}>{huggingFaceEmoji}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
  emoji: {
    textAlign: "center",
  },
});
