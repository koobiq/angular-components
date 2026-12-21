import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the tabs-tab-action example. */
export interface ExampleTranslation {
    reports: string;
    archive: string;
    more: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        reports: 'Отчёты',
        archive: 'Архив',
        more: 'Ещё'
    },
    default: {
        reports: 'Reports',
        archive: 'Archive',
        more: 'More'
    }
};
