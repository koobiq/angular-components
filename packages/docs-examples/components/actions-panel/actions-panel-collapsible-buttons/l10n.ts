import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the actions-panel-collapsible-buttons example. */
export interface ExampleTranslation {
    open: string;
    responsible: string;
    /** Prefix of the selected records counter; the count follows after a space. */
    selected: string;
    actionInitiated: (action: string) => string;
    status: string;
    archive: string;
    more: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        open: 'открыть',
        responsible: 'Ответственный',
        selected: 'Выбрано:',
        actionInitiated: (action) => `Действие ${action} инициировано`,
        status: 'Статус',
        archive: 'Архив',
        more: 'Ещё'
    },
    default: {
        open: 'open',
        responsible: 'Responsible',
        selected: 'Selected:',
        actionInitiated: (action) => `Action initiated ${action}`,
        status: 'Status',
        archive: 'Archive',
        more: 'More'
    }
};
