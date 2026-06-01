import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";

import { useAuth } from "../../context/AuthContext";
import { useThemeMode } from "../../context/ThemeContext";
import PoweredByHuggingFace from "../../components/PoweredByHuggingFace";
import UserAvatar from "../../components/UserAvatar";

export default function ProfileScreen() {
  const { user, logout, updateProfilePicture } = useAuth();
  const { mode, theme, toggleMode } = useThemeMode();
  const [uploading, setUploading] = useState(false);

  async function handlePickProfilePicture() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permission.status !== "granted") {
        Alert.alert("Permission needed", "Please allow photo access to pick a profile picture.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (result.canceled || !result.assets?.[0]?.uri) {
        return;
      }

      const asset = result.assets[0];
      const manipulated = await ImageManipulator.manipulateAsync(
        asset.uri,
        [{ resize: { width: 512 } }],
        {
          compress: 0.65,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        }
      );

      if (!manipulated.base64) {
        throw new Error("Could not process the selected photo.");
      }

      const profilePicture = `data:image/jpeg;base64,${manipulated.base64}`;

      setUploading(true);
      await updateProfilePicture(profilePicture);
      Alert.alert("Profile updated", "Your profile picture has been saved.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not update profile picture.";
      Alert.alert("Upload failed", message);
    } finally {
      setUploading(false);
    }
  }

  async function handleLogout() {
    try {
      await logout();
      router.replace("/(auth)/login");
    } catch (error) {
      Alert.alert("Error", "Could not log out properly.");
    }
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={["top", "left", "right"]}>
      <View style={styles.topRow}>
        <PoweredByHuggingFace
          compact
          textColor={theme.mutedText}
          borderColor={theme.border}
          backgroundColor={theme.card}
        />
        <Pressable style={[styles.themeBtn, { borderColor: theme.border, backgroundColor: theme.card }]} onPress={toggleMode}>
          <Text style={[styles.themeBtnText, { color: theme.text }]}>{mode === "dark" ? "☀️ Light" : "🌙 Dark"}</Text>
        </Pressable>
      </View>

      <Text style={[styles.heading, { color: theme.heading }]}>Profile</Text>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}> 
        <View style={styles.avatarRow}>
          <UserAvatar
            uri={user?.profilePicture}
            name={user?.username}
            size={88}
            backgroundColor={theme.subtle}
            textColor={theme.heading}
          />
          <Pressable
            style={[styles.uploadButton, { backgroundColor: theme.primary }]}
            onPress={handlePickProfilePicture}
            disabled={uploading}
          >
            {uploading ? (
              <ActivityIndicator color={theme.primaryText} />
            ) : (
              <Text style={[styles.uploadText, { color: theme.primaryText }]}>Choose Photo</Text>
            )}
          </Pressable>
        </View>

        <Text style={[styles.label, { color: theme.mutedText }]}>Username</Text>
        <Text style={[styles.value, { color: theme.text }]}>{user?.username || "Unknown"}</Text>

        <Text style={[styles.label, { color: theme.mutedText }]}>Email</Text>
        <Text style={[styles.value, { color: theme.text }]}>{user?.email || "Unknown"}</Text>
      </View>

      <Pressable style={[styles.logoutButton, { backgroundColor: theme.danger }]} onPress={handleLogout}>
        <Text style={[styles.logoutText, { color: mode === "dark" ? "#1b0d0d" : "#fff" }]}>Log Out</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    gap: 8,
  },
  themeBtn: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  themeBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
  heading: {
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 16,
  },
  card: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    marginBottom: 20,
  },
  avatarRow: {
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  uploadButton: {
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  uploadText: {
    fontWeight: "700",
    fontSize: 14,
  },
  label: {
    fontSize: 13,
    marginTop: 8,
  },
  value: {
    fontSize: 17,
    fontWeight: "600",
    marginTop: 2,
  },
  logoutButton: {
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  logoutText: {
    fontWeight: "700",
    fontSize: 16,
  },
});