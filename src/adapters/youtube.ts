import type {
	AdapterResult,
	CommentRecord,
	NormalizedInspectInput,
	TranscriptEvidence,
	VideoMetadata,
} from "../types.js";
import { extractYouTubeVideoId } from "../utils/url.js";

type YouTubeVideoItem = {
	snippet?: {
		title?: string;
		channelTitle?: string;
		publishedAt?: string;
		description?: string;
	};
	contentDetails?: {
		duration?: string;
	};
	statistics?: {
		viewCount?: string;
		likeCount?: string;
		commentCount?: string;
	};
};

type YouTubeCommentThread = {
	snippet?: {
		topLevelComment?: {
			snippet?: {
				textDisplay?: string;
				textOriginal?: string;
				likeCount?: number;
				publishedAt?: string;
			};
		};
	};
};

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";

export async function getYouTubeMetadata(url: string): Promise<AdapterResult<VideoMetadata>> {
	const videoId = extractYouTubeVideoId(url);
	if (!videoId) {
		return {
			warnings: ["Could not extract a YouTube video id from the URL."],
		};
	}

	const apiKey = process.env.YOUTUBE_API_KEY;
	if (!apiKey) {
		return {
			data: { description: `YouTube video id: ${videoId}` },
			warnings: [
				"YOUTUBE_API_KEY is not configured; returning only metadata that can be derived from the URL.",
			],
		};
	}

	try {
		const params = new URLSearchParams({
			part: "snippet,contentDetails,statistics",
			id: videoId,
			key: apiKey,
		});
		const response = await fetch(`${YOUTUBE_API_BASE}/videos?${params.toString()}`);
		if (!response.ok) {
			return {
				warnings: [`YouTube metadata request failed with HTTP ${response.status}.`],
			};
		}

		const body = (await response.json()) as { items?: YouTubeVideoItem[] };
		const item = body.items?.[0];
		if (!item) {
			return { warnings: ["YouTube Data API returned no video metadata."] };
		}

		return {
			data: {
				title: item.snippet?.title,
				author: item.snippet?.channelTitle,
				duration: item.contentDetails?.duration,
				publishedAt: item.snippet?.publishedAt,
				description: item.snippet?.description,
				stats: {
					views: parseOptionalInteger(item.statistics?.viewCount),
					likes: parseOptionalInteger(item.statistics?.likeCount),
					comments: parseOptionalInteger(item.statistics?.commentCount),
				},
			},
			warnings: [],
		};
	} catch (error) {
		return {
			warnings: ["YouTube metadata request failed due to a network or parsing error."],
			errors: [error instanceof Error ? error.message : String(error)],
		};
	}
}

export async function getYouTubeComments(
	url: string,
	input: NormalizedInspectInput,
): Promise<AdapterResult<CommentRecord[]>> {
	const videoId = extractYouTubeVideoId(url);
	if (!videoId) {
		return {
			warnings: ["Could not extract a YouTube video id for comment lookup."],
		};
	}

	const apiKey = process.env.YOUTUBE_API_KEY;
	if (!apiKey) {
		return {
			warnings: ["YOUTUBE_API_KEY is not configured; YouTube comments were not fetched."],
		};
	}

	try {
		const params = new URLSearchParams({
			part: "snippet",
			videoId,
			key: apiKey,
			maxResults: String(Math.min(input.commentOptions.limit, 100)),
			textFormat: "plainText",
			order: input.commentOptions.mode === "recent" ? "time" : "relevance",
		});
		const response = await fetch(`${YOUTUBE_API_BASE}/commentThreads?${params.toString()}`);
		if (!response.ok) {
			return {
				warnings: [`YouTube comments request failed with HTTP ${response.status}.`],
			};
		}

		const body = (await response.json()) as { items?: YouTubeCommentThread[] };
		const comments =
			body.items?.map((item) => {
				const snippet = item.snippet?.topLevelComment?.snippet;
				return {
					text: snippet?.textOriginal ?? snippet?.textDisplay ?? "",
					likes: snippet?.likeCount,
					publishedAt: snippet?.publishedAt,
				};
			}) ?? [];

		return {
			data: comments.filter((comment) => comment.text.length > 0),
			warnings: [],
		};
	} catch (error) {
		return {
			warnings: ["YouTube comments request failed due to a network or parsing error."],
			errors: [error instanceof Error ? error.message : String(error)],
		};
	}
}

export async function getYouTubeTranscript(
	_input: NormalizedInspectInput,
): Promise<AdapterResult<TranscriptEvidence>> {
	return {
		warnings: [
			"YouTube transcript fetching is not implemented in v1; no transcript was fabricated.",
		],
	};
}

function parseOptionalInteger(value: string | undefined): number | undefined {
	if (value === undefined) {
		return undefined;
	}
	const parsed = Number(value);
	return Number.isFinite(parsed) ? parsed : undefined;
}
