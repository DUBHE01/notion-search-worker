import type { CommentRecord, RiskCommentRecord } from "../types.js";

const QUESTION_MARKERS = ["?", "？", "怎么", "为什么", "请问", "how", "why", "what"];
const CORRECTION_MARKERS = ["错", "错误", "不对", "讲错", "更正", "correction", "wrong", "incorrect"];

export function findRiskComments(
	comments: CommentRecord[],
	keywords: string[],
	limit: number,
): RiskCommentRecord[] {
	return comments
		.map((comment) => ({
			...comment,
			matchedKeywords: matchKeywords(comment.text, keywords),
		}))
		.filter((comment) => comment.matchedKeywords.length > 0)
		.sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0))
		.slice(0, limit);
}

export function findQuestionComments(comments: CommentRecord[], limit: number): CommentRecord[] {
	return comments
		.filter((comment) => containsAny(comment.text, QUESTION_MARKERS))
		.sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0))
		.slice(0, limit);
}

export function findCorrectionComments(comments: CommentRecord[], limit: number): CommentRecord[] {
	return comments
		.filter((comment) => containsAny(comment.text, CORRECTION_MARKERS))
		.sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0))
		.slice(0, limit);
}

export function pickTopComments(comments: CommentRecord[], limit: number): CommentRecord[] {
	return [...comments].sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0)).slice(0, limit);
}

export function pickRecentComments(comments: CommentRecord[], limit: number): CommentRecord[] {
	return [...comments]
		.sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
		.slice(0, limit);
}

function matchKeywords(text: string, keywords: string[]): string[] {
	const lower = text.toLowerCase();
	return keywords.filter((keyword) => lower.includes(keyword.toLowerCase()));
}

function containsAny(text: string, markers: string[]): boolean {
	const lower = text.toLowerCase();
	return markers.some((marker) => lower.includes(marker.toLowerCase()));
}
