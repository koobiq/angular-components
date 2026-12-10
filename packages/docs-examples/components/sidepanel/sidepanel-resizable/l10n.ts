import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the sidepanel-resizable example. */
export interface ExampleTranslation {
    open: string;
    position: string;
    sidepanel: string;
    body: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        open: 'Открыть',
        position: 'Позиция',
        sidepanel: 'Панель',
        body: 'Перетаскивание внутреннего края меняет ширину. Двойной щелчок возвращает исходный размер.'
    },
    default: {
        open: 'Open',
        position: 'Position',
        sidepanel: 'Sidepanel',
        body: 'Dragging the inner edge changes the width. A double-click restores the original size.'
    }
};
