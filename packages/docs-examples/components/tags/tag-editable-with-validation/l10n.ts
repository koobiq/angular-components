import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the tag-editable-with-validation example. */
export interface ExampleTranslation {
    save: string;
    remove: string;
    restore: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        save: 'Сохранить',
        remove: 'Удалить',
        restore: 'Восстановить'
    },
    default: {
        save: 'Save',
        remove: 'Remove',
        restore: 'Restore'
    }
};
