/** Translations of one piece of example text: locale ids as keys, `default` as the fallback (English). */
export type Translations<T> = Record<string, T> & { default: T };

export interface ExampleTranslation {
    searchPlaceholder: string;
    treeAriaLabel: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        searchPlaceholder: 'Поиск по 10 000 узлам',
        treeAriaLabel: 'Виртуализированное дерево'
    },
    default: {
        searchPlaceholder: 'Search 10,000 nodes',
        treeAriaLabel: 'Virtualized tree'
    }
};
