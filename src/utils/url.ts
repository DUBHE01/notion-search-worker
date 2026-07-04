import type { Platform, RequestedPlatform } from "../types.js";

export function detectPlatform(url: string, requested: RequestedPlatform = "auto"): Platform {
	if (requested === "youtube" || requested === "bilibili") {
		return requested;
	}

	let parsed: URL;
	try {
		parsed = new URL(url);
	} catch {
		return "unknown";
	}

	const host = parsed.hostname.toLowerCase();
	if (
		host === "youtu.be" ||
		host.endsWith(".youtube.com") ||
		host === "youtube.com" ||
		host === "www.youtube-nocookie.com"
	) {
		return "youtube";
	}

	if (host === "b23.tv" || host.endsWith(".bilibili.com") || host === "bilibili.com") {
		return "bilibili";
	}

	return "unknown";
}

export function extractYouTubeVideoId(url: string): string | undefined {
	let parsed: URL;
	try {
		parsed = new URL(url);
	} catch {
		return undefined;
	}

	const host = parsed.hostname.toLowerCase();
	if (host === "youtu.be") {
		return cleanVideoId(parsed.pathname.slice(1));
	}
	if (parsed.pathname.startsWith("/shorts/") || parsed.pathname.startsWith("/embed/")) {
		return cleanVideoId(parsed.pathname.split("/")[2]);
	}
	return cleanVideoId(parsed.searchParams.get("v") ?? undefined);
}

function cleanVideoId(value: string | null | undefined): string | undefined {
	if (!value) {
		return undefined;
	}
	const candidate = value.trim();
	return /^[a-zA-Z0-9_-]{6,20}$/.test(candidate) ? candidate : undefined;
}
