import type { Translations } from '@koobiq/docs-examples/i18n';

/** Action of a dropdown in the navbar-vertical-safe-area example. */
export interface ExampleAction {
    title: string;
    /** Items of the nested dropdown opened from this action. */
    children?: string[];
}

/** Text of the navbar-vertical-safe-area example. */
export interface ExampleTranslation {
    appName: string;
    items: { title: string; icon: string; actions: ExampleAction[] }[];
    newTask: string;
    profile: string;
    /** Placeholder text of the page next to the vertical navbar. */
    pageText: string[];
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        appName: 'Название приложения',
        items: [
            {
                title: 'Задачи',
                icon: 'kbq-list_16',
                actions: [
                    { title: 'Открытые' },
                    { title: 'В работе', children: ['Мои задачи', 'Задачи команды'] },
                    { title: 'Выполненные' }
                ]
            },
            {
                title: 'Проекты',
                icon: 'kbq-folder_16',
                actions: [
                    { title: 'Активные', children: ['Мои проекты', 'Все проекты'] },
                    { title: 'Архив' }
                ]
            },
            {
                title: 'Отчёты',
                icon: 'kbq-chart-bar-vertical_16',
                actions: [
                    { title: 'Недельный' },
                    { title: 'Месячный', children: ['По проектам', 'По сотрудникам'] },
                    { title: 'Годовой' }
                ]
            },
            {
                title: 'Справка',
                icon: 'kbq-circle-question_16',
                actions: [
                    { title: 'Документация' },
                    { title: 'Горячие клавиши', children: ['Редактор', 'Навигация'] }
                ]
            }
        ],
        newTask: 'Новая задача',
        profile: 'Профиль',
        pageText: [
            'Наведите указатель на пункт меню, чтобы открыть выпадающий список, а затем — на пункт с вложенным списком. Пока указатель движется к списку в безопасном треугольнике, он остается открытым, даже если указатель проходит через соседние пункты.',
            'Список закрывается, если указатель вышел из безопасного треугольника, не дойдя до него, или покинул сам список.'
        ]
    },
    default: {
        appName: 'App name',
        items: [
            {
                title: 'Tasks',
                icon: 'kbq-list_16',
                actions: [
                    { title: 'Open' },
                    { title: 'In progress', children: ['My tasks', 'Team tasks'] },
                    { title: 'Done' }
                ]
            },
            {
                title: 'Projects',
                icon: 'kbq-folder_16',
                actions: [
                    { title: 'Active', children: ['My projects', 'All projects'] },
                    { title: 'Archive' }
                ]
            },
            {
                title: 'Reports',
                icon: 'kbq-chart-bar-vertical_16',
                actions: [
                    { title: 'Weekly' },
                    { title: 'Monthly', children: ['By project', 'By employee'] },
                    { title: 'Yearly' }
                ]
            },
            {
                title: 'Help',
                icon: 'kbq-circle-question_16',
                actions: [
                    { title: 'Documentation' },
                    { title: 'Keyboard shortcuts', children: ['Editor', 'Navigation'] }
                ]
            }
        ],
        newTask: 'New task',
        profile: 'Profile',
        pageText: [
            'Hover over a menu item to open its dropdown, then hover over an item with a nested list. While the pointer moves towards the list inside the Safe Triangle, it stays open even if the pointer crosses neighboring items.',
            'The list closes if the pointer leaves the Safe Triangle without reaching it or leaves the list itself.'
        ]
    }
};
