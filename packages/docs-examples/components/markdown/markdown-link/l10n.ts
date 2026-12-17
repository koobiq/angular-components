import type { Translations } from '@koobiq/docs-examples/i18n';

/** Markdown source of the examples, keyed by example. */
export interface ExampleTranslation {
    sizeLabel: string;
    link: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        link: `##### Что такое [полный перебор](#brute-force)

[Атака \`brute-force\`](#) — это попытка подобрать пароль полным перебором. Сведения о таких попытках собраны в [отчете](#report). Его можно сохранить в файле [\`security-report.md\`](#security-report).`
    },
    default: {
        sizeLabel: 'Article size',
        link: `##### What is a [brute-force attack](#brute-force)

A [\`brute-force\` attack](#) is an attempt to guess a password by trying every possible combination. The [report](#report) lists these attempts and can be saved as [\`security-report.md\`](#security-report).`
    }
};
