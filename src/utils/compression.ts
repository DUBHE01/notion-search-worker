import type { InspectVideoEvidenceOutput, TranscriptEvidence } from "../types.js";

export function deterministicSummary(text: string, maxCharacters: number): string {
	if (text.length <= maxCharacters) {
		return text;
	}

	const sliceSize = Math.max(1, Math.floor((maxCharacters - 40) / 3));
	const start = text.slice(0, sliceSize);
	const middleStart = Math.max(0, Math.floor(text.length / 2) - Math.floor(sliceSize / 2));
	const middle = text.slice(middleStart, middleStart + sliceSize);
	const end = text.slice(-sliceSize);
	return `${start}\n\n[...middle...]\n${middle}\n\n[...end...]\n${end}`;
}

export function limitTranscriptEvidence(
	evidence: TranscriptEvidence,
	maxCharacters: number,
): TranscriptEvidence {
	if (evidence.summary && evidence.summary.length > maxCharacters) {
		return {
			...evidence,
			summary: deterministicSummary(evidence.summary, maxCharacters),
			truncated: true,
		};
	}

	if (evidence.segments) {
		let used = 0;
		const segments = [];
		for (const segment of evidence.segments) {
			const length = segment.text.length + (segment.start?.length ?? 0) + (segment.end?.length ?? 0);
			if (used + length > maxCharacters) {
				return { ...evidence, segments, truncated: true };
			}
			segments.push(segment);
			used += length;
		}
	}

	return evidence;
}

export function enforceMaxOutputCharacters(
	output: InspectVideoEvidenceOutput,
	maxCharacters: number,
): InspectVideoEvidenceOutput {
	const serialized = JSON.stringify(output);
	if (serialized.length <= maxCharacters) {
		return output;
	}

	const next: InspectVideoEvidenceOutput = {
		...output,
		warnings: [
			...output.warnings,
			`Output exceeded maxOutputCharacters=${maxCharacters}; evidence was truncated.`,
		],
		evidence: {
			...output.evidence,
			transcript: output.evidence.transcript
				? { ...output.evidence.transcript, truncated: true }
				: null,
			comments: output.evidence.comments
				? {
						...output.evidence.comments,
						topComments: output.evidence.comments.topComments?.slice(0, 3),
						recentComments: output.evidence.comments.recentComments?.slice(0, 3),
						riskComments: output.evidence.comments.riskComments?.slice(0, 3),
						questionComments: output.evidence.comments.questionComments?.slice(0, 3),
						correctionComments: output.evidence.comments.correctionComments?.slice(0, 3),
					}
				: null,
			danmaku: output.evidence.danmaku
				? {
						...output.evidence.danmaku,
						hotspots: output.evidence.danmaku.hotspots?.slice(0, 3),
					}
				: null,
		},
	};

	if (next.metadata?.description) {
		next.metadata = {
			...next.metadata,
			description: deterministicSummary(next.metadata.description, 500),
		};
	}

	if (next.evidence.transcript?.summary) {
		next.evidence.transcript.summary = deterministicSummary(
			next.evidence.transcript.summary,
			Math.max(200, Math.floor(maxCharacters / 3)),
		);
	}

	if (JSON.stringify(next).length <= maxCharacters) {
		return next;
	}

	const compact: InspectVideoEvidenceOutput = {
		...next,
		metadata: null,
		evidence: {
			transcript: null,
			comments: null,
			danmaku: null,
		},
		warnings: [
			`Output truncated to maxOutputCharacters=${maxCharacters}; detailed evidence and long warnings were removed.`,
		],
		errors: null,
	};

	return JSON.stringify(compact).length <= maxCharacters
		? compact
		: {
				ok: output.ok,
				platform: output.platform,
				url: output.url,
				purpose: output.purpose,
				metadata: null,
				availability: output.availability,
				evidence: {
					transcript: null,
					comments: null,
					danmaku: null,
				},
				warnings: ["Output truncated."],
				errors: null,
			};
}
