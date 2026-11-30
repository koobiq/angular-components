import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the inline-edit-menu example. */
export interface ExampleTranslation {
    placeholder: string;
    style: string;
    founded: string;
    actions: string;
    reset: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        placeholder: 'Плейсхолдер',
        style: 'Стиль',
        founded: 'Основана',
        actions: 'Действия',
        reset: 'Сбросить к значению по умолчанию'
    },
    default: {
        placeholder: 'Placeholder',
        style: 'Style',
        founded: 'Founded',
        actions: 'Actions',
        reset: 'Reset to default value'
    }
};
