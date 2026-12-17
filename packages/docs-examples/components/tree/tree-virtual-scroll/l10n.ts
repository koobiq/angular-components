import type { Translations } from '@koobiq/docs-examples/i18n';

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
