import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    techniques: string;
    search: string;
    pasteIds: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        techniques: 'Техники MITRE ATT&CK',
        search: 'Найти технику',
        pasteIds: 'Вставьте скопированные идентификаторы'
    },
    default: {
        techniques: 'MITRE ATT&CK techniques',
        search: 'Find a technique',
        pasteIds: 'Paste the copied IDs'
    }
};
