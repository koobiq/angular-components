import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the markdown-code example. */
export interface ExampleTranslation {
    sizeLabel: string;
    code: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        code: 'Для обработки Markdown установите пакет `marked` командой `npm install marked`. Передайте статью через `markdownText` и выберите вариант `size="normal"`. Для увеличенного текста используйте `size="big"`.'
    },
    default: {
        sizeLabel: 'Article size',
        code: 'To render Markdown, install the `marked` package with `npm install marked`. Pass the article through `markdownText` and choose `size="normal"`. Use `size="big"` for larger text.'
    }
};
