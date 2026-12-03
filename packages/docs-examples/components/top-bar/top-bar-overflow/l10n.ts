import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the top-bar-overflow example. */
export interface ExampleTranslation {
    page: string;
    description: string;
    status: string;
    additionalInformation: string;
    badge: string;
    search: string;
    list: string;
    filter: string;
    addObject: string;
    button: string;
    more: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        page: 'Страница',
        description: 'Описание',
        status: 'Статус',
        additionalInformation: 'Дополнительная информация',
        badge: 'Бейдж',
        search: 'Поиск',
        list: 'Список',
        filter: 'Фильтр',
        addObject: 'Добавить объект',
        button: 'Кнопка',
        more: 'Ещё'
    },
    default: {
        page: 'Page',
        description: 'Description',
        status: 'Status',
        additionalInformation: 'Additional Information',
        badge: 'Badge',
        search: 'Search',
        list: 'List',
        filter: 'Filter',
        addObject: 'Add object',
        button: 'Button',
        more: 'More'
    }
};
