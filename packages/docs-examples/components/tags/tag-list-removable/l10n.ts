import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the tag-list-removable example. */
export interface ExampleTranslation {
    restore: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        restore: 'Восстановить'
    },
    default: {
        restore: 'Restore'
    }
};
