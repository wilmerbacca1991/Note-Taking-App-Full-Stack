import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "../api/api";

const DRAFT_KEY = "note_draft";

export function useNotes(token) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchNotes = useCallback(async () => {
    if (!token) return;

    setLoading(true);
    try {
      const data = await apiRequest("/notes", {
        headers: { Authorization: token },
      });

      setNotes(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log("Error fetching notes:", error);
    } finally {
      setLoading(false);
    }
  }, [token]);

  const getNote = useCallback(
    async (id) => {
      if (!token) {
        throw new Error("You must be logged in.");
      }

      return apiRequest(`/notes/${id}`, {
        headers: { Authorization: token },
      });
    },
    [token]
  );

  const createNote = useCallback(
    async (note) => {
      await apiRequest("/notes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token,
        },
        body: JSON.stringify(note),
      });

      await fetchNotes();
    },
    [fetchNotes, token]
  );

  const updateNote = useCallback(
    async (id, note) => {
      await apiRequest(`/notes/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: token,
        },
        body: JSON.stringify(note),
      });

      await fetchNotes();
    },
    [fetchNotes, token]
  );

  const deleteNote = useCallback(
    async (id) => {
      await apiRequest(`/notes/${id}`, {
        method: "DELETE",
        headers: { Authorization: token },
      });

      await fetchNotes();
    },
    [fetchNotes, token]
  );

  const saveDraft = useCallback(async (draft) => {
    await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, []);

  const loadDraft = useCallback(async () => {
    const raw = await AsyncStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : { title: "", content: "", selectedTags: [], locationData: null };
  }, []);

  const clearDraft = useCallback(async () => {
    await AsyncStorage.removeItem(DRAFT_KEY);
  }, []);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  return {
    notes,
    loading,
    fetchNotes,
    getNote,
    createNote,
    updateNote,
    deleteNote,
    saveDraft,
    loadDraft,
    clearDraft,
  };
}