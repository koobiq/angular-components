import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    article: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        article: `| Сервис | Версия | Окружение | Состояние | Сервер | Последняя проверка | Ответственная команда | Регион | Следующее обновление |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Каталог сотрудников | 21.3.0 | Рабочее | Доступен | directory.example.com | 11 декабря, 10:30 | Управление доступом | Европа | 18 декабря, 02:00–03:00 |
| Хранилище документов | 21.3.0 | Рабочее | Доступно | storage.example.com | 11 декабря, 10:32 | Совместная работа | Азия | 18 декабря, 03:00–04:00 |
| Сервис уведомлений | 21.2.4 | Тестовое | Обновление запланировано | notifications.example.com | 11 декабря, 10:35 | Инфраструктура | Европа | 12 декабря, 01:00–02:00 |

12 декабря команда инфраструктуры обновит сервис уведомлений в тестовом окружении и проверит, доходят ли сообщения до получателей. 18 декабря с 02:00 до 03:00 обновят каталог сотрудников, а с 03:00 до 04:00 — хранилище документов. Во время работ поиск по каталогу и загрузка файлов могут занять больше времени, чем обычно.`
    },
    default: {
        article: `| Service | Version | Environment | Status | Server | Last checked | Responsible team | Region | Next update |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Employee directory | 21.3.0 | Production | Available | directory.example.com | December 11, 10:30 | Access management | Europe | December 18, 02:00–03:00 |
| Document storage | 21.3.0 | Production | Available | storage.example.com | December 11, 10:32 | Collaboration | Asia | December 18, 03:00–04:00 |
| Notification service | 21.2.4 | Testing | Update scheduled | notifications.example.com | December 11, 10:35 | Infrastructure | Europe | December 12, 01:00–02:00 |

On December 12, the infrastructure team will update the notification service in the test environment and check that messages reach their recipients. On December 18, the employee directory will be updated from 02:00 to 03:00 and document storage from 03:00 to 04:00. Directory searches and file uploads may take longer than usual during the updates.`
    }
};
