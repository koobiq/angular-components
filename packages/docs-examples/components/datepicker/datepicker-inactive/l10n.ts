import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text shown by the datepicker examples. */
export interface ExampleTranslation {
    disabledEmptyField: string;
    disabledFilledField: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        disabledEmptyField: 'Отключённое пустое поле',
        disabledFilledField: 'Отключённое поле с данными'
    },
    default: {
        disabledEmptyField: 'Disabled empty field',
        disabledFilledField: 'Disabled field with data'
    }
};
