/** Makes the displayed component independent of the site's localization files. */
export const docsLocalizeExampleSource = (source: string, translations: object): string => {
    if (!source.includes('injectTranslation(TRANSLATIONS)')) return source;

    const content = source
        .replace(/^import\s+[^;]+;\s*/gm, (statement) => {
            if (/from ['"](?:@koobiq\/docs-examples\/i18n|\.\/l10n)['"]/.test(statement)) return '';

            if (/from ['"]@angular\/core['"]/.test(statement) && !/\bsignal\b/.test(statement)) {
                return statement.replace(/^import\s*\{/, 'import { signal,');
            }

            return statement;
        })
        .replace('injectTranslation(TRANSLATIONS)', 'signal(EXAMPLE_TEXT)');
    const declaration = `const EXAMPLE_TEXT = ${JSON.stringify(translations, null, 4)};\n\n`;
    const insertion = content.indexOf('/**');

    return insertion >= 0
        ? content.slice(0, insertion) + declaration + content.slice(insertion)
        : declaration + content;
};
