import { Image, StyleSheet, Text, View } from "react-native";

type Props = {
  uri?: string | null;
  name?: string | null;
  size?: number;
  backgroundColor?: string;
  textColor?: string;
};

export default function UserAvatar({
  uri,
  name,
  size = 40,
  backgroundColor = "#dbe4ff",
  textColor = "#1f2937",
}: Props) {
  const initial = (name || "U").trim().charAt(0).toUpperCase() || "U";
  const borderRadius = size / 2;
  const fontSize = Math.max(12, Math.floor(size * 0.42));

  if (uri) {
    return <Image source={{ uri }} style={[styles.image, { width: size, height: size, borderRadius }]} />;
  }

  return (
    <View style={[styles.fallback, { width: size, height: size, borderRadius, backgroundColor }]}>
      <Text style={[styles.initial, { color: textColor, fontSize }]}>{initial}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    resizeMode: "cover",
  },
  fallback: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  initial: {
    fontWeight: "700",
  },
});
