import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    sizeLabel: string;
    article: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        article: `В таблице указаны версии сервисов и состояние обновления. Область прокрутки занимает всю ширину панели.

| Сервис | Версия | Окружение | Состояние | Ответственный | Артефакт |
| --- | --- | --- | --- | --- | --- |
| Каталог сотрудников | 21.3.0 | Рабочее | Доступен | Команда платформы | employee-directory-21.3.0.zip |
| Хранилище документов | 21.3.0 | Рабочее | Обновление запланировано | Команда документов | document-storage-21.3.0.zip |
| Сервис уведомлений | 21.2.4 | Тестовое | Проверяется | Команда коммуникаций | notification-service-21.2.4.zip |

У текста над таблицей и под ней одинаковые отступы от краев панели.`
    },
    default: {
        sizeLabel: 'Article size',
        article: `The table lists service versions and update status. The scroll area spans the full width of the panel.

| Service | Version | Environment | Status | Owner | Artifact |
| --- | --- | --- | --- | --- | --- |
| Employee directory | 21.3.0 | Production | Available | Platform team | employee-directory-21.3.0.zip |
| Document storage | 21.3.0 | Production | Update scheduled | Documents team | document-storage-21.3.0.zip |
| Notification service | 21.2.4 | Testing | Under review | Communications team | notification-service-21.2.4.zip |

The text above and below the table has the same inset from the panel edges.`
    }
};
