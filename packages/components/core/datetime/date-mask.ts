/**
 * Mask mode that determines how ambiguous tokens such as `m` are interpreted.
 *
 * @docs-private
 */
export type KbqDateTimeMaskMode = 'date' | 'time';

/**
 * Semantic kind of a mask segment.
 *
 * @docs-private
 */
export type KbqDateTimeMaskSegmentKind = 'day' | 'month' | 'year' | 'hours' | 'minutes' | 'seconds';

/**
 * A single editable segment of a date/time mask.
 *
 * @docs-private
 */
export interface KbqDateTimeMaskSegment {
    /** Semantic kind of the segment. */
    readonly kind: KbqDateTimeMaskSegmentKind;
    /** Inclusive start index in both the format and the template. */
    readonly start: number;
    /** Exclusive end index in both the format and the template. */
    readonly end: number;
    /** Placeholder characters for this segment. */
    readonly placeholder: string;
}

/**
 * Stateless model of a date/time input mask built from an adapter format string.
 *
 * @docs-private
 */
export interface KbqDateTimeMask {
    /** Source adapter format. */
    readonly format: string;
    /** Visible template of the same length as the format. */
    readonly template: string;
    /** Editable segments ordered from left to right. */
    readonly segments: readonly KbqDateTimeMaskSegment[];
    /** Positions of literal separator characters in the format/template. */
    readonly separatorPositions: readonly number[];
    /** Total number of digit positions in the mask. */
    readonly digitCapacity: number;
    /** Extracts only the digits entered by the user. */
    getDigits(value: string): string;
    /** Fills the template with the provided digits. */
    getDisplayValue(digits: string): string;
    /** Returns the segment that contains the given display position. */
    getSegmentAt(position: number): KbqDateTimeMaskSegment | undefined;
    /** Returns the segment after the given one, if any. */
    getNextSegment(segment: KbqDateTimeMaskSegment): KbqDateTimeMaskSegment | undefined;
    /** Returns the segment before the given one, if any. */
    getPreviousSegment(segment: KbqDateTimeMaskSegment): KbqDateTimeMaskSegment | undefined;
    /** Maps a display position to the exact digit index that occupies it. */
    getDigitIndexAt(position: number): number;
    /** Maps a digit index to the exact display position it occupies. */
    getPositionAtDigitIndex(index: number): number;
    /** Whether every digit position in the value contains a digit. */
    isComplete(value: string): boolean;
}

const TOKEN_CHAR: Record<KbqDateTimeMaskSegmentKind, string> = {
    day: 'd',
    month: 'm',
    year: 'y',
    hours: 'h',
    minutes: 'm',
    seconds: 's'
};

function getTokenKind(char: string, mode: KbqDateTimeMaskMode): KbqDateTimeMaskSegmentKind | undefined {
    if (mode === 'date') {
        if (char === 'd' || char === 'D') return 'day';
        if (char === 'M' || char === 'm') return 'month';
        if (char === 'y' || char === 'Y') return 'year';
    } else {
        if (char === 'H' || char === 'h') return 'hours';
        if (char === 'm' || char === 'M') return 'minutes';
        if (char === 's' || char === 'S') return 'seconds';
    }

    return undefined;
}

function isLetter(char: string): boolean {
    return /\p{L}/u.test(char);
}

function parseFormat(format: string, mode: KbqDateTimeMaskMode) {
    const segments: KbqDateTimeMaskSegment[] = [];
    const separatorPositions: number[] = [];
    let index = 0;

    while (index < format.length) {
        const kind = getTokenKind(format[index]!, mode);

        if (kind) {
            let end = index + 1;

            while (end < format.length && getTokenKind(format[end]!, mode) === kind) {
                end++;
            }

            segments.push({ kind, start: index, end, placeholder: '' });
            index = end;
        } else {
            separatorPositions.push(index);
            index++;
        }
    }

    return { segments, separatorPositions };
}

function buildTemplate(
    format: string,
    mode: KbqDateTimeMaskMode,
    segments: readonly KbqDateTimeMaskSegment[],
    placeholder?: string
): { template: string; segments: KbqDateTimeMaskSegment[] } {
    const defaultChars = format.split('').map((char) => {
        const kind = getTokenKind(char, mode);

        return kind ? TOKEN_CHAR[kind] : char;
    });

    if (!placeholder) {
        const template = defaultChars.join('');

        return {
            template,
            segments: segments.map((segment) => ({
                ...segment,
                placeholder: template.slice(segment.start, segment.end)
            }))
        };
    }

    const runs: { char: string }[] = [];
    let index = 0;

    while (index < placeholder.length) {
        const char = placeholder[index]!;

        if (isLetter(char)) {
            const runChar = char.toLowerCase();

            while (index < placeholder.length && isLetter(placeholder[index]!)) {
                index++;
            }

            runs.push({ char: runChar });
        } else {
            index++;
        }
    }

    if (runs.length !== segments.length) {
        const template = defaultChars.join('');

        return {
            template,
            segments: segments.map((segment) => ({
                ...segment,
                placeholder: template.slice(segment.start, segment.end)
            }))
        };
    }

    const templateChars = format.split('');

    for (let i = 0; i < segments.length; i++) {
        const segment = segments[i]!;
        const runChar = runs[i]!.char;

        for (let position = segment.start; position < segment.end; position++) {
            templateChars[position] = runChar;
        }
    }

    const template = templateChars.join('');

    return {
        template,
        segments: segments.map((segment) => ({ ...segment, placeholder: template.slice(segment.start, segment.end) }))
    };
}

class KbqDateTimeMaskImpl implements KbqDateTimeMask {
    readonly format: string;
    readonly template: string;
    readonly segments: readonly KbqDateTimeMaskSegment[];
    readonly separatorPositions: readonly number[];
    readonly digitCapacity: number;

    constructor(format: string, mode: KbqDateTimeMaskMode, placeholder?: string) {
        const parsed = parseFormat(format, mode);
        const built = buildTemplate(format, mode, parsed.segments, placeholder);

        this.format = format;
        this.template = built.template;
        this.segments = built.segments;
        this.separatorPositions = parsed.separatorPositions;
        this.digitCapacity = this.segments.reduce((sum, segment) => sum + (segment.end - segment.start), 0);
    }

    getDigits(value: string): string {
        let digits = '';

        for (const segment of this.segments) {
            for (let position = segment.start; position < segment.end; position++) {
                if (position < value.length) {
                    const char = value[position]!;

                    if (char >= '0' && char <= '9') {
                        digits += char;
                    }
                }
            }
        }

        return digits;
    }

    getDisplayValue(digits: string): string {
        const chars = this.template.split('');
        let digitIndex = 0;

        for (const segment of this.segments) {
            for (let position = segment.start; position < segment.end && digitIndex < digits.length; position++) {
                chars[position] = digits[digitIndex++]!;
            }
        }

        return chars.join('');
    }

    getSegmentAt(position: number): KbqDateTimeMaskSegment | undefined {
        return this.segments.find((segment) => position >= segment.start && position < segment.end);
    }

    getNextSegment(segment: KbqDateTimeMaskSegment): KbqDateTimeMaskSegment | undefined {
        const index = this.segments.indexOf(segment);

        return this.segments[index + 1];
    }

    getPreviousSegment(segment: KbqDateTimeMaskSegment): KbqDateTimeMaskSegment | undefined {
        const index = this.segments.indexOf(segment);

        return this.segments[index - 1];
    }

    getDigitIndexAt(position: number): number {
        const segment = this.getSegmentAt(position);

        if (segment) {
            return this.getSegmentStartDigitIndex(segment) + (position - segment.start);
        }

        if (position < 0) {
            return 0;
        }

        if (position >= this.template.length) {
            return this.digitCapacity;
        }

        const nextSegment = this.segments.find((s) => s.start > position);

        return nextSegment ? this.getSegmentStartDigitIndex(nextSegment) : this.digitCapacity;
    }

    getPositionAtDigitIndex(index: number): number {
        const segment = this.getSegmentByDigitIndex(index);

        if (!segment) {
            return index < 0 ? 0 : this.template.length;
        }

        return segment.start + (index - this.getSegmentStartDigitIndex(segment));
    }

    isComplete(value: string): boolean {
        return this.getDigits(value).length === this.digitCapacity;
    }

    private getSegmentStartDigitIndex(segment: KbqDateTimeMaskSegment): number {
        let count = 0;

        for (const current of this.segments) {
            if (current === segment) {
                return count;
            }

            count += current.end - current.start;
        }

        return count;
    }

    private getSegmentByDigitIndex(index: number): KbqDateTimeMaskSegment | undefined {
        let count = 0;

        for (const segment of this.segments) {
            const length = segment.end - segment.start;

            if (index < count + length) {
                return segment;
            }

            count += length;
        }

        return undefined;
    }
}

/**
 * Creates a stateless date/time mask model from an adapter format string.
 *
 * @docs-private
 */
export function kbqCreateDateTimeMask(
    format: string,
    mode: KbqDateTimeMaskMode,
    placeholder?: string
): KbqDateTimeMask {
    return new KbqDateTimeMaskImpl(format, mode, placeholder);
}

/**
 * Resolves the effective time format from adapter variables.
 *
 * @docs-private
 */
export function kbqResolveTimeFormat(variables: { [name: string]: string } | undefined, withSeconds: boolean): string {
    const time = variables?.['TIME'] || 'HH:mm';

    if (!withSeconds) {
        return time;
    }

    if (time.includes('s') || time.includes('S')) {
        return time;
    }

    const seconds = variables?.['SECONDS'] || 'ss';
    const separatorIndex = time.search(/[^HhMmSs]/);
    const separator = separatorIndex !== -1 ? time[separatorIndex]! : ':';

    return `${time}${separator}${seconds}`;
}
