import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    description: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        description: 'Функция `readingTime` оценивает время чтения статьи в минутах по количеству слов.'
    },
    default: {
        description:
            'The `readingTime` function estimates how many minutes it takes to read an article based on its word count.'
    }
};
