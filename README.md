# Notion Video Evidence Worker

Minimal Notion Worker for a Notion AI Custom Agent tool named `inspect_video_evidence`.

The tool accepts one video URL and optional evidence options, then returns limited structured JSON evidence. It is meant to help Notion AI verify a candidate learning video before recommending it.

## What It Does Not Do

- It does not search for learning resources.
- It does not score or recommend resources.
- It does not generate learning paths.
- It does not write to Notion pages or databases.
- It does not batch crawl the web.
- It does not download video files or bypass platform restrictions.

## Current Capabilities

- Registers one read-only Agent Tool: `inspect_video_evidence`.
- Detects YouTube and Bilibili URLs.
- Uses `YOUTUBE_API_KEY` for YouTube metadata and sampled comments through the YouTube Data API.
- Keeps `getYouTubeTranscript()` as a replaceable adapter, but v1 returns a warning instead of fabricating subtitles.
- Keeps Bilibili metadata, transcript, comments, and danmaku adapters as replaceable v1 placeholders that return warnings.
- Applies safe defaults for `quick_check`, `topic_match`, `accuracy_check`, `comment_validation`, `segment_check`, and `deep_review`.
- Enforces `maxOutputCharacters` with deterministic truncation.

## Environment

Copy `.env.example` to your local environment setup and configure only the keys you need:

```shell
YOUTUBE_API_KEY=your_youtube_data_api_key
OPTIONAL_BILIBILI_COOKIE=
```

`OPTIONAL_BILIBILI_COOKIE` is documented for future adapters. It is not used by v1.

Do not commit real secrets.

## Local Setup

```shell
npm install
npm run check
npm run build
```

Run a tool manually with the Notion CLI after authenticating:

```shell
npm exec ntn -- workers exec inspect_video_evidence -d @.examples/youtube-quick-check.json
```

The Notion Workers SDK requires every schema property to be present. Use `null` for fields you want the Worker to default.

## Deploy

```shell
npm exec ntn -- workers deploy
```

Follow the Notion CLI prompts to connect your workspace. After deployment, add `inspect_video_evidence` as a custom tool for your Notion AI agent.

## Example Inputs

YouTube quick check:

```json
{
	"url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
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

YouTube comment validation:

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
		"limit": 20,
		"includeReplies": null,
		"keywords": null,
		"riskKeywords": null
	},
	"danmakuOptions": null,
	"outputMode": null,
	"maxOutputCharacters": null
}
```

Bilibili quick check:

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

Invalid URL:

```json
{
	"url": "https://example.com/article",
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

Truncation check:

```json
{
	"url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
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
	"maxOutputCharacters": 500
}
```

## Example Output Shape

```json
{
	"ok": false,
	"platform": "youtube",
	"url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
	"purpose": "quick_check",
	"metadata": null,
	"availability": {
		"metadata": false,
		"transcript": false,
		"comments": false,
		"danmaku": false
	},
	"evidence": {
		"transcript": null,
		"comments": null,
		"danmaku": null
	},
	"warnings": [
		"YOUTUBE_API_KEY is not configured; returning only metadata that can be derived from the URL.",
		"YouTube transcript fetching is not implemented in v1; no transcript was fabricated.",
		"YOUTUBE_API_KEY is not configured; YouTube comments were not fetched."
	],
	"errors": null
}
```

With a valid `YOUTUBE_API_KEY`, YouTube metadata and sampled comments can become available. Transcript and Bilibili evidence remain warning-only placeholders in v1.

## Request Limits

This Worker deliberately samples comments instead of fetching all comments. Purpose defaults cap comment requests at 20 to 100 items. For production use, keep YouTube API quota limits in mind and add stricter deployment-level rate limiting if the tool will be called frequently.

## Limitations

- YouTube transcript fetching is not implemented in v1.
- Bilibili adapters are placeholders in v1.
- Comments are sampled and never guaranteed to be complete.
- `maxOutputCharacters` can truncate evidence.
- The Worker returns evidence only; Notion AI must make the final judgment.
