import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    temperature: string;
    value: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    default: {
        temperature: 'Температура в комнате',
        value: 'Яркость экрана'
    },
    'en-US': {
        temperature: 'Room temperature',
        value: 'Screen brightness'
    }
};
