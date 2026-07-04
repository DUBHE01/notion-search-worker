import type {
	AdapterResult,
	CommentRecord,
	DanmakuEvidence,
	NormalizedInspectInput,
	TranscriptEvidence,
	VideoMetadata,
} from "../types.js";

export async function getBilibiliMetadata(
	_input: NormalizedInspectInput,
): Promise<AdapterResult<VideoMetadata>> {
	return {
		warnings: [
			"Bilibili metadata adapter is a v1 placeholder; no metadata was fetched or fabricated.",
		],
	};
}

export async function getBilibiliTranscript(
	_input: NormalizedInspectInput,
): Promise<AdapterResult<TranscriptEvidence>> {
	return {
		warnings: [
			"Bilibili transcript adapter is a v1 placeholder; no transcript was fetched or fabricated.",
		],
	};
}

export async function getBilibiliComments(
	_input: NormalizedInspectInput,
): Promise<AdapterResult<CommentRecord[]>> {
	return {
		warnings: [
			"Bilibili comments adapter is a v1 placeholder; no comments were fetched or fabricated.",
		],
	};
}

export async function getBilibiliDanmaku(
	input: NormalizedInspectInput,
): Promise<AdapterResult<DanmakuEvidence>> {
	return {
		data: {
			mode: input.danmakuOptions.mode,
			sampleSize: 0,
			hotspots: [],
		},
		warnings: [
			"Bilibili danmaku adapter is a v1 placeholder; no danmaku was fetched or fabricated.",
		],
	};
}
