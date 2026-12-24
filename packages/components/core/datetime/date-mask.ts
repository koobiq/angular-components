import type { NgZone, Renderer2 } from '@angular/core';
import { kbqSetSelectionRange } from '../form-field/text-field-selection';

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
 * Result of applying an edit operation to a masked value.
 *
 * @docs-private
 */
export interface KbqDateTimeMaskEditResult {
    /** Display value after the edit (with trailing placeholder applied when applicable). */
    readonly value: string;
    /** Clean value without any trailing placeholder characters or dangling separators. */
    readonly cleanValue: string;
    /** Caret selection `[start, end]`, always clamped to `[0, cleanValue.length]`. */
    readonly selection: readonly [number, number];
    /** Whether the edit was rejected (e.g. invalid digit or disallowed separator). */
    readonly rejected: boolean;
}

/**
 * Stateless model of a date/time input mask built from an adapter format string.
 *
 * @docs-private
 */
export interface KbqDateTimeMask {
    /** Visible template of the same length as the format. */
    readonly template: string;
    /** Editable segments ordered from left to right. */
    readonly segments: readonly KbqDateTimeMaskSegment[];
    /** Total number of digit positions in the mask. */
    readonly digitCapacity: number;
    /** Extracts only the digits entered by the user. */
    getDigits(value: string): string;
    /** Formats the provided digits into a clean prefix without trailing placeholder characters. */
    getCleanValue(digits: string): string;
    /** Strips trailing template placeholder characters and dangling separators from a value. */
    removePlaceholder(value: string): string;
    /** Appends the remaining template tail to a valid masked prefix. */
    applyPlaceholder(value: string): string;
    /** Length of the editable clean prefix, used as the upper caret-guard bound. */
    getCleanLength(value: string): number;
    /** Whether the value is empty or matches a strict mask prefix plus contiguous template tail. */
    isMaskedValue(value: string): boolean;
    /** Inserts a single digit with overwrite-replace semantics, zero-padding and range checks. */
    insertDigit(value: string, selection: readonly [number, number], digit: string): KbqDateTimeMaskEditResult;
    /** Handles Backspace without leaving placeholder holes inside entered digits. */
    deleteBackward(value: string, selection: readonly [number, number]): KbqDateTimeMaskEditResult;
    /** Handles Delete without jumping into the placeholder tail or leaving holes. */
    deleteForward(value: string, selection: readonly [number, number]): KbqDateTimeMaskEditResult;
    /** Handles typing a separator key: pads a single-digit segment, advances, or rejects. */
    insertSeparator(value: string, selection: readonly [number, number]): KbqDateTimeMaskEditResult;
    /** Normalizes an arbitrary browser input mutation (cut, undo, mobile keyboard, fill). */
    normalizeInput(value: string, selection: readonly [number, number], focused: boolean): KbqDateTimeMaskEditResult;
    /** Returns the segment that contains the given display position. */
    getSegmentAt(position: number): KbqDateTimeMaskSegment | undefined;
    /** Returns the segment after the given one, if any. */
    getNextSegment(segment: KbqDateTimeMaskSegment): KbqDateTimeMaskSegment | undefined;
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

const SEGMENT_BOUNDS: Record<KbqDateTimeMaskSegmentKind, { readonly min: number; readonly max: number }> = {
    day: { min: 1, max: 31 },
    month: { min: 1, max: 12 },
    year: { min: 1, max: 9999 },
    hours: { min: 0, max: 23 },
    minutes: { min: 0, max: 59 },
    seconds: { min: 0, max: 59 }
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

function isDigit(char: string): boolean {
    return char >= '0' && char <= '9';
}

/** Returns whether a pressed key is a digit in any numeral system the mask accepts. */
export function kbqIsDateTimeMaskDigitKey(key: string): boolean {
    return !!key && /^\d$/.test(toHalfWidth(key));
}

function toHalfWidth(text: string): string {
    return text
        .replace(/[０-９]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0))
        .replace(/[٠-٩]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x0630))
        .replace(/[۰-۹]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x06c0))
        .replace(/：/g, ':')
        .replace(/．/g, '.')
        .replace(/／/g, '/');
}

/** The element focused in `node`'s own document or shadow root, not the shadow host. */
function activeElementOf(node: Node): Element | null {
    // Prerender's DOM has no `getRootNode`. The document fallback is what the guard used before
    // shadow roots, and nothing is focused there.
    const root = typeof node.getRootNode === 'function' ? node.getRootNode() : node.ownerDocument;

    return root instanceof Document || root instanceof ShadowRoot ? root.activeElement : null;
}

function isInputEvent(event: Event): event is InputEvent {
    return 'inputType' in event;
}

function isNumericTimeFormat(format: string): boolean {
    // Case-sensitive: Luxon and Moment read `hh` as 12-hour, `MM` as a month and `SS` as a fraction.
    // Anything else, including a meridiem, falls back to `HH:mm`.
    const rest = format.replace(/HH|mm|ss/g, '');

    return /HH/.test(format) && /mm/.test(format) && !/[\p{L}\d]/u.test(rest);
}

function isMaskLikeRun(run: string): boolean {
    if (run.length === 0) {
        return false;
    }

    const first = run[0]!;

    if ([...run].every((char) => char === first)) {
        return true;
    }

    // Repeated short abbreviations such as Turkmen `seksek` (`sek` twice).
    return run.length % 2 === 0 && run.slice(0, run.length / 2) === run.slice(run.length / 2);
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

function placeholderRuns(placeholder: string): { char: string; text: string }[] {
    const runs: { char: string; text: string }[] = [];
    let index = 0;

    while (index < placeholder.length) {
        const char = placeholder[index]!;

        if (isLetter(char)) {
            const start = index;

            while (index < placeholder.length && isLetter(placeholder[index]!)) {
                index++;
            }

            const text = placeholder.slice(start, index).toLowerCase();

            runs.push({ char: text[0]!, text });
        } else {
            index++;
        }
    }

    return runs;
}

/** Maps a locale placeholder's segment letters to the kinds they label, so a reordered one can be rejected. */
function knownPlaceholderLabels(
    placeholder: string | undefined,
    segments: readonly KbqDateTimeMaskSegment[]
): ReadonlyMap<string, KbqDateTimeMaskSegmentKind> {
    const labels = new Map<string, KbqDateTimeMaskSegmentKind>();

    if (!placeholder) {
        return labels;
    }

    const runs = placeholderRuns(placeholder);

    if (runs.length !== segments.length || !runs.every((run) => isMaskLikeRun(run.text))) {
        return labels;
    }

    for (let i = 0; i < segments.length; i++) {
        labels.set(runs[i]!.char, segments[i]!.kind);
    }

    return labels;
}

function tryApplyPlaceholder(
    format: string,
    mode: KbqDateTimeMaskMode,
    segments: readonly KbqDateTimeMaskSegment[],
    placeholder?: string,
    knownLabels?: ReadonlyMap<string, KbqDateTimeMaskSegmentKind>
): { template: string; segments: KbqDateTimeMaskSegment[] } | undefined {
    if (!placeholder) {
        return undefined;
    }

    // Free-text placeholders such as "Start time" or "Select start date" use spaces even when the
    // adapter format has none, so reject them before scanning letter runs.
    if (!/\s/.test(format) && /\s/.test(placeholder)) {
        return undefined;
    }

    const runs = placeholderRuns(placeholder);

    if (runs.length !== segments.length || !runs.every((run) => isMaskLikeRun(run.text))) {
        return undefined;
    }

    // Reject reordered English date-token placeholders (e.g. `yy.mm.dd` for `dd.MM.yyyy`) so a year
    // letter never labels a day slot or vice versa. Time mode is excluded because locales like `tk-TM`
    // legitimately use `ss` for hours (`sagat`). A locale's own letters are checked against the
    // placeholder that defines them, in either mode.
    for (let i = 0; i < segments.length; i++) {
        const tokenKind = mode === 'date' ? getTokenKind(runs[i]!.char, 'date') : undefined;
        const knownKind = knownLabels?.get(runs[i]!.char);

        if ((tokenKind && tokenKind !== segments[i]!.kind) || (knownKind && knownKind !== segments[i]!.kind)) {
            return undefined;
        }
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

function buildTemplate(
    format: string,
    mode: KbqDateTimeMaskMode,
    segments: readonly KbqDateTimeMaskSegment[],
    placeholder?: string,
    fallbackPlaceholder?: string
): { template: string; segments: KbqDateTimeMaskSegment[] } {
    const knownLabels = knownPlaceholderLabels(fallbackPlaceholder, segments);
    const primary = tryApplyPlaceholder(format, mode, segments, placeholder, knownLabels);

    if (primary) {
        return primary;
    }

    const secondary = tryApplyPlaceholder(format, mode, segments, fallbackPlaceholder, knownLabels);

    if (secondary) {
        return secondary;
    }

    const template = format
        .split('')
        .map((char) => {
            const kind = getTokenKind(char, mode);

            return kind ? TOKEN_CHAR[kind] : char;
        })
        .join('');

    return {
        template,
        segments: segments.map((segment) => ({
            ...segment,
            placeholder: template.slice(segment.start, segment.end)
        }))
    };
}

function padWithZeroesUntilValid(
    segmentValue: string,
    paddedMaxValue: string,
    prefixedZeroesCount: number = 0
): { validatedSegmentValue: string; prefixedZeroesCount: number } {
    const paddedSegmentValue = segmentValue.padEnd(paddedMaxValue.length, '0');

    if (Number(paddedSegmentValue) <= Number(paddedMaxValue)) {
        return { validatedSegmentValue: segmentValue, prefixedZeroesCount };
    }

    if (paddedSegmentValue.endsWith('0')) {
        // E.g. typing `9` into day (`90` > `31`) -> `09`.
        return padWithZeroesUntilValid(
            `0${segmentValue.slice(0, paddedMaxValue.length - 1)}`,
            paddedMaxValue,
            prefixedZeroesCount + 1
        );
    }

    const valueWithoutLastChar = segmentValue.slice(0, paddedMaxValue.length - 1);

    if (/^0+$/.test(valueWithoutLastChar)) {
        return { validatedSegmentValue: '', prefixedZeroesCount };
    }

    // E.g. typing `2` at index 0 of `19:00` (`29` > `23`) -> `20`.
    return padWithZeroesUntilValid(`${valueWithoutLastChar}0`, paddedMaxValue, prefixedZeroesCount);
}

class KbqDateTimeMaskImpl implements KbqDateTimeMask {
    private readonly separatorSet: ReadonlySet<number>;
    private readonly separatorChars: ReadonlySet<string>;
    private readonly placeholderChars: ReadonlySet<string>;

    readonly template: string;
    readonly segments: readonly KbqDateTimeMaskSegment[];
    readonly digitCapacity: number;

    constructor(format: string, mode: KbqDateTimeMaskMode, placeholder?: string, fallbackPlaceholder?: string) {
        const parsed = parseFormat(format, mode);
        const built = buildTemplate(format, mode, parsed.segments, placeholder, fallbackPlaceholder);

        this.template = built.template;
        this.segments = built.segments;
        this.separatorSet = new Set(parsed.separatorPositions);
        this.separatorChars = new Set(parsed.separatorPositions.map((position) => built.template[position]!));
        this.placeholderChars = new Set(built.segments.map((segment) => segment.placeholder[0]!));
        this.digitCapacity = this.segments.reduce((sum, segment) => sum + (segment.end - segment.start), 0);
    }

    getDigits(value: string): string {
        let digits = '';

        for (const segment of this.segments) {
            for (let position = segment.start; position < segment.end; position++) {
                if (position < value.length) {
                    const char = value[position]!;

                    if (isDigit(char)) {
                        digits += char;
                    }
                }
            }
        }

        return digits;
    }

    getCleanValue(digits: string): string {
        return this.removePlaceholder(this.getDisplayValue(digits));
    }

    removePlaceholder(value: string): string {
        if (!value) {
            return '';
        }

        let end = value.length;

        while (end > 0 && end <= this.template.length && value[end - 1] === this.template[end - 1]) {
            end--;
        }

        return value.slice(0, end);
    }

    applyPlaceholder(value: string): string {
        if (!value) {
            return this.template;
        }

        if (value.length >= this.template.length || !this.isMaskedValue(value)) {
            return value;
        }

        return `${value}${this.template.slice(value.length)}`;
    }

    getCleanLength(value: string): number {
        return this.removePlaceholder(value).length;
    }

    isMaskedValue(value: string): boolean {
        if (!value) {
            return true;
        }

        if (value.length > this.template.length) {
            return false;
        }

        let inPlaceholderTail = false;

        for (let i = 0; i < value.length; i++) {
            const char = value[i]!;

            if (this.separatorSet.has(i)) {
                if (char !== this.template[i]) {
                    return false;
                }
            } else if (inPlaceholderTail) {
                if (char !== this.template[i]) {
                    return false;
                }
            } else if (char === this.template[i]) {
                inPlaceholderTail = true;
            } else if (!isDigit(char)) {
                return false;
            }
        }

        return true;
    }

    insertDigit(value: string, selection: readonly [number, number], rawDigit: string): KbqDateTimeMaskEditResult {
        const digit = toHalfWidth(rawDigit);
        const initialClean = this.removePlaceholder(value);
        const [rawStart, rawEnd] = selection;
        let from = this.clamp(rawStart, 0, initialClean.length);
        const to = this.clamp(rawEnd, from, initialClean.length);

        if (!/^\d$/.test(digit)) {
            return {
                value: this.applyPlaceholder(initialClean),
                cleanValue: initialClean,
                selection: [from, to],
                rejected: true
            };
        }

        let clean = initialClean;

        if (from !== to) {
            if (to >= clean.length) {
                clean = clean.slice(0, from);
            } else {
                clean = `${clean.slice(0, from)}${clean.slice(from, to).replace(/\d/g, '0')}${clean.slice(to)}`;
            }
        }

        if (from >= this.template.length) {
            return {
                value: this.applyPlaceholder(initialClean),
                cleanValue: initialClean,
                selection: [initialClean.length, initialClean.length],
                rejected: true
            };
        }

        // Skip literal separators at the caret position.
        while (from < this.template.length && this.separatorSet.has(from)) {
            if (from === clean.length) {
                clean += this.template[from]!;
            }

            from++;
        }

        const segment = this.getSegmentAt(from);

        if (!segment) {
            return {
                value: this.applyPlaceholder(initialClean),
                cleanValue: initialClean,
                selection: [initialClean.length, initialClean.length],
                rejected: true
            };
        }

        const nextClean =
            from < clean.length ? `${clean.slice(0, from)}${digit}${clean.slice(from + 1)}` : `${clean}${digit}`;
        const segmentLength = segment.end - segment.start;
        const offsetInSegment = from - segment.start;
        const rawSegmentValue = nextClean.slice(segment.start, Math.min(segment.end, nextClean.length));
        const { min, max } = this.getSegmentBounds(segment);

        if (offsetInSegment === segmentLength - 1) {
            const numericValue = Number(rawSegmentValue);

            if (numericValue < min || numericValue > max) {
                return {
                    value: this.applyPlaceholder(initialClean),
                    cleanValue: initialClean,
                    selection: [
                        this.clamp(rawStart, 0, initialClean.length),
                        this.clamp(rawEnd, 0, initialClean.length)
                    ],
                    rejected: true
                };
            }

            const finalClean = this.removePlaceholder(nextClean);
            const caret = this.clamp(from + 1, 0, finalClean.length);

            return {
                value: this.applyPlaceholder(finalClean),
                cleanValue: finalClean,
                selection: [caret, caret],
                rejected: false
            };
        }

        const paddedMax = String(max).padStart(segmentLength, '0');
        const { validatedSegmentValue, prefixedZeroesCount } = padWithZeroesUntilValid(rawSegmentValue, paddedMax);

        if (!validatedSegmentValue) {
            return {
                value: this.applyPlaceholder(initialClean),
                cleanValue: initialClean,
                selection: [this.clamp(rawStart, 0, initialClean.length), this.clamp(rawEnd, 0, initialClean.length)],
                rejected: true
            };
        }

        let normalizedSegment = validatedSegmentValue;

        if (normalizedSegment.length === segmentLength && Number(normalizedSegment) < min) {
            normalizedSegment = String(min).padStart(segmentLength, '0');
        }

        const segmentEndInClean = Math.min(segment.end, nextClean.length);
        const replaced = `${nextClean.slice(0, segment.start)}${normalizedSegment}${nextClean.slice(segmentEndInClean)}`;
        const finalClean = this.removePlaceholder(replaced);
        let caret = from + 1 + prefixedZeroesCount;

        if (prefixedZeroesCount > 0 && caret < finalClean.length && this.separatorSet.has(caret)) {
            while (caret < finalClean.length && this.separatorSet.has(caret)) {
                caret++;
            }
        }

        caret = this.clamp(caret, 0, finalClean.length);

        return {
            value: this.applyPlaceholder(finalClean),
            cleanValue: finalClean,
            selection: [caret, caret],
            rejected: false
        };
    }

    deleteBackward(value: string, selection: readonly [number, number]): KbqDateTimeMaskEditResult {
        const clean = this.removePlaceholder(value);
        const from = this.clamp(selection[0], 0, clean.length);
        const to = this.clamp(selection[1], from, clean.length);

        if (from !== to) {
            return this.deleteRange(clean, from, to);
        }

        if (from === 0) {
            return {
                value: this.applyPlaceholder(clean),
                cleanValue: clean,
                selection: [0, 0],
                rejected: false
            };
        }

        if (from === clean.length) {
            const truncated = this.removePlaceholder(clean.slice(0, from - 1));
            const caret = truncated.length;

            return {
                value: this.applyPlaceholder(truncated),
                cleanValue: truncated,
                selection: [caret, caret],
                rejected: false
            };
        }

        const target = from - 1;

        if (this.separatorSet.has(target)) {
            return {
                value: this.applyPlaceholder(clean),
                cleanValue: clean,
                selection: [target, target],
                rejected: false
            };
        }

        const updated = this.raiseZeroSegmentsToMin(`${clean.slice(0, target)}0${clean.slice(target + 1)}`);

        return {
            value: this.applyPlaceholder(updated),
            cleanValue: updated,
            selection: [target, target],
            rejected: false
        };
    }

    deleteForward(value: string, selection: readonly [number, number]): KbqDateTimeMaskEditResult {
        const clean = this.removePlaceholder(value);
        const from = this.clamp(selection[0], 0, clean.length);
        const to = this.clamp(selection[1], from, clean.length);

        if (from !== to) {
            return this.deleteRange(clean, from, to);
        }

        if (from >= clean.length) {
            return {
                value: this.applyPlaceholder(clean),
                cleanValue: clean,
                selection: [clean.length, clean.length],
                rejected: false
            };
        }

        if (from === clean.length - 1) {
            const truncated = this.removePlaceholder(clean.slice(0, from));
            const caret = truncated.length;

            return {
                value: this.applyPlaceholder(truncated),
                cleanValue: truncated,
                selection: [caret, caret],
                rejected: false
            };
        }

        if (this.separatorSet.has(from)) {
            const next = Math.min(from + 1, clean.length);

            return {
                value: this.applyPlaceholder(clean),
                cleanValue: clean,
                selection: [next, next],
                rejected: false
            };
        }

        const updated = this.raiseZeroSegmentsToMin(`${clean.slice(0, from)}0${clean.slice(from + 1)}`);
        const next = Math.min(from + 1, updated.length);

        return {
            value: this.applyPlaceholder(updated),
            cleanValue: updated,
            selection: [next, next],
            rejected: false
        };
    }

    insertSeparator(value: string, selection: readonly [number, number]): KbqDateTimeMaskEditResult {
        const clean = this.removePlaceholder(value);
        const from = this.clamp(selection[0], 0, clean.length);
        const to = this.clamp(selection[1], from, clean.length);

        if (from !== to) {
            const selectedSegment = this.segments.find((candidate) => candidate.start === from && candidate.end === to);
            const nextSegment = selectedSegment ? this.getNextSegment(selectedSegment) : undefined;

            if (selectedSegment && nextSegment && nextSegment.start <= clean.length) {
                return {
                    value: this.applyPlaceholder(clean),
                    cleanValue: clean,
                    selection: [nextSegment.start, nextSegment.start],
                    rejected: false
                };
            }

            return {
                value: this.applyPlaceholder(clean),
                cleanValue: clean,
                selection: [from, to],
                rejected: true
            };
        }

        // Caret sits directly on a separator position (right after a completed segment).
        if (this.separatorSet.has(from)) {
            const nextSegment = this.segments.find((candidate) => candidate.start > from);

            if (!nextSegment) {
                return {
                    value: this.applyPlaceholder(clean),
                    cleanValue: clean,
                    selection: [from, from],
                    rejected: true
                };
            }

            const caret = nextSegment.start <= clean.length ? nextSegment.start : from;

            return {
                value: this.applyPlaceholder(clean),
                cleanValue: clean,
                selection: [caret, caret],
                rejected: false
            };
        }

        const segment = this.getSegmentAt(from);

        if (!segment) {
            return {
                value: this.applyPlaceholder(clean),
                cleanValue: clean,
                selection: [from, from],
                rejected: true
            };
        }

        const nextSegment = this.getNextSegment(segment);

        if (!nextSegment) {
            return {
                value: this.applyPlaceholder(clean),
                cleanValue: clean,
                selection: [from, from],
                rejected: true
            };
        }

        const segmentLength = segment.end - segment.start;

        // Current segment has one typed digit at the end of clean value -> pad with leading zero.
        if (segmentLength === 2 && from === segment.start + 1 && from === clean.length) {
            const digit = clean[segment.start]!;
            const padded = `0${digit}`;
            const { min, max } = this.getSegmentBounds(segment);
            const numericValue = Number(padded);

            if (numericValue < min || numericValue > max) {
                return {
                    value: this.applyPlaceholder(clean),
                    cleanValue: clean,
                    selection: [from, from],
                    rejected: true
                };
            }

            const updated = `${clean.slice(0, segment.start)}${padded}`;
            const caret = updated.length;

            return {
                value: this.applyPlaceholder(updated),
                cleanValue: updated,
                selection: [caret, caret],
                rejected: false
            };
        }

        // Current segment is already filled (caret is inside a filled segment in a longer value) -> move to next segment.
        if (segment.end <= clean.length && nextSegment.start <= clean.length) {
            return {
                value: this.applyPlaceholder(clean),
                cleanValue: clean,
                selection: [nextSegment.start, nextSegment.start],
                rejected: false
            };
        }

        return {
            value: this.applyPlaceholder(clean),
            cleanValue: clean,
            selection: [from, from],
            rejected: true
        };
    }

    normalizeInput(
        rawValue: string,
        selection: readonly [number, number],
        focused: boolean
    ): KbqDateTimeMaskEditResult {
        const normalizedRaw = toHalfWidth(rawValue);
        const finalize = (clean: string, caret: number, rejected: boolean): KbqDateTimeMaskEditResult => {
            const clampedCaret = this.clamp(caret, 0, clean.length);

            return {
                value: focused ? this.applyPlaceholder(clean) : clean,
                cleanValue: clean,
                selection: [clampedCaret, clampedCaret],
                rejected
            };
        };

        if (!normalizedRaw) {
            return finalize('', 0, false);
        }

        // Fast path: already a valid prefix or template-tailed string (e.g. Playwright fill('11:1') or cut from end).
        if (this.isMaskedValue(normalizedRaw)) {
            const clean = this.removePlaceholder(normalizedRaw);
            const { clean: validated, caretShift, rejected: validateRejected } = this.validateCleanPrefix(clean);

            return finalize(validated, selection[0] + caretShift, validateRejected);
        }

        // Cut of a middle segment leaves consecutive/leading separators without placeholder letters (e.g. '24..2024', ':30').
        const hasLetters = /\p{L}/u.test(normalizedRaw);

        if (!hasLetters && this.separatorChars.size > 0) {
            const parts = this.splitBySeparators(normalizedRaw);

            if (
                parts.length === this.segments.length &&
                parts.some((part) => part.length > 0) &&
                parts.every((part, idx) => part.length <= this.segments[idx]!.end - this.segments[idx]!.start)
            ) {
                const { clean: rebuilt, rejected: rebuildRejected } = this.rebuildFromParts(parts);
                const { clean: validated, caretShift, rejected: validateRejected } = this.validateCleanPrefix(rebuilt);

                return finalize(validated, selection[0] + caretShift, rebuildRejected || validateRejected);
            }
        }

        // Mobile keyboard / IME / composition mutation on a templated value (e.g. '2дд.мм.гггг', '240.мм.гггг', '2aд.мм.гггг').
        let rejected = false;
        let digits = '';
        let digitsBeforeCaret = 0;
        const caretPos = selection[0];

        for (let i = 0; i < normalizedRaw.length; i++) {
            const char = normalizedRaw[i]!;

            if (isDigit(char)) {
                digits += char;

                if (i < caretPos) {
                    digitsBeforeCaret++;
                }
            } else if (!this.separatorChars.has(char)) {
                // Letters before the caret were typed by the user (including placeholder characters such as `д`);
                // placeholder characters after the caret belong to the untouched template tail.
                if (i < caretPos || !this.placeholderChars.has(char.toLowerCase())) {
                    rejected = true;
                }
            }
        }

        let clean = '';
        let caret = 0;
        let digitCursor = 0;

        for (const digit of digits.slice(0, this.digitCapacity)) {
            const result = this.insertDigit(clean, [clean.length, clean.length], digit);

            if (result.rejected) {
                rejected = true;
                // Stop. Skipping the digit would pack every later one a slot earlier and yield a different value.
                break;
            }

            clean = result.cleanValue;
            digitCursor++;

            if (digitCursor === digitsBeforeCaret) {
                caret = clean.length;
            }
        }

        if (digitsBeforeCaret === 0) {
            caret = 0;
        } else if (digitsBeforeCaret > digitCursor) {
            caret = clean.length;
        }

        return finalize(clean, caret, rejected);
    }

    getSegmentAt(position: number): KbqDateTimeMaskSegment | undefined {
        return this.segments.find((segment) => position >= segment.start && position < segment.end);
    }

    getNextSegment(segment: KbqDateTimeMaskSegment): KbqDateTimeMaskSegment | undefined {
        const index = this.segments.indexOf(segment);

        return this.segments[index + 1];
    }

    isComplete(value: string): boolean {
        return this.getDigits(value).length === this.digitCapacity;
    }

    private getDisplayValue(digits: string): string {
        const chars = this.template.split('');
        let digitIndex = 0;

        for (const segment of this.segments) {
            for (let position = segment.start; position < segment.end && digitIndex < digits.length; position++) {
                chars[position] = digits[digitIndex++]!;
            }
        }

        return chars.join('');
    }

    private deleteRange(clean: string, from: number, to: number): KbqDateTimeMaskEditResult {
        if (to >= clean.length) {
            const truncated = this.removePlaceholder(clean.slice(0, from));
            const caret = truncated.length;

            return {
                value: this.applyPlaceholder(truncated),
                cleanValue: truncated,
                selection: [caret, caret],
                rejected: false
            };
        }

        const zeroes = clean.slice(from, to).replace(/\d/g, '0');
        const updated = this.raiseZeroSegmentsToMin(`${clean.slice(0, from)}${zeroes}${clean.slice(to)}`);

        return {
            value: this.applyPlaceholder(updated),
            cleanValue: updated,
            selection: [from, from],
            rejected: false
        };
    }

    private raiseZeroSegmentsToMin(clean: string): string {
        let result = clean;

        for (const segment of this.segments) {
            if (segment.end > result.length) {
                break;
            }

            const { min } = this.getSegmentBounds(segment);

            if (min <= 0) {
                continue;
            }

            const part = result.slice(segment.start, segment.end);

            if (/^0+$/.test(part)) {
                const raised = String(min).padStart(segment.end - segment.start, '0');

                result = `${result.slice(0, segment.start)}${raised}${result.slice(segment.end)}`;
            }
        }

        return result;
    }

    private validateCleanPrefix(clean: string): { clean: string; caretShift: number; rejected: boolean } {
        let result = clean;
        let caretShift = 0;
        let rejected = false;

        for (const segment of this.segments) {
            if (segment.start >= result.length) {
                break;
            }

            const segmentLength = segment.end - segment.start;
            const end = Math.min(segment.end, result.length);
            const part = result.slice(segment.start, end);

            if (!/^\d+$/.test(part)) {
                continue;
            }

            const { min, max } = this.getSegmentBounds(segment);

            if (part.length === segmentLength) {
                const numericValue = Number(part);

                if (numericValue < min || numericValue > max) {
                    rejected = true;
                }
            } else {
                const paddedMax = String(max).padStart(segmentLength, '0');
                const { validatedSegmentValue, prefixedZeroesCount } = padWithZeroesUntilValid(part, paddedMax);

                if (validatedSegmentValue && validatedSegmentValue !== part) {
                    let normalized = validatedSegmentValue;

                    if (normalized.length === segmentLength && Number(normalized) < min) {
                        normalized = String(min).padStart(segmentLength, '0');
                    }

                    result = `${result.slice(0, segment.start)}${normalized}${result.slice(end)}`;
                    caretShift += prefixedZeroesCount;
                }
            }
        }

        return { clean: result, caretShift, rejected };
    }

    private splitBySeparators(value: string): string[] {
        const parts: string[] = [];
        let current = '';

        for (const char of value) {
            if (this.separatorChars.has(char)) {
                parts.push(current);
                current = '';
            } else if (isDigit(char)) {
                current += char;
            }
        }

        parts.push(current);

        return parts;
    }

    private rebuildFromParts(parts: string[]): { clean: string; rejected: boolean } {
        let lastNonEmpty = parts.length - 1;

        while (lastNonEmpty >= 0 && parts[lastNonEmpty] === '') {
            lastNonEmpty--;
        }

        if (lastNonEmpty < 0) {
            return { clean: '', rejected: false };
        }

        let clean = '';
        let rejected = false;

        for (let i = 0; i <= Math.min(lastNonEmpty, this.segments.length - 1); i++) {
            const segment = this.segments[i]!;
            const segmentLength = segment.end - segment.start;
            const { min, max } = this.getSegmentBounds(segment);
            let part = (parts[i] ?? '').slice(0, segmentLength);

            if (i > 0) {
                const prevEnd = this.segments[i - 1]!.end;

                clean += this.template.slice(prevEnd, segment.start);
            }

            if (i < lastNonEmpty) {
                if (part.length === 0) {
                    part = String(min).padStart(segmentLength, '0');
                } else {
                    part = part.padStart(segmentLength, '0');

                    const numericValue = Number(part);

                    if (numericValue < min || numericValue > max) {
                        rejected = true;
                    }
                }
            } else if (part.length === segmentLength) {
                const numericValue = Number(part);

                if (numericValue < min || numericValue > max) {
                    rejected = true;
                }
            }

            clean += part;
        }

        return { clean: this.removePlaceholder(clean), rejected };
    }

    private getSegmentBounds(segment: KbqDateTimeMaskSegment): { min: number; max: number } {
        const bounds = SEGMENT_BOUNDS[segment.kind];
        const length = segment.end - segment.start;

        return {
            min: bounds.min,
            max: Math.min(bounds.max, 10 ** length - 1)
        };
    }

    private clamp(value: number, min: number, max: number): number {
        return Math.max(min, Math.min(value, max));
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
    placeholder?: string,
    fallbackPlaceholder?: string
): KbqDateTimeMask {
    return new KbqDateTimeMaskImpl(format, mode, placeholder, fallbackPlaceholder);
}

/**
 * Resolves the effective time format from adapter variables.
 * Falls back to `HH:mm` when the adapter provides a non-numeric or unsupported format (for example, `h:mm a` or `H:mm`).
 * A seconds run is dropped when seconds are not requested, so `TIME: 'HH:mm:ss'` with `HHmm` stays `HH:mm`.
 *
 * @docs-private
 */
export function kbqResolveTimeFormat(variables: { [name: string]: string } | undefined, withSeconds: boolean): string {
    const rawTime = variables?.['TIME'];
    const time = rawTime && isNumericTimeFormat(rawTime) ? rawTime : 'HH:mm';

    if (!withSeconds) {
        return time.replace(/(?:[^HhMmSs]+)?[Ss]+$/, '');
    }

    if (time.includes('s') || time.includes('S')) {
        return time;
    }

    const rawSeconds = variables?.['SECONDS'];
    const seconds = rawSeconds && /^[Ss]{2,}$/.test(rawSeconds) ? rawSeconds : 'ss';
    const separatorIndex = time.search(/[^HhMmSs]/);
    const separator = separatorIndex !== -1 ? time[separatorIndex]! : ':';

    return `${time}${separator}${seconds}`;
}

/**
 * Attaches a caret guard that clamps the selection of `element` to `[0, getMaxCaret()]` while
 * focused, attaching `document` listeners only while the element is focused or a pointer drag is active.
 *
 * Returns a teardown callback that detaches all event listeners.
 *
 * @internal
 */
export function kbqAttachDateTimeMaskCaretGuard(
    element: HTMLInputElement,
    getMaxCaret: () => number,
    isActive: () => boolean = () => true
): () => void {
    const doc = element.ownerDocument;
    let isPointerDown = false;
    let selectionListenerAttached = false;
    let pointerListenersAttached = false;

    const clampSelection = (): void => {
        if (!isActive() || activeElementOf(element) !== element) {
            return;
        }

        const start = element.selectionStart ?? 0;
        const end = element.selectionEnd ?? 0;
        const limit = Math.max(0, Math.min(getMaxCaret(), element.value.length));

        if (start > limit || end > limit) {
            kbqSetSelectionRange(element, Math.min(start, limit), Math.min(end, limit));
        }
    };

    const onSelectionChange = (): void => {
        if (activeElementOf(element) !== element || isPointerDown) {
            return;
        }

        clampSelection();
    };

    const attachSelectionListener = (): void => {
        if (selectionListenerAttached) {
            return;
        }

        selectionListenerAttached = true;
        doc.addEventListener('selectionchange', onSelectionChange, { passive: true });
    };

    const detachSelectionListener = (): void => {
        if (!selectionListenerAttached) {
            return;
        }

        selectionListenerAttached = false;
        doc.removeEventListener('selectionchange', onSelectionChange);
    };

    const attachPointerListeners = (): void => {
        if (pointerListenersAttached) {
            return;
        }

        pointerListenersAttached = true;
        doc.addEventListener('mouseup', resetPointerAndClamp, { passive: true });
        doc.addEventListener('pointercancel', resetPointerAndClamp, { passive: true });
    };

    const detachPointerListeners = (): void => {
        if (!pointerListenersAttached) {
            return;
        }

        pointerListenersAttached = false;
        doc.removeEventListener('mouseup', resetPointerAndClamp);
        doc.removeEventListener('pointercancel', resetPointerAndClamp);
    };

    const onFocus = (): void => {
        attachSelectionListener();
        clampSelection();
    };

    const onBlur = (): void => {
        isPointerDown = false;
        detachSelectionListener();
        detachPointerListeners();
    };

    const onPointerDown = (): void => {
        isPointerDown = true;
        attachPointerListeners();
    };

    const resetPointerAndClamp = (): void => {
        detachPointerListeners();

        if (!isPointerDown) {
            return;
        }

        isPointerDown = false;
        clampSelection();
    };

    const resetPointer = (): void => {
        isPointerDown = false;
        detachPointerListeners();
    };

    element.addEventListener('focus', onFocus, { passive: true });
    element.addEventListener('mousedown', onPointerDown, { passive: true });
    element.addEventListener('dragstart', resetPointer, { passive: true });
    element.addEventListener('blur', onBlur, { passive: true });

    if (activeElementOf(element) === element) {
        attachSelectionListener();
    }

    return () => {
        detachSelectionListener();
        detachPointerListeners();
        element.removeEventListener('focus', onFocus);
        element.removeEventListener('mousedown', onPointerDown);
        element.removeEventListener('dragstart', resetPointer);
        element.removeEventListener('blur', onBlur);
    };
}

/**
 * Host callbacks used by {@link KbqDateTimeMaskController}.
 *
 * @docs-private
 */
export interface KbqDateTimeMaskControllerOptions {
    readonly element: HTMLInputElement;
    readonly renderer: Renderer2;
    readonly ngZone: NgZone;
    readonly isFocused: () => boolean;
    readonly isReadOnly: () => boolean;
    readonly isDisabled: () => boolean;
    readonly setViewValue: (value: string) => void;
    readonly setSelection: (start: number, end: number) => void;
    readonly onInput: () => void;
    readonly onIncorrectInput: () => void;
    readonly restoreReadOnly: () => void;
    readonly defer: (work: () => void) => void;
    readonly runDeferred: () => void;
}

const MASK_FILLER_STYLE_ID = 'kbq-mask-filler-style';

/**
 * Positions the filler and hides the input ink for a host that did not load the form-field stylesheet
 * (a standalone picker, or one inside a shadow root). Mirrors `.kbq-mask-filler` in `input.scss`.
 */
function ensureMaskFillerStyles(root: Node): void {
    const parent = root instanceof Document ? root.head : root instanceof ShadowRoot ? root : null;

    if (!parent || parent.querySelector(`#${MASK_FILLER_STYLE_ID}`)) {
        return;
    }

    const style = parent.ownerDocument.createElement('style');

    style.id = MASK_FILLER_STYLE_ID;
    style.textContent = [
        '.kbq-mask-filler-host{position:relative}',
        '.kbq-mask-filler{position:absolute;box-sizing:border-box;overflow:hidden;white-space:pre;pointer-events:none;user-select:none}',
        '.kbq-mask-filler__shift{display:inline-block;white-space:pre}',
        '.kbq-mask-filler__value{color:var(--kbq-form-field-resolved-text,var(--kbq-foreground-contrast))}',
        '.kbq-mask-filler__tail{color:var(--kbq-form-field-resolved-placeholder,var(--kbq-foreground-contrast-tertiary))}',
        '.kbq-input.kbq-mask-filler-on{--kbq-mask-ink:transparent;color:transparent;-webkit-text-fill-color:transparent;caret-color:var(--kbq-form-field-resolved-text,var(--kbq-foreground-contrast))}'
    ].join('');
    parent.appendChild(style);
}

interface NativeFormGuard {
    readonly requestSubmit: (submitter?: HTMLElement) => void;
    readonly checkValidity: () => boolean;
    readonly reportValidity: () => boolean;
    readonly strip: Set<() => void>;
    readonly restore: Set<() => void>;
    readonly onSubmitterClick: (event: Event) => void;
}

const nativeFormGuards = new WeakMap<HTMLFormElement, NativeFormGuard>();

/**
 * Shares one guard per form so several masked pickers in a single form cooperate: every path that
 * reads values for submission or validation (`requestSubmit`, a submit-button click, `checkValidity`,
 * `reportValidity`) sees the clean value, not the focused template.
 */
function bindNativeFormGuard(form: HTMLFormElement, strip: () => void, restore: () => void): () => void {
    let guard = nativeFormGuards.get(form);

    if (!guard) {
        const requestSubmit = form.requestSubmit.bind(form);
        const checkValidity = form.checkValidity.bind(form);
        const reportValidity = form.reportValidity.bind(form);
        const runStrip = (): void => guard!.strip.forEach((run) => run());
        const runRestore = (): void => guard!.restore.forEach((run) => run());

        guard = {
            requestSubmit,
            checkValidity,
            reportValidity,
            strip: new Set(),
            restore: new Set(),
            onSubmitterClick: (event: Event) => {
                const control = (event.target as HTMLElement | null)?.closest?.('button, input');

                if (!control || (control as HTMLButtonElement).disabled) {
                    return;
                }

                const type = (control.getAttribute('type') || '').toLowerCase();
                const submits =
                    control.tagName === 'BUTTON'
                        ? type !== 'button' && type !== 'reset'
                        : type === 'submit' || type === 'image';

                if (!submits) {
                    return;
                }

                runStrip();

                // Validation runs as the click's default action, after this listener: restore on a timer.
                setTimeout(runRestore);
            }
        };

        form.requestSubmit = (submitter?: HTMLElement) => {
            runStrip();

            try {
                return requestSubmit(submitter);
            } finally {
                runRestore();
            }
        };

        form.checkValidity = () => {
            runStrip();

            try {
                return checkValidity();
            } finally {
                runRestore();
            }
        };

        form.reportValidity = () => {
            runStrip();

            try {
                return reportValidity();
            } finally {
                runRestore();
            }
        };

        form.addEventListener('click', guard.onSubmitterClick, true);

        nativeFormGuards.set(form, guard);
    }

    guard.strip.add(strip);
    guard.restore.add(restore);

    return () => {
        const current = nativeFormGuards.get(form);

        if (!current) {
            return;
        }

        current.strip.delete(strip);
        current.restore.delete(restore);

        if (current.strip.size === 0) {
            form.removeEventListener('click', current.onSubmitterClick, true);
            form.requestSubmit = current.requestSubmit;
            form.checkValidity = current.checkValidity;
            form.reportValidity = current.reportValidity;
            nativeFormGuards.delete(form);
        }
    };
}

/**
 * Shared controller encapsulating masked input handling, composition events, placeholder
 * visibility, and outside-Angular caret guarding for datepicker and timepicker directives.
 *
 * @docs-private
 */
export class KbqDateTimeMaskController {
    private isComposing = false;
    private filler: HTMLElement | null = null;
    private fillerShift: HTMLElement | null = null;
    private fillerValue: HTMLElement | null = null;
    private fillerTail: HTMLElement | null = null;
    private fillerObserver: ResizeObserver | null = null;
    private lastAccepted: { value: string; selection: readonly [number, number] } | null = null;
    private pendingNative: {
        value: string;
        selection: readonly [number, number];
        inputType: string;
        data: string | null;
    } | null = null;
    private readonly history: { value: string; selection: readonly [number, number] }[] = [];
    private readonly redoStack: { value: string; selection: readonly [number, number] }[] = [];
    private applyingHistory = false;
    private strippedForSubmit: string | null = null;
    private formTeardown: (() => void) | null = null;

    constructor(
        public mask: KbqDateTimeMask,
        private readonly options: KbqDateTimeMaskControllerOptions
    ) {}

    /** Attaches input, composition, and caret-guard listeners and returns a teardown callback. */
    attach(): () => void {
        const { element, renderer, ngZone, isFocused, isReadOnly, isDisabled } = this.options;
        const detachCaretGuard = ngZone.runOutsideAngular(() =>
            kbqAttachDateTimeMaskCaretGuard(
                element,
                () => this.mask.getCleanLength(element.value),
                () => isFocused() && !isReadOnly() && !isDisabled()
            )
        );
        const unlistenInput = renderer.listen(element, 'input', (event: Event) => this.handleNativeInput(event));
        const unlistenBeforeInput = renderer.listen(element, 'beforeinput', (event: Event) => {
            if (!isInputEvent(event)) {
                return;
            }

            this.pendingNative = {
                value: element.value,
                selection: [element.selectionStart ?? 0, element.selectionEnd ?? 0],
                inputType: event.inputType,
                data: event.data
            };
        });
        const unlistenCompositionStart = renderer.listen(element, 'compositionstart', () => {
            this.isComposing = true;
        });
        const unlistenCompositionEnd = renderer.listen(element, 'compositionend', (event: Event) => {
            this.isComposing = false;
            this.handleNativeInput(event);
        });
        const onScroll = (): void => this.syncFillerScroll();
        const unlistenScroll = renderer.listen(element, 'scroll', onScroll);
        const unlistenKeyDown = renderer.listen(element, 'keydown', (event: KeyboardEvent) =>
            this.onMaskKeyDown(event)
        );
        const unlistenEnter = renderer.listen(element, 'keydown', (event: KeyboardEvent) =>
            this.onEnterForNativeForm(event)
        );
        const unlistenEnterUp = renderer.listen(element, 'keyup', (event: KeyboardEvent) =>
            this.restoreAfterEnter(event)
        );
        const unlistenInvalid = renderer.listen(element, 'invalid', () => this.restoreStrippedTemplate());
        const unlistenFocus = renderer.listen(element, 'focus', () => this.bindNativeForm());

        return () => {
            detachCaretGuard();
            this.detachFiller();
            this.formTeardown?.();
            this.formTeardown = null;
            unlistenInput();
            unlistenBeforeInput();
            unlistenCompositionStart();
            unlistenCompositionEnd();
            unlistenScroll();
            unlistenKeyDown();
            unlistenEnter();
            unlistenEnterUp();
            unlistenInvalid();
            unlistenFocus();
        };
    }

    /** Returns whether a pressed key matches the mask separator, including full-width variants. */
    isSeparatorKey(key: string, separator: string): boolean {
        return toHalfWidth(key) === toHalfWidth(separator);
    }

    /** Reveals the trailing placeholder on focus and clamps the caret inside the clean prefix. */
    applyOnFocus(): void {
        const { element, isReadOnly, isDisabled, setViewValue, setSelection } = this.options;

        if (isReadOnly() || isDisabled()) {
            return;
        }

        const ascii = toHalfWidth(element.value);

        if (ascii !== element.value) {
            setViewValue(ascii);
        }

        const withPlaceholder = this.mask.applyPlaceholder(element.value);

        if (withPlaceholder !== element.value) {
            setViewValue(withPlaceholder);
        }

        const cleanLength = this.mask.getCleanLength(element.value);

        this.syncFiller();

        const start = element.selectionStart ?? 0;
        const end = element.selectionEnd ?? 0;

        if (cleanLength === 0) {
            setSelection(0, 0);
        } else if (start > cleanLength || end > cleanLength) {
            setSelection(Math.min(start, cleanLength), Math.min(end, cleanLength));
        }

        this.noteAccepted();
        this.bindNativeForm();
    }

    /** Removes any trailing template placeholder characters currently rendered in the input. */
    stripPlaceholder(): void {
        const { element, setViewValue } = this.options;
        const clean = this.mask.removePlaceholder(element.value);

        if (clean !== element.value) {
            setViewValue(clean);
        }

        this.syncFiller();
    }

    /**
     * Paints the typed prefix in the text color and the unfilled template in the placeholder color.
     * The input keeps the template in its value for editing; its ink is hidden while this filler shows.
     */
    syncFiller(): void {
        const { element, isReadOnly, isDisabled } = this.options;
        const clean = this.mask.removePlaceholder(element.value);
        const tail = element.value.slice(clean.length);
        const show = tail.length > 0 && !isReadOnly() && !isDisabled() && !this.isAutofilled(element);

        if (!show) {
            this.hideFiller();

            return;
        }

        this.ensureFiller();

        if (!this.filler || !this.fillerValue || !this.fillerTail) {
            return;
        }

        this.fillerValue.textContent = clean;
        this.fillerTail.textContent = tail;
        this.filler.hidden = false;
        this.placeFiller();
        element.classList.add('kbq-mask-filler-on');
    }

    private hideFiller(): void {
        if (this.filler) {
            this.filler.hidden = true;
        }

        this.options.element.classList.remove('kbq-mask-filler-on');
    }

    private ensureFiller(): void {
        if (this.filler) {
            return;
        }

        const { element, renderer } = this.options;
        const parent = element.parentElement;
        const view = element.ownerDocument.defaultView;

        if (!parent || !view) {
            return;
        }

        const filler = renderer.createElement('span') as HTMLElement;
        const shift = renderer.createElement('span') as HTMLElement;
        const value = renderer.createElement('span') as HTMLElement;
        const tail = renderer.createElement('span') as HTMLElement;

        renderer.addClass(filler, 'kbq-mask-filler');
        renderer.addClass(shift, 'kbq-mask-filler__shift');
        renderer.addClass(value, 'kbq-mask-filler__value');
        renderer.addClass(tail, 'kbq-mask-filler__tail');
        renderer.setAttribute(filler, 'aria-hidden', 'true');
        renderer.appendChild(shift, value);
        renderer.appendChild(shift, tail);
        renderer.appendChild(filler, shift);
        renderer.insertBefore(parent, filler, element);

        this.filler = filler;
        this.fillerShift = shift;
        this.fillerValue = value;
        this.fillerTail = tail;

        if (typeof element.getRootNode === 'function') {
            ensureMaskFillerStyles(element.getRootNode());
        }

        if (view.getComputedStyle(parent).position === 'static') {
            renderer.addClass(parent, 'kbq-mask-filler-host');
        }

        if (view.ResizeObserver) {
            this.fillerObserver = new view.ResizeObserver(() => this.placeFiller());
            this.fillerObserver.observe(element);
        }
    }

    private placeFiller(): void {
        const filler = this.filler;
        const { element } = this.options;
        const view = element.ownerDocument.defaultView;

        if (!filler || !view) {
            return;
        }

        const style = view.getComputedStyle(element);

        filler.style.left = `${element.offsetLeft}px`;
        filler.style.top = `${element.offsetTop}px`;
        filler.style.width = `${element.offsetWidth}px`;
        filler.style.height = `${element.offsetHeight}px`;
        filler.style.paddingTop = style.paddingTop;
        filler.style.paddingRight = style.paddingRight;
        filler.style.paddingBottom = style.paddingBottom;
        filler.style.paddingLeft = style.paddingLeft;
        // The caret is placed from the input's own advances. The shorthand `font` is empty when a
        // longhand is a custom property, so copy the ones that change glyph width, tabular digits included.
        filler.style.fontFamily = style.fontFamily;
        filler.style.fontSize = style.fontSize;
        filler.style.fontWeight = style.fontWeight;
        filler.style.fontStyle = style.fontStyle;
        filler.style.fontFeatureSettings = style.fontFeatureSettings;
        filler.style.letterSpacing = style.letterSpacing;
        filler.style.lineHeight = style.lineHeight;
        filler.style.textAlign = style.textAlign;
        this.syncFillerScroll();
    }

    /** Keeps the gray tail under the caret when the field scrolls the latest digits into view. */
    private syncFillerScroll(): void {
        if (!this.fillerShift) {
            return;
        }

        this.fillerShift.style.transform = `translateX(${-this.options.element.scrollLeft}px)`;
    }

    private detachFiller(): void {
        this.fillerObserver?.disconnect();
        this.fillerObserver = null;
        this.filler?.remove();
        this.filler = null;
        this.fillerShift = null;
        this.fillerValue = null;
        this.fillerTail = null;
        this.options.element.classList.remove('kbq-mask-filler-on');
    }

    private isAutofilled(element: HTMLInputElement): boolean {
        try {
            return element.matches(':is(:autofill, :-webkit-autofill)');
        } catch {
            return false;
        }
    }

    insertDigit(digit: string): void {
        const { element, isFocused } = this.options;
        const baseValue = element.value || (isFocused() ? this.mask.template : '');
        const result = this.mask.insertDigit(
            baseValue,
            [element.selectionStart ?? 0, element.selectionEnd ?? 0],
            digit
        );

        this.applyEdit(baseValue, result);
    }

    handleBackspace(): void {
        const { element, isFocused } = this.options;
        const baseValue = element.value || (isFocused() ? this.mask.template : '');
        const result = this.mask.deleteBackward(baseValue, [element.selectionStart ?? 0, element.selectionEnd ?? 0]);

        this.applyEdit(baseValue, result);
    }

    handleDelete(): void {
        const { element, isFocused } = this.options;
        const baseValue = element.value || (isFocused() ? this.mask.template : '');
        const result = this.mask.deleteForward(baseValue, [element.selectionStart ?? 0, element.selectionEnd ?? 0]);

        this.applyEdit(baseValue, result);
    }

    handleSeparator(): void {
        const { element, isFocused, setSelection } = this.options;
        const baseValue = element.value || (isFocused() ? this.mask.template : '');
        const result = this.mask.insertSeparator(baseValue, [element.selectionStart ?? 0, element.selectionEnd ?? 0]);

        if (result.rejected) {
            this.options.onIncorrectInput();

            return;
        }

        const nextSegment = this.mask.getSegmentAt(result.selection[0]);
        const applied =
            this.mask.isComplete(result.value) && nextSegment && result.selection[0] === nextSegment.start
                ? { ...result, selection: [nextSegment.start, nextSegment.end] as const }
                : result;

        this.applyEdit(baseValue, applied);
        setSelection(applied.selection[0], applied.selection[1]);
    }

    handleNativeInput(event: Event): void {
        const { element, isFocused, isReadOnly, restoreReadOnly, runDeferred } = this.options;

        if (isReadOnly()) {
            restoreReadOnly();

            return;
        }

        if (
            this.isComposing ||
            (isInputEvent(event) && (event.isComposing || event.inputType === 'insertCompositionText'))
        ) {
            return;
        }

        const isNativeInputEvent = (isInputEvent(event) && !!event.inputType) || event.type === 'compositionend';

        if (!isNativeInputEvent) {
            if (isFocused() && this.mask.isMaskedValue(element.value)) {
                const result = this.mask.normalizeInput(
                    element.value,
                    [element.selectionStart ?? 0, element.selectionEnd ?? 0],
                    true
                );

                this.applyEdit(element.value, result, false);
            }

            return;
        }

        runDeferred();

        const pending = this.pendingNative;

        this.pendingNative = null;

        if (pending && this.replayNativeEdit(pending)) {
            return;
        }

        const baseValue = pending?.value ?? this.lastAccepted?.value ?? element.value;
        const result = this.mask.normalizeInput(
            element.value,
            [element.selectionStart ?? 0, element.selectionEnd ?? 0],
            isFocused()
        );

        // A rejected complete value must not reach the picker parser: it would clamp `99:99` to `23:59`.
        if (result.rejected) {
            this.options.onIncorrectInput();
            this.restoreAccepted(baseValue, pending?.selection);

            return;
        }

        this.applyEdit(baseValue, result, false);
    }

    /** Writes an edit, records it for undo, and parses it. A selection-only result does neither. */
    private applyEdit(baseValue: string, result: KbqDateTimeMaskEditResult, notify = true): void {
        const { setViewValue, setSelection, onInput, onIncorrectInput, defer } = this.options;

        if (result.rejected) {
            onIncorrectInput();

            return;
        }

        const changed = result.cleanValue !== this.mask.removePlaceholder(baseValue);

        if (changed) {
            this.pushHistory();
        }

        setViewValue(result.value);
        setSelection(result.selection[0], result.selection[1]);

        if (changed) {
            this.noteAccepted();

            if (notify) {
                defer(onInput);
            } else {
                onInput();
            }
        }
    }

    /**
     * Applies the browser edit as the same overwrite or deletion a key would, using the value from
     * before the DOM mutation. Returns whether that edit was recognized.
     */
    private replayNativeEdit(pending: {
        value: string;
        selection: readonly [number, number];
        inputType: string;
        data: string | null;
    }): boolean {
        if (pending.inputType === 'historyUndo') {
            this.undo();

            return true;
        }

        if (pending.inputType === 'historyRedo') {
            this.redo();

            return true;
        }

        if (pending.inputType === 'insertText' && pending.data) {
            const digits = toHalfWidth(pending.data).replace(/\D/g, '');

            if (!digits || digits.length !== pending.data.length) {
                return false;
            }

            let value = pending.value;
            let selection = pending.selection;
            let rejected = false;

            for (const digit of digits) {
                const result = this.mask.insertDigit(value, selection, digit);

                if (result.rejected) {
                    rejected = true;
                    break;
                }

                value = result.value;
                selection = result.selection;
            }

            if (rejected) {
                this.options.onIncorrectInput();
                this.restoreAccepted(pending.value, pending.selection);

                return true;
            }

            this.applyEdit(pending.value, {
                value,
                cleanValue: this.mask.removePlaceholder(value),
                selection,
                rejected: false
            });

            return true;
        }

        if (pending.inputType === 'deleteContentBackward' || pending.inputType === 'deleteContentForward') {
            const result =
                pending.inputType === 'deleteContentBackward'
                    ? this.mask.deleteBackward(pending.value, pending.selection)
                    : this.mask.deleteForward(pending.value, pending.selection);

            this.applyEdit(pending.value, result);

            return true;
        }

        return false;
    }

    private restoreAccepted(value: string, selection?: readonly [number, number]): void {
        const accepted = this.lastAccepted;

        this.options.setViewValue(accepted?.value ?? value);

        if (this.options.isFocused()) {
            const range = accepted?.selection ?? selection ?? [0, 0];

            this.options.setSelection(range[0], range[1]);
        }
    }

    private noteAccepted(): void {
        const { element } = this.options;

        this.lastAccepted = {
            value: element.value,
            selection: [element.selectionStart ?? 0, element.selectionEnd ?? 0]
        };
    }

    private capture(): { value: string; selection: readonly [number, number] } {
        const { element } = this.options;

        return {
            value: element.value,
            selection: [element.selectionStart ?? 0, element.selectionEnd ?? 0]
        };
    }

    private pushHistory(): void {
        if (this.applyingHistory) {
            return;
        }

        const current = this.capture();
        const top = this.history[this.history.length - 1];

        if (top && top.value === current.value && top.selection[0] === current.selection[0]) {
            return;
        }

        this.history.push(current);

        if (this.history.length > 100) {
            this.history.shift();
        }

        this.redoStack.length = 0;
    }

    private onMaskKeyDown(event: KeyboardEvent): void {
        if (
            event.isComposing ||
            this.isComposing ||
            this.options.isReadOnly() ||
            this.options.isDisabled() ||
            (!event.ctrlKey && !event.metaKey)
        ) {
            return;
        }

        const key = event.key.toLowerCase();
        const undo = key === 'z' && !event.shiftKey;
        const redo = key === 'y' || (key === 'z' && event.shiftKey);

        if (!undo && !redo) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        if (undo) {
            this.undo();
        } else {
            this.redo();
        }
    }

    /** Drops the undo/redo stacks, e.g. after a programmatic write or when the field becomes read-only. */
    resetHistory(): void {
        this.history.length = 0;
        this.redoStack.length = 0;
    }

    private undo(): void {
        const previous = this.history.pop();

        if (!previous) {
            return;
        }

        this.redoStack.push(this.capture());
        this.restoreHistory(previous);
    }

    private redo(): void {
        const next = this.redoStack.pop();

        if (!next) {
            return;
        }

        this.history.push(this.capture());
        this.restoreHistory(next);
    }

    private restoreHistory(entry: { value: string; selection: readonly [number, number] }): void {
        this.applyingHistory = true;
        this.options.setViewValue(entry.value);
        this.options.setSelection(entry.selection[0], entry.selection[1]);
        this.noteAccepted();
        this.options.onInput();
        this.applyingHistory = false;
    }

    /**
     * Native `required` and `FormData` read the input value. The template lives there while focused,
     * so it is taken out before implicit submit and put back if the field stays focused.
     */
    private onEnterForNativeForm(event: KeyboardEvent): void {
        const { element } = this.options;

        if (event.key !== 'Enter' || event.isComposing || !element.form || this.strippedForSubmit !== null) {
            return;
        }

        this.strippedForSubmit = element.value;
        this.stripPlaceholder();
    }

    private restoreAfterEnter(event: KeyboardEvent): void {
        if (event.key !== 'Enter') {
            return;
        }

        this.restoreStrippedTemplate();
    }

    private restoreStrippedTemplate(): void {
        if (this.strippedForSubmit === null || !this.options.isFocused()) {
            this.strippedForSubmit = null;

            return;
        }

        this.options.setViewValue(this.strippedForSubmit);
        this.syncFiller();
        this.strippedForSubmit = null;
    }

    /** Rewrites a focused template out of `FormData` and out of a script-called `requestSubmit`. */
    private bindNativeForm(): void {
        if (this.formTeardown) {
            return;
        }

        const { element } = this.options;
        const form = element.form;

        if (!form) {
            return;
        }

        const onFormData = (event: FormDataEvent): void => {
            const name = element.name;

            if (!name) {
                return;
            }

            const raw = element.value;
            const clean = this.mask.removePlaceholder(raw);
            const values = event.formData.getAll(name);

            if (raw === clean || !values.includes(raw)) {
                return;
            }

            event.formData.delete(name);

            for (const value of values) {
                event.formData.append(name, value === raw ? clean : String(value));
            }
        };

        const nativeRequestSubmit = bindNativeFormGuard(
            form,
            () => {
                this.strippedForSubmit = element.value;
                this.stripPlaceholder();
            },
            () => this.restoreStrippedTemplate()
        );

        // `required` and range validation read the element directly: keep the template out of a
        // script-called `checkValidity`/`reportValidity` too, restoring it after the synchronous check.
        const nativeCheckValidity = element.checkValidity.bind(element);
        const nativeReportValidity = element.reportValidity.bind(element);

        element.checkValidity = () => {
            this.strippedForSubmit = element.value;
            this.stripPlaceholder();

            try {
                return nativeCheckValidity();
            } finally {
                this.restoreStrippedTemplate();
            }
        };

        element.reportValidity = () => {
            this.strippedForSubmit = element.value;
            this.stripPlaceholder();

            try {
                return nativeReportValidity();
            } finally {
                this.restoreStrippedTemplate();
            }
        };

        form.addEventListener('formdata', onFormData);

        this.formTeardown = () => {
            form.removeEventListener('formdata', onFormData);
            element.checkValidity = nativeCheckValidity;
            element.reportValidity = nativeReportValidity;
            nativeRequestSubmit();
        };
    }
}
