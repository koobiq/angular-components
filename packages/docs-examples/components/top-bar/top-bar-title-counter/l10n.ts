import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text shown by the top-bar examples. */
export interface ExampleTranslation {
    dashboards: string;
    list: string;
    filter: string;
    createDashboard: string;
    more: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        dashboards: 'Дашборды',
        list: 'Список',
        filter: 'Фильтр',
        createDashboard: 'Создать дашборд',
        more: 'Ещё'
    },
    default: {
        dashboards: 'Dashboards',
        list: 'List',
        filter: 'Filter',
        createDashboard: 'Create dashboard',
        more: 'More'
    }
};
