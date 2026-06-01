import { API_URL } from "../config";

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, options);

  const text = await response.text();
  let data = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.message || data?.error || "Request failed";
    throw new Error(message);
  }

  return data;
}