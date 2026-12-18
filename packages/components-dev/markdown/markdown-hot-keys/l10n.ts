import type { Translations } from '@koobiq/docs-examples/i18n';

export interface DevHotKeysTranslation {
    article: string;
    wrappingLabel: string;
    tableLabel: string;
    table: string;
}

export const DEV_HOT_KEYS_TRANSLATIONS: Translations<DevHotKeysTranslation> = {
    'ru-RU': {
        wrappingLabel: 'Перенос сочетаний клавиш',
        tableLabel: 'Клавиши и сочетания в таблице',
        table: `| Клавиша или сочетание | Действие |
| --- | --- |
| <kbd class="kbq-markdown__hot-key-button">Enter</kbd> | Открыть выбранную запись |
| <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd>+<kbd class="kbq-markdown__hot-key-button">S</kbd></span> | Сохранить черновик |
| <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd>+<kbd class="kbq-markdown__hot-key-button">Shift</kbd>+<kbd class="kbq-markdown__hot-key-button">P</kbd></span> | Открыть окно предварительного просмотра |
| <kbd class="kbq-markdown__hot-key-button">Esc</kbd> | Закрыть окно предварительного просмотра |`,
        article: `Клавиша <kbd class="kbq-markdown__hot-key-button">Enter</kbd> открывает выбранную запись.

Сочетание <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd>+<kbd class="kbq-markdown__hot-key-button">S</kbd></span> сохраняет черновик. После сохранения вы можете продолжить работу с текстом.

Сочетание <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd>+<kbd class="kbq-markdown__hot-key-button">Shift</kbd>+<kbd class="kbq-markdown__hot-key-button">P</kbd></span> открывает окно предварительного просмотра. Клавиша <kbd class="kbq-markdown__hot-key-button">Esc</kbd> закрывает это окно.`
    },
    default: {
        wrappingLabel: 'Shortcuts on adjacent lines',
        tableLabel: 'Shortcuts in a table',
        table: `| Shortcut | Action |
| --- | --- |
| <kbd class="kbq-markdown__hot-key-button">Enter</kbd> | Open the selected record |
| <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd> <kbd class="kbq-markdown__hot-key-button">S</kbd></span> | Save the draft |
| <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd> <kbd class="kbq-markdown__hot-key-button">Shift</kbd> <kbd class="kbq-markdown__hot-key-button">P</kbd></span> | Open the preview |
| <kbd class="kbq-markdown__hot-key-button">Esc</kbd> | Close the preview |`,
        article: `Pressing <kbd class="kbq-markdown__hot-key-button">Enter</kbd> confirms the input, while <kbd class="kbq-markdown__hot-key-button">Esc</kbd> cancels the action.

While preparing an article, the author reviews the wording, adds examples, and checks interface element names. The <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd>+<kbd class="kbq-markdown__hot-key-button">S</kbd></span> shortcut saves the current draft without moving to the toolbar. Work can then continue from the same place: the author can expand the next paragraph, correct an image caption, or share the article with a colleague for review.

The <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd>+<kbd class="kbq-markdown__hot-key-button">Shift</kbd>+<kbd class="kbq-markdown__hot-key-button">P</kbd></span> shortcut opens the command list.`
    }
};
