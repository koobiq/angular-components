import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    label: string;
    placeholder: string;
    searchPlaceholder: string;
    nothingFound: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        label: 'Узлы дерева',
        placeholder: 'Выберите узлы',
        searchPlaceholder: 'Поиск',
        nothingFound: 'Ничего не найдено'
    },
    default: {
        label: 'Tree nodes',
        placeholder: 'Select nodes',
        searchPlaceholder: 'Search',
        nothingFound: 'Nothing found'
    }
};
