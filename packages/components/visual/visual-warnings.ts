/** Dev-mode warning flags. Process-wide on purpose; tests call `resetKbqVisualWarnings`. */
export const kbqVisualWarnings = {
    names: new Set<string>(),
    missingBasePath: false,
    invalidColorSchemes: new Set<string>()
};

/** Clears the once-per-process warning flags. Tests only. */
export const resetKbqVisualWarnings = (): void => {
    kbqVisualWarnings.names.clear();
    kbqVisualWarnings.missingBasePath = false;
    kbqVisualWarnings.invalidColorSchemes.clear();
};
