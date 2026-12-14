import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    projectType: string;
    sourceCode: string;
    new: string;
    sbomFile: string;
    unavailable: string;
    deployedApp: string;
    default: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        projectType: 'Тип проекта',
        sourceCode: 'Исходный код',
        new: 'Новый',
        sbomFile: 'SBOM-файл',
        unavailable: 'Недоступен',
        deployedApp: 'Развернутое приложение',
        default: 'По умолчанию'
    },
    default: {
        projectType: 'Project type',
        sourceCode: 'Source code',
        new: 'New',
        sbomFile: 'SBOM file',
        unavailable: 'Unavailable',
        deployedApp: 'Deployed application',
        default: 'Default'
    }
};
