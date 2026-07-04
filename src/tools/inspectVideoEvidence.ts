import type { Worker } from "@notionhq/workers";
import {
	inspectVideoEvidenceInputSchema,
	inspectVideoEvidenceOutputSchema,
} from "../schemas.js";
import {
	getBilibiliComments,
	getBilibiliDanmaku,
	getBilibiliMetadata,
	getBilibiliTranscript,
} from "../adapters/bilibili.js";
import {
	getYouTubeComments,
	getYouTubeMetadata,
	getYouTubeTranscript,
} from "../adapters/youtube.js";
import type {
	CommentRecord,
	CommentsEvidence,
	InspectPurpose,
	InspectVideoEvidenceInput,
	InspectVideoEvidenceOutput,
	NormalizedInspectInput,
	Platform,
} from "../types.js";
import { enforceMaxOutputCharacters, limitTranscriptEvidence } from "../utils/compression.js";
import {
	findCorrectionComments,
	findQuestionComments,
	findRiskComments,
	pickRecentComments,
	pickTopComments,
} from "../utils/comments.js";
import { detectPlatform } from "../utils/url.js";

const DEFAULT_RISK_KEYWORDS = [
	"错",
	"错误",
	"不对",
	"过时",
	"误导",
	"讲错",
	"公式",
	"推导",
	"bug",
	"wrong",
	"incorrect",
	"outdated",
	"misleading",
];

export function registerInspectVideoEvidenceTool(worker: Worker): void {
	worker.tool("inspect_video_evidence", {
		title: "Inspect Video Evidence",
		description:
			"Inspect a specific YouTube or Bilibili video URL and return limited structured evidence for Notion AI. Does not search, recommend, download videos, or write to Notion.",
		schema: inspectVideoEvidenceInputSchema,
		outputSchema: inspectVideoEvidenceOutputSchema,
		hints: { readOnlyHint: true },
		execute: inspectVideoEvidence,
	});
}

export async function inspectVideoEvidence(
	rawInput: InspectVideoEvidenceInput,
): Promise<InspectVideoEvidenceOutput> {
	const input = normalizeInput(rawInput);
	const warnings: string[] = [];
	const errors: string[] = [];
	const platform = detectPlatform(input.url, input.platform);

	const output: InspectVideoEvidenceOutput = {
		ok: false,
		platform,
		url: input.url,
		purpose: input.purpose,
		metadata: null,
		availability: {
			metadata: false,
			transcript: false,
			comments: false,
			danmaku: false,
		},
		evidence: {
			transcript: null,
			comments: null,
			danmaku: null,
		},
		warnings,
		errors: null,
	};

	if (platform === "unknown") {
		warnings.push("Unsupported or invalid video URL. Only YouTube and Bilibili URLs are supported.");
		return finalizeOutput(output, input, errors);
	}

	if (platform === "youtube") {
		await inspectYouTube(input, output, warnings, errors);
	} else if (platform === "bilibili") {
		await inspectBilibili(input, output, warnings, errors);
	}

	output.ok =
		output.availability.metadata ||
		output.availability.transcript ||
		output.availability.comments ||
		output.availability.danmaku;

	return finalizeOutput(output, input, errors);
}

function normalizeInput(input: InspectVideoEvidenceInput): NormalizedInspectInput {
	const purpose = input.purpose ?? "quick_check";
	const defaults = defaultsForPurpose(purpose);

	return {
		url: input.url,
		platform: input.platform ?? "auto",
		purpose,
		learningGoal: input.learningGoal,
		learnerContext: input.learnerContext,
		includeMetadata: input.includeMetadata ?? defaults.includeMetadata,
		includeTranscript: input.includeTranscript ?? defaults.includeTranscript,
		includeComments: input.includeComments ?? defaults.includeComments,
		includeDanmaku: input.includeDanmaku ?? defaults.includeDanmaku,
		transcriptOptions: {
			mode: input.transcriptOptions?.mode ?? defaults.transcriptOptions.mode,
			language: input.transcriptOptions?.language ?? defaults.transcriptOptions.language,
			timeRange: input.transcriptOptions?.timeRange ?? defaults.transcriptOptions.timeRange,
			maxCharacters:
				input.transcriptOptions?.maxCharacters ?? defaults.transcriptOptions.maxCharacters,
		},
		commentOptions: {
			mode: input.commentOptions?.mode ?? defaults.commentOptions.mode,
			limit: input.commentOptions?.limit ?? defaults.commentOptions.limit,
			includeReplies:
				input.commentOptions?.includeReplies ?? defaults.commentOptions.includeReplies,
			keywords: input.commentOptions?.keywords ?? defaults.commentOptions.keywords,
			riskKeywords:
				input.commentOptions?.riskKeywords ?? defaults.commentOptions.riskKeywords,
		},
		danmakuOptions: {
			mode: input.danmakuOptions?.mode ?? defaults.danmakuOptions.mode,
			limit: input.danmakuOptions?.limit ?? defaults.danmakuOptions.limit,
			timeRange: input.danmakuOptions?.timeRange ?? defaults.danmakuOptions.timeRange,
		},
		outputMode: input.outputMode ?? defaults.outputMode,
		maxOutputCharacters: input.maxOutputCharacters ?? defaults.maxOutputCharacters,
	};
}

function defaultsForPurpose(purpose: InspectPurpose): NormalizedInspectInput {
	const base: NormalizedInspectInput = {
		url: "",
		platform: "auto",
		purpose,
		includeMetadata: true,
		includeTranscript: true,
		includeComments: false,
		includeDanmaku: false,
		transcriptOptions: {
			mode: "summary",
			language: "auto",
			maxCharacters: 6000,
		},
		commentOptions: {
			mode: "none",
			limit: 20,
			includeReplies: false,
			keywords: [],
			riskKeywords: DEFAULT_RISK_KEYWORDS,
		},
		danmakuOptions: {
			mode: "none",
			limit: 100,
		},
		outputMode: "evidence_pack",
		maxOutputCharacters: 20000,
	};

	switch (purpose) {
		case "quick_check":
			return {
				...base,
				includeComments: true,
				transcriptOptions: { ...base.transcriptOptions, mode: "summary", maxCharacters: 4000 },
				commentOptions: { ...base.commentOptions, mode: "top", limit: 20 },
			};
		case "topic_match":
			return {
				...base,
				includeComments: false,
				transcriptOptions: { ...base.transcriptOptions, mode: "summary", maxCharacters: 6000 },
			};
		case "accuracy_check":
			return {
				...base,
				includeComments: true,
				transcriptOptions: { ...base.transcriptOptions, mode: "segments", maxCharacters: 8000 },
				commentOptions: { ...base.commentOptions, mode: "risk_focused", limit: 50 },
			};
		case "comment_validation":
			return {
				...base,
				includeTranscript: false,
				includeComments: true,
				commentOptions: { ...base.commentOptions, mode: "mixed", limit: 80 },
			};
		case "segment_check":
			return {
				...base,
				includeComments: false,
				includeDanmaku: true,
				transcriptOptions: { ...base.transcriptOptions, mode: "segments" },
				danmakuOptions: { ...base.danmakuOptions, mode: "hotspots" },
			};
		case "deep_review":
			return {
				...base,
				includeComments: true,
				transcriptOptions: { ...base.transcriptOptions, mode: "segments", maxCharacters: 16000 },
				commentOptions: { ...base.commentOptions, mode: "mixed", limit: 100 },
			};
	}
}

async function inspectYouTube(
	input: NormalizedInspectInput,
	output: InspectVideoEvidenceOutput,
	warnings: string[],
	errors: string[],
): Promise<void> {
	if (input.includeMetadata) {
		const metadata = await getYouTubeMetadata(input.url);
		pushAdapterMessages(metadata.warnings, metadata.errors, warnings, errors);
		if (metadata.data) {
			output.metadata = metadata.data;
			output.availability.metadata = true;
		}
	}

	if (input.includeTranscript && input.transcriptOptions.mode !== "none") {
		const transcript = await getYouTubeTranscript(input);
		pushAdapterMessages(transcript.warnings, transcript.errors, warnings, errors);
		if (transcript.data) {
			output.evidence.transcript = limitTranscriptEvidence(
				transcript.data,
				input.transcriptOptions.maxCharacters,
			);
			output.availability.transcript = true;
		}
	}

	if (input.includeComments && input.commentOptions.mode !== "none") {
		const comments = await getYouTubeComments(input.url, input);
		pushAdapterMessages(comments.warnings, comments.errors, warnings, errors);
		if (comments.data) {
			output.evidence.comments = buildCommentsEvidence(comments.data, input);
			output.availability.comments = comments.data.length > 0;
		}
	}

	if (input.includeDanmaku) {
		warnings.push("Danmaku is not available for YouTube.");
	}
}

async function inspectBilibili(
	input: NormalizedInspectInput,
	output: InspectVideoEvidenceOutput,
	warnings: string[],
	errors: string[],
): Promise<void> {
	if (input.purpose === "deep_review" && input.includeDanmaku === false) {
		input.includeDanmaku = true;
	}

	if (input.includeMetadata) {
		const metadata = await getBilibiliMetadata(input);
		pushAdapterMessages(metadata.warnings, metadata.errors, warnings, errors);
		if (metadata.data) {
			output.metadata = metadata.data;
			output.availability.metadata = true;
		}
	}

	if (input.includeTranscript && input.transcriptOptions.mode !== "none") {
		const transcript = await getBilibiliTranscript(input);
		pushAdapterMessages(transcript.warnings, transcript.errors, warnings, errors);
		if (transcript.data) {
			output.evidence.transcript = transcript.data;
			output.availability.transcript = true;
		}
	}

	if (input.includeComments && input.commentOptions.mode !== "none") {
		const comments = await getBilibiliComments(input);
		pushAdapterMessages(comments.warnings, comments.errors, warnings, errors);
		if (comments.data) {
			output.evidence.comments = buildCommentsEvidence(comments.data, input);
			output.availability.comments = comments.data.length > 0;
		}
	}

	if (input.includeDanmaku && input.danmakuOptions.mode !== "none") {
		const danmaku = await getBilibiliDanmaku(input);
		pushAdapterMessages(danmaku.warnings, danmaku.errors, warnings, errors);
		if (danmaku.data) {
			output.evidence.danmaku = danmaku.data;
			output.availability.danmaku = (danmaku.data.sampleSize ?? 0) > 0;
		}
	}
}

function buildCommentsEvidence(
	comments: CommentRecord[],
	input: NormalizedInspectInput,
): CommentsEvidence {
	const limit = input.commentOptions.limit;
	const evidence: CommentsEvidence = {
		mode: input.commentOptions.mode,
		sampleSize: comments.length,
	};

	if (input.commentOptions.mode === "top" || input.commentOptions.mode === "mixed") {
		evidence.topComments = pickTopComments(comments, Math.min(limit, 20));
	}
	if (input.commentOptions.mode === "recent" || input.commentOptions.mode === "mixed") {
		evidence.recentComments = pickRecentComments(comments, Math.min(limit, 20)).map(
			({ text, publishedAt }) => ({ text, publishedAt }),
		);
	}
	if (input.commentOptions.mode === "risk_focused" || input.commentOptions.mode === "mixed") {
		evidence.riskComments = findRiskComments(
			comments,
			input.commentOptions.riskKeywords,
			Math.min(limit, 30),
		);
	}

	evidence.questionComments = findQuestionComments(comments, Math.min(limit, 10));
	evidence.correctionComments = findCorrectionComments(comments, Math.min(limit, 10));
	return evidence;
}

function pushAdapterMessages(
	nextWarnings: string[],
	nextErrors: string[] | undefined,
	warnings: string[],
	errors: string[],
): void {
	warnings.push(...nextWarnings);
	if (nextErrors) {
		errors.push(...nextErrors);
	}
}

function finalizeOutput(
	output: InspectVideoEvidenceOutput,
	input: NormalizedInspectInput,
	errors: string[],
): InspectVideoEvidenceOutput {
	const withErrors = { ...output, errors: errors.length > 0 ? errors : null };
	const truncated = enforceMaxOutputCharacters(withErrors, input.maxOutputCharacters);
	return truncated;
}
