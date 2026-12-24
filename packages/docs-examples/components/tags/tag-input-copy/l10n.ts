import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    protocols: string;
    addProtocol: string;
    pasteProtocols: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        protocols: 'Протоколы безопасности',
        addProtocol: 'Добавить протокол',
        pasteProtocols: 'Вставьте скопированные протоколы'
    },
    default: {
        protocols: 'Security protocols',
        addProtocol: 'Add a protocol',
        pasteProtocols: 'Paste the copied protocols'
    }
};
