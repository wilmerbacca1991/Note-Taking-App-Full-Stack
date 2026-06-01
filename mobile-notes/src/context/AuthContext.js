import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { apiRequest } from "../api/api";

const AuthContext = createContext({
  token: null,
  user: { username: "", email: "", profilePicture: "" },
  loading: true,
  login: async (email, password) => {},
  register: async (username, email, password) => {},
  updateProfilePicture: async (profilePicture) => {},
  logout: async () => {},
});

const TOKEN_KEY = "notes_token";
const USER_KEY = "notes_user";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStoredAuth() {
      try {
        const savedToken = await SecureStore.getItemAsync(TOKEN_KEY);
        const savedUser = await SecureStore.getItemAsync(USER_KEY);

        if (savedToken) {
          setToken(savedToken);
        }

        if (savedUser) {
          setUser(JSON.parse(savedUser));
        }
      } catch (error) {
        console.log("Error loading stored auth:", error);
      } finally {
        setLoading(false);
      }
    }

    loadStoredAuth();
  }, []);

  async function login(email, password) {
    const data = await apiRequest("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    setToken(data.token);
    setUser(data.user);

    await SecureStore.setItemAsync(TOKEN_KEY, data.token);
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(data.user));

    return data.user;
  }

  async function register(username, email, password) {
    await apiRequest("/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password }),
    });
  }

  async function updateProfilePicture(profilePicture) {
    if (!token) {
      throw new Error("You must be logged in to update your profile picture.");
    }

    const data = await apiRequest("/auth/profile-picture", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: token,
      },
      body: JSON.stringify({ profilePicture }),
    });

    setUser(data.user);
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(data.user));
  }

  async function logout() {
    setToken(null);
    setUser(null);

    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
  }

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      login,
      register,
      updateProfilePicture,
      logout,
    }),
    [token, user, loading, login, register, updateProfilePicture, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}