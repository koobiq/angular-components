import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    sizeLabel: string;
    article: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        article: `Перед публикацией проверь версии сервисов. Текст и крайние ячейки таблицы сохраняют отступ от границ панели, а область прокрутки занимает всю её ширину.

| Сервис | Версия | Окружение | Состояние | Ответственный | Артефакт |
| --- | --- | --- | --- | --- | --- |
| Каталог сотрудников | 21.3.0 | Рабочее | Доступен | Команда платформы | employee-directory-21.3.0.zip |
| Хранилище документов | 21.3.0 | Рабочее | Обновление запланировано | Команда документов | document-storage-21.3.0.zip |
| Сервис уведомлений | 21.2.4 | Тестовое | Проверяется | Команда коммуникаций | notification-service-21.2.4.zip |

После проверки сохрани отчёт. Этот абзац показывает обычную границу текста.`
    },
    default: {
        sizeLabel: 'Article size',
        article: `Check service versions before publishing. The text and the table's outer cells retain the panel gutters, while the scrolling area spans the panel's full width.

| Service | Version | Environment | Status | Owner | Artifact |
| --- | --- | --- | --- | --- | --- |
| Employee directory | 21.3.0 | Production | Available | Platform team | employee-directory-21.3.0.zip |
| Document storage | 21.3.0 | Production | Update scheduled | Documents team | document-storage-21.3.0.zip |
| Notification service | 21.2.4 | Testing | Under review | Communications team | notification-service-21.2.4.zip |

Save the report after the review. This paragraph shows the regular text boundary.`
    }
};
