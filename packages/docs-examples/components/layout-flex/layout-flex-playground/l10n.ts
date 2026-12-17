import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    direction: string;
    main: string;
    cross: string;
    gap: string;
    padding: string;
    margin: string;
    wrap: string;
    addItem: string;
    removeLastItem: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        direction: 'Направление',
        main: 'Основная ось',
        cross: 'Поперечная ось',
        gap: 'Расстояние между элементами',
        padding: 'Внутренний отступ',
        margin: 'Внешний отступ',
        wrap: 'Перенос строк',
        addItem: 'Добавить элемент',
        removeLastItem: 'Удалить последний элемент'
    },
    default: {
        direction: 'Direction',
        main: 'Main axis',
        cross: 'Cross axis',
        gap: 'Gap',
        padding: 'Padding',
        margin: 'Margin',
        wrap: 'Wrap items',
        addItem: 'Add item',
        removeLastItem: 'Remove last item'
    }
};
