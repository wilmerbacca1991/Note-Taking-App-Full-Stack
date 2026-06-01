import { API_URL } from "../config";

function wait(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

async function safeReadJson(response) {
	const contentType = response.headers.get("content-type") || "";
	if (!contentType.includes("application/json")) {
		return null;
	}

	try {
		return await response.json();
	} catch {
		return null;
	}
}

function isWarmupResponse(response, body) {
	return response.status === 503 || body?.code === "MODEL_WARMING_UP";
}

async function callAiEndpointWithRetry(path, payload, options = {}) {
	const maxAttempts = options.maxAttempts || 3;
	const retryDelayMs = options.retryDelayMs || 5000;

	let lastBody = null;
	let lastStatus = 500;

	for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
		const response = await fetch(`${API_URL}${path}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(payload),
		});

		const body = await safeReadJson(response);
		lastBody = body;
		lastStatus = response.status;

		if (response.ok) {
			return body;
		}

		if (!isWarmupResponse(response, body) || attempt === maxAttempts) {
			break;
		}

		await wait(retryDelayMs);
	}

	throw new Error(lastBody?.error || lastBody?.message || `Request failed with status ${lastStatus}`);
}

export async function summarizeNote(content) {
	return callAiEndpointWithRetry("/notes/summarize", { content });
}

export async function generateTags(title, content) {
	return callAiEndpointWithRetry("/notes/generate-tags", { title, content });
}

export async function extractActions(title, content) {
	return callAiEndpointWithRetry("/notes/extract-actions", { title, content });
}