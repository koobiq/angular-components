import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the tree-select-custom-matcher example. */
export interface ExampleTranslation {
    selectNode: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        selectNode: 'Выберите узел'
    },
    default: {
        selectNode: 'Select a node'
    }
};
