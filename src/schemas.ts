import { j, type SchemaBuilder } from "@notionhq/workers/schema-builder";
import type {
	InspectVideoEvidenceInput,
	InspectVideoEvidenceOutput,
} from "./types.js";

type JsonSchema = Record<string, unknown>;

const schemaSymbol = Object.getOwnPropertySymbols(j.string())[0];

function rawSchema<T>(schema: JsonSchema): SchemaBuilder<T> {
	return {
		[schemaSymbol]: schema,
		describe(text: string) {
			return rawSchema({ ...schema, description: text });
		},
		nullable() {
			const { description, ...inner } = schema;
			const wrapped: JsonSchema = {
				anyOf: [description === undefined ? schema : inner, { type: "null" }],
			};
			if (description !== undefined) {
				wrapped.description = description;
			}
			return rawSchema(wrapped) as SchemaBuilder<T | null>;
		},
	} as unknown as SchemaBuilder<T>;
}

const timeRangeSchema = {
	type: "object",
	properties: {
		start: { anyOf: [{ type: "string" }, { type: "null" }] },
		end: { anyOf: [{ type: "string" }, { type: "null" }] },
	},
	required: ["start", "end"],
	additionalProperties: false,
};

export const inspectVideoEvidenceInputSchema =
	rawSchema<InspectVideoEvidenceInput>({
		type: "object",
		properties: {
			url: {
				type: "string",
				description: "The YouTube or Bilibili video URL to inspect.",
			},
			platform: nullable({
				type: "string",
				enum: ["youtube", "bilibili", "auto"],
				description: "Optional platform hint. Use auto when unsure.",
			}),
			purpose: nullable({
				type: "string",
				enum: [
					"quick_check",
					"topic_match",
					"accuracy_check",
					"comment_validation",
					"segment_check",
					"deep_review",
				],
			}),
			learningGoal: nullable({ type: "string" }),
			learnerContext: nullable({ type: "string" }),
			includeMetadata: nullable({ type: "boolean" }),
			includeTranscript: nullable({ type: "boolean" }),
			includeComments: nullable({ type: "boolean" }),
			includeDanmaku: nullable({ type: "boolean" }),
			transcriptOptions: nullable({
				type: "object",
				properties: {
					mode: nullable({
						type: "string",
						enum: ["none", "summary", "segments", "full"],
					}),
					language: nullable({ type: "string", enum: ["zh", "en", "auto"] }),
					timeRange: nullable(timeRangeSchema),
					maxCharacters: nullable({ type: "integer", minimum: 1 }),
				},
				required: ["mode", "language", "timeRange", "maxCharacters"],
				additionalProperties: false,
			}),
			commentOptions: nullable({
				type: "object",
				properties: {
					mode: nullable({
						type: "string",
						enum: ["none", "top", "recent", "mixed", "risk_focused"],
					}),
					limit: nullable({ type: "integer", minimum: 1, maximum: 100 }),
					includeReplies: nullable({ type: "boolean" }),
					keywords: nullable({ type: "array", items: { type: "string" } }),
					riskKeywords: nullable({ type: "array", items: { type: "string" } }),
				},
				required: ["mode", "limit", "includeReplies", "keywords", "riskKeywords"],
				additionalProperties: false,
			}),
			danmakuOptions: nullable({
				type: "object",
				properties: {
					mode: nullable({ type: "string", enum: ["none", "sample", "hotspots"] }),
					limit: nullable({ type: "integer", minimum: 1, maximum: 500 }),
					timeRange: nullable(timeRangeSchema),
				},
				required: ["mode", "limit", "timeRange"],
				additionalProperties: false,
			}),
			outputMode: nullable({
				type: "string",
				enum: ["raw", "summary", "evidence_pack"],
			}),
			maxOutputCharacters: nullable({ type: "integer", minimum: 500, maximum: 50000 }),
		},
		required: [
			"url",
			"platform",
			"purpose",
			"learningGoal",
			"learnerContext",
			"includeMetadata",
			"includeTranscript",
			"includeComments",
			"includeDanmaku",
			"transcriptOptions",
			"commentOptions",
			"danmakuOptions",
			"outputMode",
			"maxOutputCharacters",
		],
		additionalProperties: false,
	});

export const inspectVideoEvidenceOutputSchema =
	rawSchema<InspectVideoEvidenceOutput>({
		type: "object",
		properties: {
			ok: { type: "boolean" },
			platform: { type: "string", enum: ["youtube", "bilibili", "unknown"] },
			url: { type: "string" },
			purpose: { type: "string" },
			metadata: nullable({ type: "object", additionalProperties: true }),
			availability: {
				type: "object",
				properties: {
					metadata: { type: "boolean" },
					transcript: { type: "boolean" },
					comments: { type: "boolean" },
					danmaku: { type: "boolean" },
				},
				required: ["metadata", "transcript", "comments", "danmaku"],
				additionalProperties: false,
			},
			evidence: {
				type: "object",
				properties: {
					transcript: nullable({ type: "object", additionalProperties: true }),
					comments: nullable({ type: "object", additionalProperties: true }),
					danmaku: nullable({ type: "object", additionalProperties: true }),
				},
				required: ["transcript", "comments", "danmaku"],
				additionalProperties: false,
			},
			warnings: { type: "array", items: { type: "string" } },
			errors: nullable({ type: "array", items: { type: "string" } }),
		},
		required: [
			"ok",
			"platform",
			"url",
			"purpose",
			"metadata",
			"availability",
			"evidence",
			"warnings",
			"errors",
		],
		additionalProperties: false,
	});

function nullable(schema: JsonSchema): JsonSchema {
	const { description, ...inner } = schema;
	const wrapped: JsonSchema = {
		anyOf: [description === undefined ? schema : inner, { type: "null" }],
	};
	if (description !== undefined) {
		wrapped.description = description;
	}
	return wrapped;
}
