import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the tabs-tab-action example. */
export interface ExampleTranslation {
    bruteforce: string;
    hipsAlert: string;
    idsAlert: string;
    spamAttack: string;
    miscellaneous: string;
    actions: string;
    rename: string;
    close: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        bruteforce: 'Подбор пароля',
        hipsAlert: 'HIPS-алерт',
        idsAlert: 'IDS-алерт',
        spamAttack: 'Спам-атака',
        miscellaneous: 'Разное',
        actions: 'Действия',
        rename: 'Переименовать',
        close: 'Закрыть'
    },
    default: {
        bruteforce: 'Bruteforce',
        hipsAlert: 'HIPS Alert',
        idsAlert: 'IDS Alert',
        spamAttack: 'Spam Attack',
        miscellaneous: 'Miscellaneous',
        actions: 'Actions',
        rename: 'Rename',
        close: 'Close'
    }
};
