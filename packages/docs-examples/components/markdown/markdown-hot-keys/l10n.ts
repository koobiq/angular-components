import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    sizeLabel: string;
    article: string;
    wrappingLabel: string;
    wrapping: string;
    tableLabel: string;
    table: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        wrappingLabel: 'Сочетания в соседних строках',
        wrapping: `Открой <kbd class="kbq-markdown__hot-key-button">Enter</kbd>, закрой <kbd class="kbq-markdown__hot-key-button">Esc</kbd>, сохрани <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd> <kbd class="kbq-markdown__hot-key-button">S</kbd></span>, продолжи <kbd class="kbq-markdown__hot-key-button">Tab</kbd>. Повтори <kbd class="kbq-markdown__hot-key-button">Enter</kbd>, отмени <kbd class="kbq-markdown__hot-key-button">Esc</kbd>, сохрани <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd> <kbd class="kbq-markdown__hot-key-button">S</kbd></span>.`,
        tableLabel: 'Сочетания в таблице',
        table: `| Сочетание | Действие |
| --- | --- |
| <kbd class="kbq-markdown__hot-key-button">Enter</kbd> | Открыть выбранную запись |
| <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd> <kbd class="kbq-markdown__hot-key-button">S</kbd></span> | Сохранить черновик |
| <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd> <kbd class="kbq-markdown__hot-key-button">Shift</kbd> <kbd class="kbq-markdown__hot-key-button">P</kbd></span> | Открыть предпросмотр |
| <kbd class="kbq-markdown__hot-key-button">Esc</kbd> | Закрыть предпросмотр |`,
        article: `Клавиша <kbd class="kbq-markdown__hot-key-button">Enter</kbd> подтверждает ввод, а <kbd class="kbq-markdown__hot-key-button">Esc</kbd> отменяет действие.

Во время подготовки статьи текст проходит несколько проверок: автор уточняет формулировки, добавляет примеры и сверяет названия элементов интерфейса. Сочетание <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd>+<kbd class="kbq-markdown__hot-key-button">S</kbd></span> сохраняет текущую версию черновика без перехода к панели инструментов. После сохранения работа продолжается с того же места: можно дополнить следующий абзац, исправить подпись к изображению или передать материал коллеге для проверки.

Сочетание <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd>+<kbd class="kbq-markdown__hot-key-button">Shift</kbd>+<kbd class="kbq-markdown__hot-key-button">P</kbd></span> открывает список команд.`
    },
    default: {
        sizeLabel: 'Article size',
        wrappingLabel: 'Shortcuts on adjacent lines',
        wrapping: `Open with <kbd class="kbq-markdown__hot-key-button">Enter</kbd>, close with <kbd class="kbq-markdown__hot-key-button">Esc</kbd>, save with <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd> <kbd class="kbq-markdown__hot-key-button">S</kbd></span>, continue with <kbd class="kbq-markdown__hot-key-button">Tab</kbd>. Repeat <kbd class="kbq-markdown__hot-key-button">Enter</kbd>, cancel with <kbd class="kbq-markdown__hot-key-button">Esc</kbd>, save with <span class="kbq-markdown__hot-key"><kbd class="kbq-markdown__hot-key-button">Ctrl</kbd> <kbd class="kbq-markdown__hot-key-button">S</kbd></span>.`,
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
