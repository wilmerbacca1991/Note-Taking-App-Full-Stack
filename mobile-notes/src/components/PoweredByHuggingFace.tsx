import { Linking, Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  textColor: string;
  borderColor: string;
  backgroundColor: string;
  compact?: boolean;
};

export default function PoweredByHuggingFace({
  textColor,
  borderColor,
  backgroundColor,
  compact = false,
}: Props) {
  const huggingFaceEmoji = "\u{1F917}";

  return (
    <Pressable
      onPress={() => Linking.openURL("https://huggingface.co")}
      style={[
        styles.wrap,
        {
          borderColor,
          backgroundColor,
          paddingVertical: compact ? 5 : 7,
          paddingHorizontal: compact ? 10 : 12,
        },
      ]}
    >
      <View style={styles.row}>
        <Text style={[styles.emoji, { fontSize: compact ? 16 : 20, color: textColor }]}>{huggingFaceEmoji}</Text>
        <Text style={[styles.text, { color: textColor, fontSize: compact ? 11 : 13 }]}>Powered by Hugging Face AI</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: "center",
    borderWidth: 1,
    borderRadius: 999,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  emoji: {
    height: 20,
  },
  text: {
    fontWeight: "700",
  },
});
