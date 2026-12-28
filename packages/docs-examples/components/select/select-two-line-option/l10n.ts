import type { Translations } from '@koobiq/docs-examples/i18n';

export interface SelectTwoLineOption {
    id: string;
    label: string;
    caption: string;
}

/** Text of the select-two-line-option example. */
export interface ExampleTranslation {
    defaultLabel: string;
    options: SelectTwoLineOption[];
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        defaultLabel: 'По умолчанию',
        options: [
            {
                id: 'active-scanning',
                label: 'Активное сканирование',
                caption: 'Сетевая разведка'
            },
            {
                id: 'credential-dumping',
                label: 'Дамп учётных данных',
                caption:
                    'Попытка извлечения хешей паролей и токенов доступа из системной памяти, реестра операционной системы или кэша доменных учётных записей'
            },
            {
                id: 'command-line-scripts',
                label: 'Использование интерпретаторов командной строки и скрытых сценариев для несанкционированного выполнения кода',
                caption: 'Выполнение кода'
            },
            {
                id: 'privilege-escalation',
                label: 'Повышение привилегий',
                caption: 'Локальная эксплуатация уязвимостей и изменение прав доступа'
            },
            {
                id: 'lateral-movement',
                label: 'Попытка горизонтального перемещения по корпоративной сети с использованием скомпрометированных учётных записей',
                caption:
                    'Зафиксирована серия удалённых подключений по протоколам SMB, WinRM и RDP между рабочими станциями и серверами доменной инфраструктуры'
            },
            {
                id: 'remote-services',
                label: 'Удалённые службы',
                caption: 'Доступ по RDP и SSH'
            }
        ]
    },
    default: {
        defaultLabel: 'Default',
        options: [
            {
                id: 'active-scanning',
                label: 'Active scanning',
                caption: 'Network reconnaissance'
            },
            {
                id: 'lateral-movement',
                label: 'Attempted lateral movement across the corporate network using compromised domain credentials and remote sessions',
                caption:
                    'Multiple remote connections over SMB, WinRM, and RDP were detected between workstations and critical domain infrastructure servers'
            },
            {
                id: 'credential-dumping',
                label: 'Credential dumping',
                caption:
                    'Attempt to extract password hashes and access tokens from system memory, the operating system registry, or cached domain credentials'
            },
            {
                id: 'privilege-escalation',
                label: 'Privilege escalation',
                caption: 'Local vulnerability exploitation and permission changes'
            },
            {
                id: 'remote-services',
                label: 'Remote services',
                caption: 'Access via RDP and SSH'
            },
            {
                id: 'command-line-scripts',
                label: 'Use of command-line interpreters and obfuscated scripts for covert code execution on protected endpoints',
                caption: 'Code execution'
            }
        ]
    }
};
