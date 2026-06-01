import { useState } from "react";
import { Link, router } from "expo-router";
import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "../../context/AuthContext";
import { useThemeMode } from "../../context/ThemeContext";
import PoweredByHuggingFace from "../../components/PoweredByHuggingFace";
import AnimatedHFLogo from "../../components/AnimatedHFLogo";

export default function RegisterScreen() {
    const { register } = useAuth();
    const { mode, theme, toggleMode } = useThemeMode();

    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);

    async function handleRegister() {
        if (!username.trim() || !email.trim() || !password.trim()) {
            Alert.alert("Missing info", "Please fill username, email, and password.");
            return;
        }

        setSubmitting(true);
        try {
            await register(username.trim(), email.trim(), password);
            Alert.alert("Success", "Account created. Please log in.");
            router.replace("/(auth)/login");
        } catch (error) {
            const message = error instanceof Error ? error.message : "Please try again.";
            Alert.alert("Registration failed", message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={["top", "left", "right"]}>
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Theme toggle */}
                <Pressable
                    style={[styles.themeBtn, { borderColor: theme.border, backgroundColor: theme.card }]}
                    onPress={toggleMode}
                >
                    <Text style={[styles.themeBtnText, { color: theme.text }]}>
                        {mode === "dark" ? "☀️ Light" : "🌙 Dark"}
                    </Text>
                </Pressable>

                {/* Hero Section with Animated Logo */}
                <View style={styles.heroSection}>
                    <AnimatedHFLogo size="large" />
                    <Text style={[styles.heroText, { color: theme.mutedText }]}>Powered by</Text>
                    <Text style={[styles.heroSubtext, { color: theme.heading }]}>Hugging Face AI</Text>
                </View>

                {/* Form Section */}
                <View style={styles.formSection}>
                    <Text style={[styles.title, { color: theme.heading }]}>Create Account</Text>
                    <Text style={[styles.subtitle, { color: theme.mutedText }]}>Start taking notes on mobile.</Text>

                    <TextInput
                        style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.inputText }]}
                        placeholder="Username"
                        placeholderTextColor={theme.placeholder}
                        autoCapitalize="none"
                        value={username}
                        onChangeText={setUsername}
                    />

                    <TextInput
                        style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.inputText }]}
                        placeholder="Email"
                        placeholderTextColor={theme.placeholder}
                        autoCapitalize="none"
                        keyboardType="email-address"
                        value={email}
                        onChangeText={setEmail}
                    />

                    <TextInput
                        style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.inputText }]}
                        placeholder="Password"
                        placeholderTextColor={theme.placeholder}
                        secureTextEntry
                        value={password}
                        onChangeText={setPassword}
                    />

                    <Pressable style={[styles.button, { backgroundColor: theme.primary }]} onPress={handleRegister} disabled={submitting}>
                        {submitting ? <ActivityIndicator color={theme.primaryText} /> : <Text style={[styles.buttonText, { color: theme.primaryText }]}>Register</Text>}
                    </Pressable>

                    <Link href="/(auth)/login" style={[styles.link, { color: theme.primary }]}>
                        Already have an account? Log In
                    </Link>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#fff",
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingVertical: 16,
        justifyContent: "flex-start",
    },
    themeBtn: {
        alignSelf: "flex-end",
        borderWidth: 1,
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 7,
        marginBottom: 24,
    },
    themeBtnText: {
        fontSize: 12,
        fontWeight: "700",
    },
    heroSection: {
        alignItems: "center",
        justifyContent: "center",
        marginVertical: 32,
        marginBottom: 48,
    },
    heroText: {
        fontSize: 14,
        marginTop: 16,
        fontWeight: "500",
    },
    heroSubtext: {
        fontSize: 24,
        fontWeight: "700",
        marginTop: 4,
    },
    formSection: {
        flex: 1,
    },
    topRow: {
        position: "absolute",
        top: 12,
        left: 16,
        right: 16,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 8,
    },
    title: {
        fontSize: 28,
        fontWeight: "700",
        marginBottom: 6,
    },
    subtitle: {
        fontSize: 15,
        marginBottom: 20,
    },
    input: {
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
        marginBottom: 12,
        borderWidth: 1,
    },
    button: {
        borderRadius: 10,
        paddingVertical: 13,
        alignItems: "center",
        marginTop: 6,
    },
    buttonText: {
        fontWeight: "700",
        fontSize: 16,
    },
    link: {
        marginTop: 14,
        textAlign: "center",
        fontWeight: "600",
    },
});