import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the navbar-vertical-safe-area example. */
export interface ExampleTranslation {
    items: { title: string; icon: string; actions: string[] }[];
    /** Placeholder text of the page next to the vertical navbar. */
    pageText: string[];
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        items: [
            { title: 'Задачи', icon: 'kbq-list_16', actions: ['Открытые', 'В работе', 'Выполненные'] },
            { title: 'Проекты', icon: 'kbq-folder_16', actions: ['Активные', 'Архив'] },
            { title: 'Отчёты', icon: 'kbq-chart-bar-vertical_16', actions: ['Недельный', 'Месячный', 'Годовой'] },
            { title: 'Справка', icon: 'kbq-circle-question_16', actions: ['Документация', 'Горячие клавиши'] }
        ],
        pageText: [
            'Наведите указатель на пункт меню, чтобы открыть выпадающий список. Пока указатель движется к списку в безопасном треугольнике, он остаётся открытым, даже если указатель проходит через соседние пункты.',
            'Список закрывается, если указатель вышел из безопасного треугольника, не дойдя до него, или покинул сам список.'
        ]
    },
    default: {
        items: [
            { title: 'Tasks', icon: 'kbq-list_16', actions: ['Open', 'In progress', 'Done'] },
            { title: 'Projects', icon: 'kbq-folder_16', actions: ['Active', 'Archive'] },
            { title: 'Reports', icon: 'kbq-chart-bar-vertical_16', actions: ['Weekly', 'Monthly', 'Yearly'] },
            { title: 'Help', icon: 'kbq-circle-question_16', actions: ['Documentation', 'Keyboard shortcuts'] }
        ],
        pageText: [
            'Hover over a menu item to open its dropdown. While the pointer moves towards the dropdown inside the Safe Triangle, it stays open even if the pointer crosses neighboring items.',
            'The dropdown closes if the pointer leaves the Safe Triangle without reaching it or leaves the dropdown itself.'
        ]
    }
};
