# Notion AI Usage Guide: inspect_video_evidence

Tool name: `inspect_video_evidence`

Use this tool only to inspect one specified video URL and return limited structured evidence. The tool does not search for resources, make final recommendations, generate learning plans, write Notion pages, or download videos.

## When To Call

- A video appears suitable for a learning path and needs verification.
- The title, description, or external recommendation is not enough to judge relevance.
- You need evidence that the video actually covers the learning goal.
- You need to check whether comments mention errors, outdated material, or misleading explanations.
- You need to inspect a specific segment with `segment_check`.

## When Not To Call

- Do not call while searching for resources.
- Do not call for ordinary web articles.
- Do not call without a clear video URL.
- Do not call just to fetch all available data.
- Do not treat popularity metrics as teaching quality.

## Recommended Purposes

- Use `topic_match` for relevance checks.
- Use `comment_validation` for comment evidence.
- Use `accuracy_check` for possible error or outdated-content risks.
- Use `segment_check` for a time-range or segment-level check.
- Use `deep_review` only when preparing to formally recommend a video.

## Cost And Length Control

- Prefer defaults unless there is a clear reason to request more evidence.
- The schema requires every field. Send `null` for fields that should use defaults.
- Do not request full transcripts by default.
- Do not request all comments.
- Use summaries, samples, and risk keywords first.
- Set `maxOutputCharacters` when the response must stay compact.

## Example Calls

Topic match:

```json
{
	"url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
	"platform": null,
	"purpose": "topic_match",
	"learningGoal": "Understand basic TypeScript types",
	"learnerContext": null,
	"includeMetadata": null,
	"includeTranscript": null,
	"includeComments": null,
	"includeDanmaku": null,
	"transcriptOptions": null,
	"commentOptions": null,
	"danmakuOptions": null,
	"outputMode": null,
	"maxOutputCharacters": null
}
```

Accuracy check:

```json
{
	"url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
	"platform": null,
	"purpose": "accuracy_check",
	"learningGoal": null,
	"learnerContext": null,
	"includeMetadata": null,
	"includeTranscript": null,
	"includeComments": null,
	"includeDanmaku": null,
	"transcriptOptions": null,
	"commentOptions": {
		"mode": "risk_focused",
		"limit": 50,
		"includeReplies": null,
		"keywords": null,
		"riskKeywords": ["wrong", "incorrect", "outdated", "误导", "讲错"]
	},
	"danmakuOptions": null,
	"outputMode": null,
	"maxOutputCharacters": null
}
```

Comment validation:

```json
{
	"url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
	"platform": null,
	"purpose": "comment_validation",
	"learningGoal": null,
	"learnerContext": null,
	"includeMetadata": null,
	"includeTranscript": null,
	"includeComments": null,
	"includeDanmaku": null,
	"transcriptOptions": null,
	"commentOptions": {
		"mode": "mixed",
		"limit": 40,
		"includeReplies": null,
		"keywords": null,
		"riskKeywords": null
	},
	"danmakuOptions": null,
	"outputMode": null,
	"maxOutputCharacters": null
}
```

Bilibili v1 placeholder:

```json
{
	"url": "https://www.bilibili.com/video/BV1xx411c7mD",
	"platform": null,
	"purpose": "quick_check",
	"learningGoal": null,
	"learnerContext": null,
	"includeMetadata": null,
	"includeTranscript": null,
	"includeComments": null,
	"includeDanmaku": null,
	"transcriptOptions": null,
	"commentOptions": null,
	"danmakuOptions": null,
	"outputMode": null,
	"maxOutputCharacters": null
}
```

For Bilibili, v1 detects the platform and returns clear warnings because metadata, comments, transcript, and danmaku adapters are placeholders.

## How To Interpret Results

- `availability` tells which evidence categories were actually fetched.
- `warnings` explains missing keys, unsupported adapters, API failures, closed comments, or truncation.
- `metadata` is basic video context, not proof of quality.
- `evidence.transcript` is video-content evidence when available.
- `evidence.comments` is viewer-feedback evidence, not final truth.
- `evidence.danmaku` is Bilibili time-linked viewer feedback when available; in v1 it is placeholder-only.

## Judgment Rules

- The Worker returns evidence, not a final conclusion.
- If warnings are numerous or availability is low, lower recommendation confidence.
- Keep video content evidence, comment feedback, danmaku feedback, and your own reasoning separate.
- Do not treat views, likes, or positive sentiment as teaching quality by themselves.

## If Evidence Is Insufficient

Say that the evidence is insufficient. Do not force a recommendation. Suggest a quick human review or ask for another candidate resource.
