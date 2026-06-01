import { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import * as Location from "expo-location";
import Markdown from "react-native-markdown-display";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "../../context/AuthContext";
import { useNotes } from "../../hooks/useNotes";
import { summarizeNote, generateTags, extractActions } from "../../api/ai";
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

function parseAction(action: string) {
    const match = action.trim().match(/^(High|Medium|Low)\s*:\s*(.+)$/i);
    if (!match) {
        return { priority: "", text: action };
    }

    return {
        priority: match[1].toLowerCase(),
        text: match[2],
    };
}

function sortActions(actions: string[]) {
    const order: Record<string, number> = { high: 0, medium: 1, low: 2, none: 3 };

    return [...actions].sort((a, b) => {
        const aMatch = a.trim().match(/^(High|Medium|Low)\s*:/i);
        const bMatch = b.trim().match(/^(High|Medium|Low)\s*:/i);
        const aPriority = aMatch ? aMatch[1].toLowerCase() : "none";
        const bPriority = bMatch ? bMatch[1].toLowerCase() : "none";
        return order[aPriority] - order[bPriority];
    });
}

export default function NewNoteScreen() {
    const params = useLocalSearchParams<{ noteId?: string }>();
    const noteId = typeof params.noteId === "string" ? params.noteId : "";
    const isEditing = Boolean(noteId);
    const contentRef = useRef<TextInput | null>(null);

    const { token, user } = useAuth();
    const { mode, theme, toggleMode } = useThemeMode();
    const { getNote, createNote, updateNote, saveDraft, loadDraft, clearDraft } = useNotes(token);

    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [selection, setSelection] = useState({ start: 0, end: 0 });
    const [previewMode, setPreviewMode] = useState(false);
    const [summary, setSummary] = useState("");
    const [suggestedTags, setSuggestedTags] = useState<string[]>([]);
    const [selectedTags, setSelectedTags] = useState<string[]>([]);
    const [actions, setActions] = useState<string[]>([]);
    const [aiLoading, setAiLoading] = useState({
        summary: false,
        tags: false,
        actions: false,
    });
    const [locationData, setLocationData] = useState<null | {
        latitude: number | null;
        longitude: number | null;
        label: string;
    }>(null);
    const [submitting, setSubmitting] = useState(false);
    const [loadingDraft, setLoadingDraft] = useState(true);

    useEffect(() => {
        let mounted = true;

        async function bootstrapEditor() {
            try {
                if (isEditing) {
                    const note = await getNote(noteId);
                    if (!mounted) return;
                    setTitle(note?.title || "");
                    setContent(note?.content || "");
                    setSelectedTags(Array.isArray(note?.tags) ? note.tags : []);
                    setLocationData(note?.location || null);
                } else {
                    const draft = await loadDraft();
                    if (!mounted) return;
                    setTitle(draft?.title || "");
                    setContent(draft?.content || "");
                    setSelectedTags(Array.isArray(draft?.selectedTags) ? draft.selectedTags : []);
                    setLocationData(draft?.locationData || null);
                }
            } catch (error) {
                if (isEditing) {
                    const message = error instanceof Error ? error.message : "Could not load note.";
                    Alert.alert("Load failed", message, [{ text: "OK", onPress: () => router.replace("/(tabs)/notes") }]);
                }
            } finally {
                if (mounted) {
                    setLoadingDraft(false);
                }
            }
        }

        bootstrapEditor();

        return () => {
            mounted = false;
        };
    }, [getNote, isEditing, loadDraft, noteId]);

    useEffect(() => {
        if (loadingDraft || isEditing) return;

        const timer = setTimeout(() => {
            saveDraft({ title, content, selectedTags, locationData });
        }, 400);

        return () => clearTimeout(timer);
    }, [title, content, selectedTags, locationData, saveDraft, loadingDraft, isEditing]);

    function applyFormat(format: "bold" | "italic" | "heading" | "code") {
        const start = selection.start;
        const end = selection.end;
        const selected = content.slice(start, end);
        const base = selected || (format === "heading" ? "Heading" : "text");

        let formatted = base;
        if (format === "bold") formatted = `**${base}**`;
        if (format === "italic") formatted = `*${base}*`;
        if (format === "heading") formatted = `# ${base}`;
        if (format === "code") formatted = `\`\`\`\n${base}\n\`\`\``;

        const next = `${content.slice(0, start)}${formatted}${content.slice(end)}`;
        const cursor = start + formatted.length;
        setContent(next);
        setSelection({ start: cursor, end: cursor });
        requestAnimationFrame(() => contentRef.current?.focus());
    }

    function toggleSelectedTag(tag: string) {
        setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
    }

    function clearSelectedTags() {
        setSelectedTags([]);
    }

    async function handleAttachLocation() {
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== "granted") {
                Alert.alert("Permission needed", "Location permission was denied.");
                return;
            }

            const position = await Location.getCurrentPositionAsync({});
            setLocationData({
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
                label: "Captured on mobile",
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : "Could not capture location.";
            Alert.alert("Location error", message);
        }
    }
    async function handleSummarize() {
        if (!content || content.trim().length < 50) {
            Alert.alert("Too short", "Please write at least 50 characters for summary.");
            return;
        }

        setAiLoading((prev) => ({ ...prev, summary: true }));
        try {
            const data = await summarizeNote(content);
            setSummary(data?.summary || "");
        } catch (error) {
            const message = error instanceof Error ? error.message : "Could not summarize.";
            Alert.alert("AI Summary error", message);
        } finally {
            setAiLoading((prev) => ({ ...prev, summary: false }));
        }
    }

    async function handleGenerateTags() {
        if (!content || content.trim().length < 30) {
            Alert.alert("Too short", "Please write at least 30 characters for tags.");
            return;
        }

        setAiLoading((prev) => ({ ...prev, tags: true }));
        try {
            const data = await generateTags(title, content);
            const tags = Array.isArray(data?.tags) ? data.tags : [];
            setSuggestedTags(tags);
        } catch (error) {
            const message = error instanceof Error ? error.message : "Could not generate tags.";
            Alert.alert("AI Tags error", message);
        } finally {
            setAiLoading((prev) => ({ ...prev, tags: false }));
        }
    }

    async function handleExtractActions() {
        if (!content || content.trim().length < 30) {
            Alert.alert("Too short", "Please write at least 30 characters for actions.");
            return;
        }

        setAiLoading((prev) => ({ ...prev, actions: true }));
        try {
            const data = await extractActions(title, content);
            const list = Array.isArray(data?.actions) ? data.actions : [];
            setActions(list);
        } catch (error) {
            const message = error instanceof Error ? error.message : "Could not extract actions.";
            Alert.alert("AI Actions error", message);
        } finally {
            setAiLoading((prev) => ({ ...prev, actions: false }));
        }
    }

    function handleApplySummary() {
        if (!summary || summary === "No summary generated.") {
            Alert.alert("No summary", "Generate a summary first.");
            return;
        }

        Alert.alert("Replace note?", "Replace your full note content with the AI summary?", [
            { text: "Cancel", style: "cancel" },
            {
                text: "Replace",
                style: "destructive",
                onPress: () => {
                    setContent(summary);
                    setPreviewMode(false);
                    requestAnimationFrame(() => contentRef.current?.focus());
                },
            },
        ]);
    }

    function handleCancel() {
        if (isEditing) {
            router.replace("/(tabs)/notes");
            return;
        }

        clearDraft();
        setTitle("");
        setContent("");
        setSelectedTags([]);
        setLocationData(null);
        setSummary("");
        setSuggestedTags([]);
        setActions([]);
        setPreviewMode(false);
    }

    async function handleSaveNote() {
        if (!title.trim() || !content.trim()) {
            Alert.alert("Missing fields", "Title and content are required.");
            return;
        }

        const payload = {
            title: title.trim(),
            content: content.trim(),
            tags: selectedTags,
            location: locationData || {
                latitude: null,
                longitude: null,
                label: "",
            },
        };

        setSubmitting(true);
        try {
            if (isEditing) {
                await updateNote(noteId, payload);
                Alert.alert("Updated", "Your note has been updated.", [
                    { text: "OK", onPress: () => router.replace("/(tabs)/notes") },
                ]);
            } else {
                await createNote(payload);
                await clearDraft();
                setTitle("");
                setContent("");
                setSelectedTags([]);
                setLocationData(null);
                setSummary("");
                setSuggestedTags([]);
                setActions([]);
                setPreviewMode(false);
                Alert.alert("Saved", "Your note has been created.");
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Could not save note.";
            Alert.alert(isEditing ? "Update failed" : "Save failed", message);
        } finally {
            setSubmitting(false);
        }
    }

    if (loadingDraft) {
        return (
            <SafeAreaView style={[styles.center, { backgroundColor: theme.background }]} edges={["top", "left", "right"]}>
                <ActivityIndicator size="large" />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]} edges={["top", "left", "right"]}>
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

        <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.background }]}>
            <Text style={[styles.heading, { color: theme.heading }]}>{isEditing ? "Edit Note" : "Create Note"}</Text>

            <TextInput
                style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.inputText }]}
                placeholder="Title"
                placeholderTextColor={theme.placeholder}
                value={title}
                onChangeText={setTitle}
            />

            <View style={styles.toolbar}>
                <Pressable style={[styles.toolBtn, { backgroundColor: theme.card, borderColor: theme.border }]} onPress={() => applyFormat("bold")}>
                    <Text style={[styles.toolBtnText, { color: theme.text }]}>B</Text>
                </Pressable>
                <Pressable style={[styles.toolBtn, { backgroundColor: theme.card, borderColor: theme.border }]} onPress={() => applyFormat("italic")}>
                    <Text style={[styles.toolBtnText, { color: theme.text }]}>I</Text>
                </Pressable>
                <Pressable style={[styles.toolBtn, { backgroundColor: theme.card, borderColor: theme.border }]} onPress={() => applyFormat("heading")}>
                    <Text style={[styles.toolBtnText, { color: theme.text }]}>H1</Text>
                </Pressable>
                <Pressable style={[styles.toolBtn, { backgroundColor: theme.card, borderColor: theme.border }]} onPress={() => applyFormat("code")}>
                    <Text style={[styles.toolBtnText, { color: theme.text }]}>Code</Text>
                </Pressable>
                <Pressable style={[styles.toolBtnWide, { backgroundColor: theme.card, borderColor: theme.primary }]} onPress={() => setPreviewMode((v) => !v)}>
                    <Text style={[styles.toolBtnText, { color: theme.text }]}>{previewMode ? "Edit" : "Preview"}</Text>
                </Pressable>
            </View>

            {previewMode ? (
                <View style={[styles.previewBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Markdown style={markdownStyles}>{content || "_Nothing to preview yet._"}</Markdown>
                </View>
            ) : (
                <TextInput
                    ref={contentRef}
                    style={[styles.input, styles.textArea, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.inputText }]}
                    placeholder="Write your note in Markdown... Try: **bold**, *italic*, # Heading, `code`"
                    placeholderTextColor={theme.placeholder}
                    multiline
                    value={content}
                    onChangeText={setContent}
                    selection={selection}
                    onSelectionChange={({ nativeEvent }) => setSelection(nativeEvent.selection)}
                />
            )}

            <Pressable style={[styles.locationBtn, { backgroundColor: theme.card, borderColor: theme.primary }]} onPress={handleSummarize} disabled={aiLoading.summary}>
                <Text style={[styles.locationBtnText, { color: theme.primary }]}>
                    {aiLoading.summary ? "Summarizing..." : "AI Summarize"}
                </Text>
            </Pressable>

            <Pressable style={[styles.locationBtn, { backgroundColor: theme.card, borderColor: theme.primary }]} onPress={handleGenerateTags} disabled={aiLoading.tags}>
                <Text style={[styles.locationBtnText, { color: theme.primary }]}>
                    {aiLoading.tags ? "Generating tags..." : "Generate Tags"}
                </Text>
            </Pressable>

            <Pressable style={[styles.locationBtn, { backgroundColor: theme.card, borderColor: theme.primary }]} onPress={handleExtractActions} disabled={aiLoading.actions}>
                <Text style={[styles.locationBtnText, { color: theme.primary }]}>
                    {aiLoading.actions ? "Extracting actions..." : "Extract Actions"}
                </Text>
            </Pressable>

            <Pressable style={[styles.locationBtn, { backgroundColor: theme.card, borderColor: theme.primary }]} onPress={handleAttachLocation}>
                <Text style={[styles.locationBtnText, { color: theme.primary }]}>Attach Current Location</Text>
            </Pressable>

            {locationData?.latitude && locationData?.longitude ? (
                <Text style={[styles.locationText, { color: mode === "dark" ? "#7ef2aa" : "#0a6" }]}>
                    Attached: {locationData.latitude.toFixed(5)}, {locationData.longitude.toFixed(5)}
                </Text>
            ) : (
                <Text style={[styles.locationTextMuted, { color: theme.mutedText }]}>No location attached yet.</Text>
            )}

            {summary ? (
                <View style={[styles.cardBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.cardTitle, { color: theme.text }]}>Summary</Text>
                    <Text style={[styles.cardText, { color: theme.secondaryText }]}>{summary}</Text>
                    {summary !== "No summary generated." ? (
                        <Pressable style={[styles.secondaryActionBtn, { backgroundColor: theme.subtle }]} onPress={handleApplySummary}>
                            <Text style={[styles.secondaryActionBtnText, { color: theme.primary }]}>Replace note with summary</Text>
                        </Pressable>
                    ) : null}
                </View>
            ) : null}

            <View style={[styles.cardBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>Selected Tags for this Note</Text>
                {selectedTags.length === 0 ? (
                    <Text style={[styles.cardText, { color: theme.secondaryText }]}>No tags selected yet.</Text>
                ) : (
                    <>
                        <View style={styles.selectedTagsWrap}>
                            {selectedTags.map((tag) => (
                                <Pressable key={tag} style={[styles.selectedTag, { borderColor: getTagColor(tag) }]} onPress={() => toggleSelectedTag(tag)}>
                                    <Text style={[styles.selectedTagPin, { color: getTagColor(tag) }]}>#</Text>
                                    <Text style={[styles.selectedTagText, { color: theme.text }]}>{tag}</Text>
                                    <Text style={[styles.selectedTagRemove, { color: theme.mutedText }]}>x</Text>
                                </Pressable>
                            ))}
                        </View>
                        <Pressable style={styles.clearTagsBtn} onPress={clearSelectedTags}>
                            <Text style={[styles.clearTagsBtnText, { color: mode === "dark" ? "#ff8fa4" : "#b71c1c" }]}>Clear all</Text>
                        </Pressable>
                    </>
                )}
            </View>

            {suggestedTags.length > 0 ? (
                <View style={[styles.cardBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.cardTitle, { color: theme.text }]}>Suggested Tags</Text>
                    <FlatList
                        data={suggestedTags}
                        keyExtractor={(item) => item}
                        numColumns={2}
                        scrollEnabled={false}
                        columnWrapperStyle={styles.tagsColumn}
                        renderItem={({ item }) => {
                            const selected = selectedTags.includes(item);
                            return (
                                <Pressable
                                    style={[styles.suggestedTag, { backgroundColor: theme.card, borderColor: theme.border }, selected && [styles.suggestedTagSelected, { borderColor: theme.primary, backgroundColor: theme.primary }]]}
                                    onPress={() => toggleSelectedTag(item)}
                                >
                                    <Text style={[styles.suggestedTagText, { color: theme.text }, selected && [styles.suggestedTagTextSelected, { color: theme.primaryText }]]}>{item}</Text>
                                </Pressable>
                            );
                        }}
                    />
                </View>
            ) : null}

            {actions.length > 0 ? (
                <View style={[styles.cardBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.cardTitle, { color: theme.text }]}>Action Items</Text>
                    {sortActions(actions).map((action, index) => {
                        const parsed = parseAction(action);
                        return (
                            <View key={`${action}-${index}`} style={styles.actionRow}>
                                {parsed.priority ? (
                                    <Text
                                        style={[
                                            styles.priorityBadge,
                                            parsed.priority === "high" && styles.priorityHigh,
                                            parsed.priority === "medium" && styles.priorityMedium,
                                            parsed.priority === "low" && styles.priorityLow,
                                        ]}
                                    >
                                        {parsed.priority.charAt(0).toUpperCase() + parsed.priority.slice(1)}
                                    </Text>
                                ) : null}
                                <Text style={[styles.actionText, { color: theme.secondaryText }]}>{parsed.text}</Text>
                            </View>
                        );
                    })}
                </View>
            ) : null}

            <Pressable style={[styles.saveBtn, { backgroundColor: theme.primary }]} onPress={handleSaveNote} disabled={submitting}>
                {submitting ? <ActivityIndicator color={theme.primaryText} /> : <Text style={[styles.saveBtnText, { color: theme.primaryText }]}>{isEditing ? "Update Note" : "Add Note"}</Text>}
            </Pressable>

            <Pressable style={[styles.cancelBtn, { backgroundColor: theme.card, borderColor: theme.border }]} onPress={handleCancel}>
                <Text style={[styles.cancelBtnText, { color: theme.text }]}>{isEditing ? "Cancel Edit" : "Clear Draft"}</Text>
            </Pressable>
        </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
    },
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    topRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 2,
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
    container: {
        padding: 16,
        flexGrow: 1,
    },
    heading: {
        fontSize: 28,
        fontWeight: "700",
        color: "#123",
        marginTop: 8,
        marginBottom: 14,
    },
    toolbar: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
        marginBottom: 12,
    },
    toolBtn: {
        backgroundColor: "#fff",
        borderWidth: 1,
        borderColor: "#d7e0ea",
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 10,
    },
    toolBtnWide: {
        backgroundColor: "#fff",
        borderWidth: 1,
        borderColor: "#9dc0ea",
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 10,
    },
    toolBtnText: {
        color: "#1d2f45",
        fontWeight: "700",
    },
    input: {
        backgroundColor: "#fff",
        borderWidth: 1,
        borderColor: "#d7e0ea",
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginBottom: 12,
        color: "#1d2f45",
    },
    textArea: {
        minHeight: 140,
        textAlignVertical: "top",
    },
    previewBox: {
        backgroundColor: "#fff",
        borderWidth: 1,
        borderColor: "#d7e0ea",
        borderRadius: 10,
        minHeight: 140,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginBottom: 12,
    },
    locationBtn: {
        backgroundColor: "#fff",
        borderWidth: 1,
        borderColor: "#9dc0ea",
        borderRadius: 10,
        paddingVertical: 10,
        alignItems: "center",
        marginBottom: 8,
    },
    locationBtnText: {
        color: "#1565c0",
        fontWeight: "700",
    },
    locationText: {
        color: "#0a6",
        marginBottom: 14,
        fontSize: 13,
    },
    locationTextMuted: {
        color: "#708090",
        marginBottom: 14,
        fontSize: 13,
    },
    saveBtn: {
        backgroundColor: "#1565c0",
        borderRadius: 10,
        paddingVertical: 12,
        alignItems: "center",
    },
    saveBtnText: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "700",
    },
    cardBox: {
        backgroundColor: "#fff",
        borderRadius: 10,
        borderWidth: 1,
        borderColor: "#d7e0ea",
        padding: 12,
        marginBottom: 10,
    },
    cardTitle: {
        fontWeight: "700",
        marginBottom: 6,
        color: "#1d2f45",
    },
    cardText: {
        color: "#334b66",
    },
    secondaryActionBtn: {
        marginTop: 10,
        alignSelf: "flex-start",
        backgroundColor: "#eef5ff",
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    secondaryActionBtnText: {
        color: "#1565c0",
        fontWeight: "700",
    },
    selectedTagsWrap: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },
    selectedTag: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        borderWidth: 1,
        borderRadius: 999,
        backgroundColor: "#fff",
        paddingHorizontal: 10,
        paddingVertical: 7,
    },
    selectedTagPin: {
        fontWeight: "800",
    },
    selectedTagText: {
        color: "#1d2f45",
        fontWeight: "600",
    },
    selectedTagRemove: {
        color: "#607080",
        fontWeight: "700",
    },
    clearTagsBtn: {
        marginTop: 10,
        alignSelf: "flex-start",
    },
    clearTagsBtnText: {
        color: "#b71c1c",
        fontWeight: "700",
    },
    tagsColumn: {
        gap: 10,
        marginBottom: 10,
    },
    suggestedTag: {
        flex: 1,
        borderWidth: 1,
        borderColor: "#d7e0ea",
        borderRadius: 999,
        backgroundColor: "#fff",
        alignItems: "center",
        paddingHorizontal: 12,
        paddingVertical: 10,
    },
    suggestedTagSelected: {
        backgroundColor: "#1565c0",
        borderColor: "#1565c0",
    },
    suggestedTagText: {
        color: "#1d2f45",
        fontWeight: "700",
    },
    suggestedTagTextSelected: {
        color: "#fff",
    },
    actionRow: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 8,
        marginBottom: 10,
    },
    priorityBadge: {
        borderRadius: 999,
        paddingHorizontal: 9,
        paddingVertical: 4,
        fontSize: 12,
        fontWeight: "700",
        overflow: "hidden",
    },
    priorityHigh: {
        backgroundColor: "#fdecec",
        color: "#c62828",
    },
    priorityMedium: {
        backgroundColor: "#fff4dd",
        color: "#ef6c00",
    },
    priorityLow: {
        backgroundColor: "#e8f5e9",
        color: "#2e7d32",
    },
    actionText: {
        flex: 1,
        color: "#334b66",
        lineHeight: 20,
    },
    cancelBtn: {
        marginTop: 10,
        borderRadius: 10,
        paddingVertical: 12,
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#d7e0ea",
        backgroundColor: "#fff",
    },
    cancelBtnText: {
        color: "#1d2f45",
        fontWeight: "700",
        fontSize: 16,
    },
});

const markdownStyles = {
    body: {
        color: "#334b66",
        fontSize: 15,
        lineHeight: 22,
    },
    heading1: {
        color: "#123",
        marginBottom: 8,
    },
    code_block: {
        backgroundColor: "#f4f7fb",
        borderRadius: 8,
        padding: 12,
        color: "#1d2f45",
    },
    fence: {
        backgroundColor: "#f4f7fb",
        borderRadius: 8,
        padding: 12,
        color: "#1d2f45",
    },
};