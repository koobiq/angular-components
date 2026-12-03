import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the tag-autocomplete-editable example. */
export interface ExampleTranslation {
    save: string;
    remove: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        save: 'Сохранить',
        remove: 'Удалить'
    },
    default: {
        save: 'Save',
        remove: 'Remove'
    }
};
