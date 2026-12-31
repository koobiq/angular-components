import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the tabs-add-tab-vertical example. */
export interface ExampleTranslation {
    bruteforce: string;
    complexAttack: string;
    ddos: string;
    hipsAlert: string;
    longTab: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        bruteforce: 'Подбор пароля',
        complexAttack: 'Сложная атака',
        ddos: 'DDoS',
        hipsAlert: 'HIPS-алерт',
        longTab: 'Очень-очень-очень длинный заголовок новой вкладки'
    },
    default: {
        bruteforce: 'BruteForce',
        complexAttack: 'Complex Attack',
        ddos: 'DDoS',
        hipsAlert: 'HIPS alert',
        longTab: 'A very very very very long label of the new tab'
    }
};
