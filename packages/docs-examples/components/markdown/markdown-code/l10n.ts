import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the markdown-code example. */
export interface ExampleTranslation {
    sizeLabel: string;
    code: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        code: 'Команда `npm install marked` устанавливает пакет `marked`. Компонент получает текст статьи через `markdownText`. По умолчанию действует `size="normal"`. При `size="big"` текст становится крупнее.'
    },
    default: {
        sizeLabel: 'Article size',
        code: 'The `npm install marked` command installs the `marked` package. The component receives the article through `markdownText`. The default size is `size="normal"`. The `size="big"` option increases the text size.'
    }
};
