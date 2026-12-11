import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the navbar-safe-area example. */
export interface ExampleTranslation {
    items: { title: string; actions: string[] }[];
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        items: [
            { title: 'Задачи', actions: ['Открытые', 'В работе', 'Выполненные'] },
            { title: 'Проекты', actions: ['Активные', 'Архив'] },
            { title: 'Отчёты', actions: ['Недельный', 'Месячный', 'Годовой'] },
            { title: 'Справка', actions: ['Документация', 'Горячие клавиши'] }
        ]
    },
    default: {
        items: [
            { title: 'Tasks', actions: ['Open', 'In progress', 'Done'] },
            { title: 'Projects', actions: ['Active', 'Archive'] },
            { title: 'Reports', actions: ['Weekly', 'Monthly', 'Yearly'] },
            { title: 'Help', actions: ['Documentation', 'Keyboard shortcuts'] }
        ]
    }
};
