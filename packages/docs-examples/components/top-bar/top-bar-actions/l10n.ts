import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text shown by the top-bar examples. */
export interface ExampleTranslation {
    actions: string;
    reload: string;
    search: string;
    list: string;
    filter: string;
    action: string;
    primaryAction: string;
    more: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        actions: 'Действия',
        reload: 'Обновить',
        search: 'Поиск',
        list: 'Список',
        filter: 'Фильтр',
        action: 'Действие',
        primaryAction: 'Основное действие',
        more: 'Ещё'
    },
    default: {
        actions: 'Actions',
        reload: 'Reload',
        search: 'Search',
        list: 'List',
        filter: 'Filter',
        action: 'Action',
        primaryAction: 'Primary action',
        more: 'More'
    }
};
