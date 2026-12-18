import type { KbqCodeBlockLineSelection } from './types';

export const LINE_BREAK = /\r\n|\r|\n/g;

// A trailing line break belongs to the last row.
export function countLines(content: string): number {
    if (!content) return 0;

    const lines = content.split(LINE_BREAK);

    return lines.length > 1 && !lines[lines.length - 1] ? lines.length - 1 : lines.length;
}

export function isValidSelection(selection: KbqCodeBlockLineSelection, lineCount: number): boolean {
    return (
        Number.isInteger(selection.start) &&
        Number.isInteger(selection.end) &&
        selection.start >= 1 &&
        selection.start <= selection.end &&
        selection.end <= lineCount
    );
}
