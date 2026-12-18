import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    protocols: string;
    newTag: string;
    hint: (available: string, warnings: string) => string;
    invalidTags: (tags: string) => string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        protocols: 'Протоколы безопасности',
        newTag: 'Добавить протокол',
        hint: (available, warnings) => `Доступные протоколы: ${available}. Принимаются с предупреждением: ${warnings}.`,
        invalidTags: (tags) => `Протоколы вне списка: ${tags}`
    },
    default: {
        protocols: 'Security protocols',
        newTag: 'Add a protocol',
        hint: (available, warnings) => `Available protocols: ${available}. Accepted with a warning: ${warnings}.`,
        invalidTags: (tags) => `Unlisted protocols: ${tags}`
    }
};
