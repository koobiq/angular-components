import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the inline-edit-custom-control example. */
export interface ExampleTranslation {
    label: string;
    placeholder: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        label: 'Номер заявки',
        placeholder: 'Не указан'
    },
    default: {
        label: 'Ticket number',
        placeholder: 'Not specified'
    }
};
