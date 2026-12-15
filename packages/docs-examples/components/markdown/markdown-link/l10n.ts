import type { Translations } from '@koobiq/docs-examples/i18n';

/** Markdown source of the examples, keyed by example. */
export interface ExampleTranslation {
    sizeLabel: string;
    useVisitedLabel: string;
    link: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        useVisitedLabel: 'Выделять посещённые ссылки',
        link: `[Ссылка](#)

[Атака \`brute-force\`](#) — это криптоаналитическая атака, которая теоретически может быть использована для попытки расшифровать любые зашифрованные данные (кроме данных, зашифрованных абсолютно стойким способом). Результаты проверки можно сохранить в [\`security-report.md\`](#security-report).`
    },
    default: {
        sizeLabel: 'Article size',
        useVisitedLabel: 'Highlight visited links',
        link: `[Link](#)

A [\`brute-force\` attack](#) is a cryptanalytic attack that can, in theory, be used to attempt to decrypt any encrypted data (except for data encrypted in an information-theoretically secure manner). Save the verification results in [\`security-report.md\`](#security-report).`
    }
};
