import { useEffect, useRef, useState } from "react";
import { Link, router } from "expo-router";
import {
    ActivityIndicator,
    Alert,
    Animated,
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

export default function LoginScreen() {
    const { login } = useAuth();
    const { mode, theme, toggleMode } = useThemeMode();
    const welcomeOpacity = useRef(new Animated.Value(0)).current;
    const welcomeScale = useRef(new Animated.Value(0.96)).current;

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [welcomeName, setWelcomeName] = useState("");
    const [showWelcome, setShowWelcome] = useState(false);

    useEffect(() => {
        return () => {
            welcomeOpacity.stopAnimation();
            welcomeScale.stopAnimation();
        };
    }, [welcomeOpacity, welcomeScale]);

    async function handleLogin() {
        if (!email.trim() || !password.trim()) {
            Alert.alert("Missing info", "Please enter your email and password.");
            return;
        }

        setSubmitting(true);
        try {
            const user = (await login(email.trim(), password)) as { username?: string } | null | undefined;
            const username = user?.username || "there";
            setWelcomeName(username);
            setShowWelcome(true);

            Animated.parallel([
                Animated.sequence([
                    Animated.timing(welcomeOpacity, {
                        toValue: 1,
                        duration: 240,
                        useNativeDriver: true,
                    }),
                    Animated.delay(650),
                    Animated.timing(welcomeOpacity, {
                        toValue: 0,
                        duration: 820,
                        useNativeDriver: true,
                    }),
                ]),
                Animated.sequence([
                    Animated.timing(welcomeScale, {
                        toValue: 1,
                        duration: 240,
                        useNativeDriver: true,
                    }),
                    Animated.delay(650),
                    Animated.timing(welcomeScale, {
                        toValue: 1.03,
                        duration: 820,
                        useNativeDriver: true,
                    }),
                ]),
            ]).start(() => {
                setShowWelcome(false);
                router.replace("/(tabs)/notes");
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : "Please try again.";
            Alert.alert("Login failed", message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={["top", "left", "right"]}>
            <View style={styles.screenWrap}>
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

                <Text style={[styles.appTitle, { color: theme.heading }]}>Note Taking App</Text>

                {/* Hero Section with Animated Logo */}
                <View style={styles.heroSection}>
                    <AnimatedHFLogo size="large" />
                    <Text style={[styles.heroText, { color: theme.mutedText }]}>Powered by</Text>
                    <Text style={[styles.heroSubtext, { color: theme.heading }]}>Hugging Face AI</Text>
                </View>

                {/* Form Section */}
                <View style={styles.formSection}>
                    <Text style={[styles.title, { color: theme.heading }]}>Welcome Back</Text>
                    <Text style={[styles.subtitle, { color: theme.mutedText }]}>Log in to continue.</Text>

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

                    <Pressable style={[styles.button, { backgroundColor: theme.primary }]} onPress={handleLogin} disabled={submitting}>
                        {submitting ? <ActivityIndicator color={theme.primaryText} /> : <Text style={[styles.buttonText, { color: theme.primaryText }]}>Log In</Text>}
                    </Pressable>

                    <Link href="/(auth)/register" style={[styles.link, { color: theme.primary }]}>
                        No account? Register
                    </Link>
                </View>
            </ScrollView>

            {showWelcome ? (
                <Animated.View
                    pointerEvents="none"
                    style={[
                        styles.welcomeOverlay,
                        {
                            backgroundColor: theme.background,
                            opacity: welcomeOpacity,
                        },
                    ]}
                >
                    <Animated.View
                        style={[
                            styles.welcomeCard,
                            {
                                backgroundColor: theme.card,
                                borderColor: theme.border,
                                transform: [{ scale: welcomeScale }],
                            },
                        ]}
                    >
                        <View style={[styles.welcomeBadge, { backgroundColor: theme.subtle }]}>
                            <Text style={[styles.welcomeBadgeEmoji, { color: theme.text }]}>🤗</Text>
                            <Text style={[styles.welcomeBadgeText, { color: theme.mutedText }]}>Hugging Face AI</Text>
                        </View>
                        <Text style={[styles.welcomeLabel, { color: theme.mutedText }]}>Welcome Back</Text>
                        <Text style={[styles.welcomeName, { color: theme.heading }]}>{welcomeName}</Text>
                    </Animated.View>
                </Animated.View>
            ) : null}
            </View>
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
    screenWrap: {
        flex: 1,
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
    appTitle: {
        fontSize: 34,
        fontWeight: "800",
        textAlign: "center",
        marginTop: 4,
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
    welcomeOverlay: {
        ...StyleSheet.absoluteFillObject,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 24,
    },
    welcomeCard: {
        width: "100%",
        maxWidth: 340,
        borderRadius: 24,
        borderWidth: 1,
        paddingVertical: 28,
        paddingHorizontal: 20,
        alignItems: "center",
        shadowColor: "#000",
        shadowOpacity: 0.14,
        shadowRadius: 22,
        shadowOffset: { width: 0, height: 10 },
        elevation: 8,
    },
    welcomeBadge: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 999,
        marginBottom: 18,
    },
    welcomeBadgeEmoji: {
        fontSize: 16,
    },
    welcomeBadgeText: {
        fontSize: 12,
        fontWeight: "700",
        letterSpacing: 0.02,
    },
    welcomeLabel: {
        fontSize: 16,
        fontWeight: "700",
        marginBottom: 6,
    },
    welcomeName: {
        fontSize: 28,
        fontWeight: "800",
        textAlign: "center",
    },
});