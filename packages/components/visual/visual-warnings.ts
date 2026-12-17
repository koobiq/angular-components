/**
 * Dev-mode warning flags.
 *
 * @internal
 */
class KbqVisualWarnings {
    readonly names = new Set<string>();
    missingBasePath = false;
    readonly invalidColorSchemes = new Set<string>();

    reset(): void {
        this.names.clear();
        this.missingBasePath = false;
        this.invalidColorSchemes.clear();
    }
}

/** @internal */
export const kbqVisualWarnings = new KbqVisualWarnings();
