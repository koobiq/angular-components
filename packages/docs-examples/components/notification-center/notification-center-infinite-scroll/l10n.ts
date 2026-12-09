import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the notification-center-infinite-scroll example. */
export interface ExampleTranslation {
    appName: string;
    assets: string;
    issues: string;
    incidents: string;
    policies: string;
    security: string;
    notifications: string;
    systemMonitor: string;
    administrator: string;
    issueStatuses: { open: string; inProgress: string; complete: string; closed: string };
    securitySections: { identity: string; membersAndGuests: string; dataRetention: string };
    pageTitle: string;
    /** Title of the generated notification at the given 1-based position. */
    pageItemTitle: (position: number) => string;
    /** Caption of the generated notification: which page loaded it. */
    pageItemCaption: (page: number) => string;
    primaryAction: string;
    moreActions: string;
    emptyState: { image: string; title: string; text: string };
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        appName: 'Короткое название',
        assets: 'Активы',
        issues: 'Задачи',
        incidents: 'Инциденты',
        policies: 'Политики',
        security: 'Безопасность',
        notifications: 'Уведомления',
        systemMonitor: 'Мониторинг системы',
        administrator: 'Администратор',
        issueStatuses: { open: 'Открытые', inProgress: 'В работе', complete: 'Выполненные', closed: 'Закрытые' },
        securitySections: {
            identity: 'Идентификация',
            membersAndGuests: 'Участники и гости',
            dataRetention: 'Хранение данных'
        },
        pageTitle: 'Заголовок страницы',
        pageItemTitle: (position) => `Уведомление №${position}`,
        pageItemCaption: (page) => `Загружено со страницы ${page}`,
        primaryAction: 'Основное действие',
        moreActions: 'Другие действия',
        emptyState: { image: 'Пустое состояние', title: 'Нет объектов', text: 'Здесь пока нет добавленных объектов' }
    },
    default: {
        appName: 'Short App Name',
        assets: 'Assets',
        issues: 'Issues',
        incidents: 'Incidents',
        policies: 'Policies',
        security: 'Security',
        notifications: 'Notifications',
        systemMonitor: 'System Monitor',
        administrator: 'Administrator',
        issueStatuses: { open: 'Open', inProgress: 'In Progress', complete: 'Complete', closed: 'Closed' },
        securitySections: {
            identity: 'Identity',
            membersAndGuests: 'Members and guests',
            dataRetention: 'Data retention'
        },
        pageTitle: 'Page Title',
        pageItemTitle: (position) => `Notification #${position}`,
        pageItemCaption: (page) => `Loaded with page ${page}`,
        primaryAction: 'Primary Action',
        moreActions: 'More actions',
        emptyState: { image: 'Empty state', title: 'No items', text: 'No objects have been added here yet' }
    }
};
