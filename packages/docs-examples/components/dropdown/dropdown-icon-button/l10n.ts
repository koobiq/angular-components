import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the dropdown-icon-button example. */
export interface ExampleTranslation {
    openMenu: string;
    edit: string;
    copy: string;
    delete: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        openMenu: 'Открыть меню',
        edit: 'Редактировать',
        copy: 'Копировать',
        delete: 'Удалить'
    },
    default: {
        openMenu: 'Open menu',
        edit: 'Edit',
        copy: 'Copy',
        delete: 'Delete'
    }
};
