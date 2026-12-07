import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    disabled: string;
    readonly: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    default: {
        disabled: 'Заблокировано',
        readonly: 'Только для чтения'
    },
    'en-US': {
        disabled: 'Disabled',
        readonly: 'Read-only'
    }
};
