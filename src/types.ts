export type Platform = "youtube" | "bilibili" | "unknown";
export type RequestedPlatform = "youtube" | "bilibili" | "auto";

export type InspectPurpose =
	| "quick_check"
	| "topic_match"
	| "accuracy_check"
	| "comment_validation"
	| "segment_check"
	| "deep_review";

export type TranscriptMode = "none" | "summary" | "segments" | "full";
export type CommentMode = "none" | "top" | "recent" | "mixed" | "risk_focused";
export type DanmakuMode = "none" | "sample" | "hotspots";
export type OutputMode = "raw" | "summary" | "evidence_pack";

export type TimeRange = {
	start?: string;
	end?: string;
};

export type InspectVideoEvidenceInput = {
	url: string;
	platform?: RequestedPlatform;
	purpose?: InspectPurpose;
	learningGoal?: string;
	learnerContext?: string;
	includeMetadata?: boolean;
	includeTranscript?: boolean;
	includeComments?: boolean;
	includeDanmaku?: boolean;
	transcriptOptions?: {
		mode?: TranscriptMode;
		language?: "zh" | "en" | "auto";
		timeRange?: TimeRange;
		maxCharacters?: number;
	};
	commentOptions?: {
		mode?: CommentMode;
		limit?: number;
		includeReplies?: boolean;
		keywords?: string[];
		riskKeywords?: string[];
	};
	danmakuOptions?: {
		mode?: DanmakuMode;
		limit?: number;
		timeRange?: TimeRange;
	};
	outputMode?: OutputMode;
	maxOutputCharacters?: number;
};

export type NormalizedInspectInput = Required<
	Pick<
		InspectVideoEvidenceInput,
		| "url"
		| "platform"
		| "purpose"
		| "includeMetadata"
		| "includeTranscript"
		| "includeComments"
		| "includeDanmaku"
		| "outputMode"
		| "maxOutputCharacters"
	>
> & {
	learningGoal?: string;
	learnerContext?: string;
	transcriptOptions: Required<
		Pick<
			NonNullable<InspectVideoEvidenceInput["transcriptOptions"]>,
			"mode" | "language" | "maxCharacters"
		>
	> & {
		timeRange?: TimeRange;
	};
	commentOptions: Required<
		Pick<
			NonNullable<InspectVideoEvidenceInput["commentOptions"]>,
			"mode" | "limit" | "includeReplies" | "keywords" | "riskKeywords"
		>
	>;
	danmakuOptions: Required<
		Pick<NonNullable<InspectVideoEvidenceInput["danmakuOptions"]>, "mode" | "limit">
	> & {
		timeRange?: TimeRange;
	};
};

export type VideoMetadata = {
	title?: string;
	author?: string;
	duration?: string;
	publishedAt?: string;
	description?: string;
	chapters?: Array<{
		title: string;
		start?: string;
		end?: string;
	}>;
	stats?: {
		views?: number;
		likes?: number;
		comments?: number;
		danmaku?: number;
	};
};

export type TranscriptEvidence = {
	mode: string;
	language?: string;
	summary?: string;
	segments?: Array<{
		start?: string;
		end?: string;
		text: string;
	}>;
	truncated?: boolean;
};

export type CommentRecord = {
	text: string;
	likes?: number;
	publishedAt?: string;
};

export type RiskCommentRecord = CommentRecord & {
	matchedKeywords?: string[];
};

export type CommentsEvidence = {
	mode: string;
	sampleSize: number;
	topComments?: CommentRecord[];
	recentComments?: Array<{
		text: string;
		publishedAt?: string;
	}>;
	riskComments?: RiskCommentRecord[];
	questionComments?: CommentRecord[];
	correctionComments?: CommentRecord[];
};

export type DanmakuEvidence = {
	mode: string;
	sampleSize?: number;
	hotspots?: Array<{
		start?: string;
		end?: string;
		count?: number;
		examples?: string[];
	}>;
};

export type InspectVideoEvidenceOutput = {
	ok: boolean;
	platform: Platform;
	url: string;
	purpose: string;
	metadata: VideoMetadata | null;
	availability: {
		metadata: boolean;
		transcript: boolean;
		comments: boolean;
		danmaku: boolean;
	};
	evidence: {
		transcript: TranscriptEvidence | null;
		comments: CommentsEvidence | null;
		danmaku: DanmakuEvidence | null;
	};
	warnings: string[];
	errors: string[] | null;
};

export type AdapterResult<T> = {
	data?: T;
	warnings: string[];
	errors?: string[];
};
