export function parseTimeToSeconds(value?: string): number | undefined {
	if (!value) {
		return undefined;
	}
	const trimmed = value.trim();
	if (/^\d+$/.test(trimmed)) {
		return Number(trimmed);
	}

	const parts = trimmed.split(":").map((part) => Number(part));
	if (parts.some((part) => Number.isNaN(part))) {
		return undefined;
	}

	if (parts.length === 2) {
		return parts[0] * 60 + parts[1];
	}
	if (parts.length === 3) {
		return parts[0] * 3600 + parts[1] * 60 + parts[2];
	}

	return undefined;
}

export function isWithinTimeRange(
	start: string | undefined,
	range: { start?: string; end?: string } | undefined,
): boolean {
	if (!range) {
		return true;
	}

	const current = parseTimeToSeconds(start);
	const rangeStart = parseTimeToSeconds(range.start);
	const rangeEnd = parseTimeToSeconds(range.end);

	if (current === undefined) {
		return true;
	}
	if (rangeStart !== undefined && current < rangeStart) {
		return false;
	}
	return !(rangeEnd !== undefined && current > rangeEnd);
}
