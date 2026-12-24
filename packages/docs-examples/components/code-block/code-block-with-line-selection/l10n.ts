import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    noSelection: string;
    selectedLines: (start: number, end: number) => string;
    reset: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        noSelection: 'Строки не выбраны',
        selectedLines: (start, end) => (start === end ? `Выбрана строка ${start}` : `Выбраны строки ${start}–${end}`),
        reset: 'Сбросить'
    },
    default: {
        noSelection: 'No lines selected',
        selectedLines: (start, end) => (start === end ? `Line ${start} selected` : `Lines ${start}–${end} selected`),
        reset: 'Reset'
    }
};
