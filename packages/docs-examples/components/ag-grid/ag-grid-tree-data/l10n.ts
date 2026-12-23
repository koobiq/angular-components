import {
    KBQ_AG_GRID_COLUMN_MENU_LABELS_EN,
    KBQ_AG_GRID_COLUMN_MENU_LABELS_RU,
    KBQ_AG_GRID_SETTINGS_MENU_LABELS_EN,
    KBQ_AG_GRID_SETTINGS_MENU_LABELS_RU,
    type KbqAgGridColumnMenuLabels,
    type KbqAgGridSettingsMenuLabels
} from '@koobiq/ag-grid-angular-theme';
import type { Translations } from '@koobiq/docs-examples/i18n';
import { EXAMPLE_INCIDENT_HEADERS, type ExampleIncidentHeaders } from '../incident-headers';

export interface ExampleTranslation {
    headers: ExampleIncidentHeaders;
    columnMenu: KbqAgGridColumnMenuLabels;
    settingsMenu: KbqAgGridSettingsMenuLabels;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        headers: EXAMPLE_INCIDENT_HEADERS['ru-RU'],
        columnMenu: KBQ_AG_GRID_COLUMN_MENU_LABELS_RU,
        settingsMenu: KBQ_AG_GRID_SETTINGS_MENU_LABELS_RU
    },
    default: {
        headers: EXAMPLE_INCIDENT_HEADERS.default,
        columnMenu: KBQ_AG_GRID_COLUMN_MENU_LABELS_EN,
        settingsMenu: KBQ_AG_GRID_SETTINGS_MENU_LABELS_EN
    }
};
