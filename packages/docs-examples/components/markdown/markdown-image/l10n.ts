import type { Translations } from '@koobiq/docs-examples/i18n';

/** Markdown source of the examples, keyed by example. */
export interface ExampleTranslation {
    sizeLabel: string;
    image: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        image: `![С подписью](https://koobiq.io/assets/images/markdown/markdown-image.png)
*Подпись*`
    },
    default: {
        sizeLabel: 'Article size',
        image: `![With caption text](https://koobiq.io/assets/images/markdown/markdown-image.png)
*Caption*`
    }
};
