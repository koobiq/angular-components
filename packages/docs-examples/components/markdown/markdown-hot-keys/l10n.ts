import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    sizeLabel: string;
    article: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        article: `Клавиша <kbd class="kbq-markdown__hot-key-button">Tab</kbd> переводит фокус на следующее поле. Сочетание <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd>+<kbd class="kbq-markdown__hot-key-button">S</kbd></span> сохраняет черновик, а <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd>+<kbd class="kbq-markdown__hot-key-button">Shift</kbd>+<kbd class="kbq-markdown__hot-key-button">P</kbd></span> открывает окно предварительного просмотра.`
    },
    default: {
        sizeLabel: 'Article size',
        article: `<kbd class="kbq-markdown__hot-key-button">Tab</kbd> moves focus to the next field. <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd>+<kbd class="kbq-markdown__hot-key-button">S</kbd></span> saves the draft, and <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd>+<kbd class="kbq-markdown__hot-key-button">Shift</kbd>+<kbd class="kbq-markdown__hot-key-button">P</kbd></span> opens the preview.`
    }
};
