import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the inline-edit-preset-async example. */
export interface ExampleTranslation {
    label: string;
    taken: string;
    status: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        label: 'Имя',
        taken: 'Значение занято',
        status: 'Статус'
    },
    default: {
        label: 'Name',
        taken: 'This value is taken',
        status: 'Status'
    }
};
