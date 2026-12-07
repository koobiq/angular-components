import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text shown by the datepicker readonly example. */
export interface ExampleTranslation {
    reactive: string;
    readonly: string;
    templateDriven: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        reactive: 'Реактивная форма',
        readonly: 'Только для чтения',
        templateDriven: 'Template-driven форма'
    },
    default: {
        reactive: 'Reactive form',
        readonly: 'Read-only',
        templateDriven: 'Template-driven form'
    }
};
