import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the popover-safe-area example. */
export interface ExampleTranslation {
    items: { label: string; text: string }[];
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        items: [
            { label: 'Уведомления', text: 'Новых уведомлений нет' },
            { label: 'Настройки', text: 'Здесь можно изменить настройки' },
            { label: 'Профиль', text: 'Вы вошли как администратор' }
        ]
    },
    default: {
        items: [
            { label: 'Notifications', text: 'No new notifications' },
            { label: 'Settings', text: 'Change the settings here' },
            { label: 'Profile', text: 'You are signed in as an administrator' }
        ]
    }
};
