/** Translations of one piece of example text: locale ids as keys, `default` as the fallback (English). */
export type Translations<T> = Record<string, T> & { default: T };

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
