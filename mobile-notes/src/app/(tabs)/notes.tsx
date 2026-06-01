import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import Markdown from "react-native-markdown-display";
import { useFocusEffect } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "../../context/AuthContext";
import { useNotes } from "../../hooks/useNotes";
import { useThemeMode } from "../../context/ThemeContext";
import PoweredByHuggingFace from "../../components/PoweredByHuggingFace";
import UserAvatar from "../../components/UserAvatar";

const TAG_PIN_COLORS = ["#ef4444", "#f59e0b", "#10b981", "#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899", "#84cc16"];

function getTagColor(tag: string) {
  let hash = 0;
  for (let i = 0; i < tag.length; i += 1) {
    hash = (hash << 5) - hash + tag.charCodeAt(i);
    hash |= 0;
  }

  return TAG_PIN_COLORS[Math.abs(hash) % TAG_PIN_COLORS.length];
}

function normalizeTags(note: any) {
  const rawTags = note?.tags ?? note?.tag ?? [];

  if (Array.isArray(rawTags)) {
    return rawTags.map((tag) => String(tag).trim()).filter(Boolean);
  }

  if (typeof rawTags === "string") {
    return rawTags.split(",").map((tag) => tag.trim()).filter(Boolean);
  }

  return [];
}

function truncateContent(text: string, limit = 280) {
  const normalized = String(text || "").replace(/\s+/g, " ").trim();
  return normalized.length > limit ? `${normalized.slice(0, limit).trim()}...` : normalized;
}

export default function NotesScreen() {
  const { token, user } = useAuth();
  const { notes, loading, fetchNotes, deleteNote } = useNotes(token);
  const { mode, theme, toggleMode } = useThemeMode();
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  useFocusEffect(
    useCallback(() => {
      fetchNotes();
    }, [fetchNotes])
  );

  function toggleExpanded(id: string) {
    setExpandedIds((current) => (
      current.includes(id)
        ? current.filter((itemId) => itemId !== id)
        : [...current, id]
    ));
  }

  function handleDelete(id: string) {
    Alert.alert("Delete note?", "Are you sure you want to delete this note?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteNote(id);
          } catch (error) {
            const message = error instanceof Error ? error.message : "Failed to delete note.";
            Alert.alert("Delete failed", message);
          }
        },
      },
    ]);
  }

  function renderItem({ item }: any) {
    const noteTags = normalizeTags(item);
    const expanded = expandedIds.includes(item._id);
    const isLongNote = (item.content || "").length > 280;

    return (
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.title, { color: theme.text }]}>{item.title}</Text>

        <View style={styles.tagsRow}>
          <Text style={[styles.tagsLabel, { color: theme.text }]}>Tags:</Text>
          <View style={styles.tagsWrap}>
            {noteTags.length > 0 ? noteTags.map((tag: string) => (
              <View key={tag} style={[styles.noteTag, { backgroundColor: theme.subtle, borderColor: theme.border }]}>
                <Text style={[styles.noteTagPin, { color: getTagColor(tag) }]}>#</Text>
                <Text style={[styles.noteTagText, { color: theme.secondaryText }]}>{tag}</Text>
              </View>
            )) : <Text style={[styles.noTagsText, { color: theme.mutedText }]}>No tags</Text>}
          </View>
        </View>

        {expanded || !isLongNote ? (
          <Markdown style={getMarkdownStyles(theme)}>{item.content || ""}</Markdown>
        ) : (
          <Text style={[styles.content, { color: theme.secondaryText }]}>{truncateContent(item.content || "")}</Text>
        )}

        {isLongNote ? (
          <Pressable style={styles.expandBtn} onPress={() => toggleExpanded(item._id)}>
            <Text style={[styles.expandBtnText, { color: theme.primary }]}>{expanded ? "Show less" : "Show more"}</Text>
          </Pressable>
        ) : null}

        {item.location?.latitude && item.location?.longitude ? (
          <Text style={[styles.location, { color: mode === "dark" ? "#7ef2aa" : "#0a6" }]}>
            Location: {item.location.latitude.toFixed(4)}, {item.location.longitude.toFixed(4)}
          </Text>
        ) : null}

        <Text style={[styles.createdAt, { color: theme.mutedText }]}>Created: {new Date(item.createdAt).toLocaleDateString()}</Text>

        <View style={styles.actions}>
          <Pressable
            style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
            onPress={() => router.push({ pathname: "/(tabs)/new-note", params: { noteId: item._id } })}
          >
            <Text style={[styles.primaryBtnText, { color: theme.primaryText }]}>Edit</Text>
          </Pressable>

          <Pressable style={[styles.deleteBtn, { backgroundColor: mode === "dark" ? "#3a1f2a" : "#fff1f1", borderColor: mode === "dark" ? "#704458" : "#f3c7c7" }]} onPress={() => handleDelete(item._id)}>
            <Text style={[styles.deleteBtnText, { color: mode === "dark" ? "#ff8fa4" : "#b71c1c" }]}>Delete</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (loading && notes.length === 0) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: theme.background }]} edges={["top", "left", "right"]}>
        <ActivityIndicator size="large" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={["top", "left", "right"]}>
      <View style={styles.topRow}>
        <UserAvatar
          uri={user?.profilePicture}
          name={user?.username}
          size={36}
          backgroundColor={theme.subtle}
          textColor={theme.heading}
        />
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

      <Text style={[styles.screenHeading, { color: theme.heading }]}>My Notes</Text>
      <FlatList
        data={notes}
        keyExtractor={(item: any) => item._id}
        renderItem={renderItem}
        contentContainerStyle={notes.length === 0 ? styles.emptyWrap : styles.listWrap}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchNotes} />}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={[styles.emptyTitle, { color: theme.heading }]}>No notes yet</Text>
            <Text style={[styles.emptyText, { color: theme.mutedText }]}>Tap New Note tab to create your first note.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 4,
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
  screenHeading: {
    fontSize: 28,
    fontWeight: "700",
    paddingHorizontal: 14,
    marginTop: 6,
    marginBottom: 6,
  },
  listWrap: { padding: 14, gap: 12 },
  emptyWrap: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  emptyBox: { alignItems: "center" },
  emptyTitle: { fontSize: 24, fontWeight: "700", color: "#123" },
  emptyText: { fontSize: 15, color: "#556", marginTop: 8, textAlign: "center" },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#d7e0ea",
    padding: 14,
    marginBottom: 10,
  },
  title: { fontSize: 18, fontWeight: "700", color: "#1d2f45", marginBottom: 8 },
  tagsRow: { marginBottom: 10 },
  tagsLabel: { fontSize: 13, fontWeight: "700", color: "#1d2f45", marginBottom: 6 },
  tagsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  noteTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#f8fbff",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#d7e0ea",
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  noteTagPin: { fontWeight: "800" },
  noteTagText: { color: "#334b66", fontWeight: "600" },
  noTagsText: { color: "#708090" },
  content: { fontSize: 14, color: "#334b66", lineHeight: 21 },
  expandBtn: { alignSelf: "flex-start", marginTop: 8 },
  expandBtnText: { color: "#1565c0", fontWeight: "700" },
  location: { marginTop: 8, fontSize: 12, color: "#0a6" },
  createdAt: { marginTop: 8, fontSize: 12, color: "#607080" },
  actions: { flexDirection: "row", gap: 8, marginTop: 12 },
  primaryBtn: {
    backgroundColor: "#1565c0",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  primaryBtnText: { color: "#fff", fontWeight: "700" },
  deleteBtn: {
    backgroundColor: "#fff1f1",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#f3c7c7",
  },
  deleteBtnText: { fontWeight: "700" },
});

function getMarkdownStyles(theme: any) {
  return {
    body: {
      color: theme.secondaryText,
      fontSize: 14,
      lineHeight: 21,
    },
    heading1: {
      color: theme.text,
      marginBottom: 6,
    },
    code_block: {
      backgroundColor: theme.subtle,
      borderRadius: 8,
      padding: 10,
      color: theme.text,
    },
    fence: {
      backgroundColor: theme.subtle,
      borderRadius: 8,
      padding: 10,
      color: theme.text,
    },
  };
}