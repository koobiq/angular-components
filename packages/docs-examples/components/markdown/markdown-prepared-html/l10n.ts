import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    sizeLabel: string;
    tableLabel: string;
    columns: string[];
    rows: string[][];
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        tableLabel: 'Состояние сервисов после обновления',
        columns: [
            'Сервис',
            'Версия',
            'Окружение',
            'Состояние',
            'Последняя проверка',
            'Ответственная команда',
            'Регион',
            'Следующее обновление'
        ],
        rows: [
            [
                'Каталог сотрудников',
                '21.3.0',
                'Рабочее',
                'Доступен',
                '11 декабря, 10:30',
                'Управление доступом',
                'Европа',
                '18 декабря, 02:00–03:00'
            ],
            [
                'Хранилище документов',
                '21.3.0',
                'Рабочее',
                'Доступно',
                '11 декабря, 10:32',
                'Совместная работа',
                'Азия',
                '18 декабря, 03:00–04:00'
            ],
            [
                'Сервис уведомлений',
                '21.2.4',
                'Тестовое',
                'Обновление запланировано',
                '11 декабря, 10:35',
                'Инфраструктура',
                'Европа',
                '12 декабря, 01:00–02:00'
            ]
        ]
    },
    default: {
        sizeLabel: 'Article size',
        tableLabel: 'Service status after the update',
        columns: [
            'Service',
            'Version',
            'Environment',
            'Status',
            'Last checked',
            'Responsible team',
            'Region',
            'Next update'
        ],
        rows: [
            [
                'Employee directory',
                '21.3.0',
                'Production',
                'Available',
                'December 11, 10:30',
                'Access management',
                'Europe',
                'December 18, 02:00–03:00'
            ],
            [
                'Document storage',
                '21.3.0',
                'Production',
                'Available',
                'December 11, 10:32',
                'Collaboration',
                'Asia',
                'December 18, 03:00–04:00'
            ],
            [
                'Notification service',
                '21.2.4',
                'Testing',
                'Update scheduled',
                'December 11, 10:35',
                'Infrastructure',
                'Europe',
                'December 12, 01:00–02:00'
            ]
        ]
    }
};
