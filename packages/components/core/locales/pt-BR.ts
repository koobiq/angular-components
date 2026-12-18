import type { KbqLocaleStringsData } from './types';

export const ptBRLocaleData = {
    a11y: {
        close: 'Fechar',
        save: 'Salvar',
        saving: 'Salvando',
        saveFailed: 'Não foi possível salvar',
        cancel: 'Cancelar',
        edit: 'Editar',
        removeAll: 'Remover tudo',
        remove: 'Remover',
        breadcrumbs: 'Trilha de navegação',
        expandBreadcrumbs: 'Mostrar itens ocultos',
        previousMonth: 'Mês anterior',
        currentDate: 'Data atual',
        nextMonth: 'Próximo mês',
        month: 'Mês',
        year: 'Ano',
        clear: 'Apagar',
        showPassword: 'Mostrar a senha',
        hidePassword: 'Ocultar a senha',
        resizeColumns: 'Redimensionar colunas',
        resizePanels: 'Redimensionar painéis',
        toastRegion: 'Notificações',
        optionActions: 'Ações',
        progressBar: 'Progresso',
        slider: 'Valor',
        sliderStart: 'Limite inferior',
        sliderEnd: 'Limite superior',
        date: 'Data',
        time: 'Hora',
        search: 'Buscar'
    },
    select: {
        hiddenItemsText: '+{{ number }}',
        selectAll: 'Selecionar tudo'
    },
    datepicker: {
        placeholder: 'dd/mm/yyyy'
    },
    timepicker: {
        placeholder: {
            full: 'hh:mm:ss',
            short: 'hh:mm'
        }
    },
    fileUpload: {
        a11y: {
            fileAdded: '{{ fileName }} adicionado',
            fileRemoved: '{{ fileName }} removido',
            filesNotAdded: 'Alguns arquivos não foram adicionados'
        },
        single: {
            captionText: 'Arrastar o arquivo aqui ou {{ browseLink }}',
            captionTextOnlyFolder: 'Arrastar o arquivo aqui ou {{ browseLinkFolder }}',
            captionTextWithFolder: 'Arrastar o arquivo aqui ou {{ browseLink }} ou {{ browseLinkFolderMixed }}',
            browseLink: 'escolher',
            browseLinkFolder: 'pasta',
            browseLinkFolderMixed: 'pasta',
            remove: 'Remover'
        },
        multiple: {
            captionText: 'Arrastar aqui ou {{ browseLink }}',
            captionTextOnlyFolder: 'Arrastar aqui ou {{ browseLinkFolder }}',
            captionTextWithFolder: 'Arrastar aqui ou {{ browseLink }} ou {{ browseLinkFolderMixed }}',
            captionTextWhenSelected: 'Arrastar mais arquivos aqui ou {{ browseLink }}',
            captionTextForCompactSize: 'Arrastar arquivos ou {{ browseLink }}',
            browseLink: 'escolher',
            browseLinkFolder: 'pasta',
            browseLinkFolderMixed: 'pasta',
            title: 'Carregar arquivos',
            remove: 'Remover'
        }
    },
    codeBlock: {
        copyLinkText: 'Copiar link',
        selectLineText: 'Selecionar linha {{ line }}',
        lineText: 'Linha {{ start }}',
        linesText: 'Linhas {{ start }}–{{ end }}',
        clearSelectionText: 'Limpar seleção',
        selectionHiddenText: 'Parte da seleção está oculta',
        lineNavigationHint:
            'As setas movem o foco, Shift estende a seleção e Enter copia o link. Escape retorna à rolagem.',
        scrollHint: 'Use as setas para rolar o código.',
        lineNavigationStartHint: 'As setas rolam o código. Enter ativa a navegação por linhas; Escape retorna à rolagem.',
        manualCopyText: 'Copie o texto selecionado com Ctrl+C ou Command+C',
        closeText: 'Fechar',

        softWrapOnTooltip: 'Ativar quebra de linha',
        softWrapOffTooltip: 'Desativar quebra de linha',
        downloadTooltip: 'Baixar',
        copiedTooltip: '✓ Copiado',
        copyTooltip: 'Copiar',
        viewAllText: 'Mostrar todos',
        viewLessText: 'Mostrar menos',
        openExternalSystemTooltip: 'Abrir em sistema externo'
    },
    timezone: {
        searchPlaceholder: 'Cidade ou fuso horário',
        otherCountriesLabel: 'Outros países'
    },
    actionsPanel: {
        closeTooltip: 'Desmarcar'
    },
    filterBar: {
        reset: {
            buttonName: 'Reconfigurar'
        },
        search: {
            tooltip: 'Buscar',
            placeholder: 'Buscar'
        },
        filters: {
            defaultName: 'Filtros',
            saveNewFilterTooltip: 'Salve o filtro novo',
            searchPlaceholder: 'Buscar',
            searchEmptyResult: 'Nada encontrado',
            saveAsNewFilter: 'Salve o filtro novo',
            saveChangesHeader: 'Novo nome',
            saveChangesButton: 'Salve as mudanças',
            saveAsNewHeader: 'Novo filtro',
            saveAsNewButton: 'Salve como novo',
            change: 'Renomear',
            resetChanges: 'Reconfigurar',
            remove: 'Deletar',
            errorHint: 'O filtro não pôde ser salvo. Tente de novo ou entre em contato com o administrador.',
            saveButton: 'Salvar',
            cancelButton: 'Cancelar',
            actionsTooltip: 'Ações do filtro'
        },
        add: {
            tooltip: 'Adicionar filtros',
            addedAnnouncement: 'Filtro {{ name }} adicionado'
        },
        refresher: {
            refresh: 'Atualizar',
            settings: 'Configurações de atualização'
        },
        pipe: {
            clearButtonTooltip: 'Apagar',
            removeButtonTooltip: 'Deletar',
            applyButton: 'Aplicar',
            emptySearchResult: 'Nada encontrado',
            selectAll: 'Selecionar todos',
            noOptions: 'Sem opções'
        },
        datePipe: {
            customPeriod: 'Selecionar período',
            customPeriodFrom: 'de',
            customPeriodTo: 'até',
            customPeriodErrorHint: 'O período não pode começar depois de quando acaba',
            customPeriodMinIntervalErrorHint: 'O período não pode ser menor que {{ value }}',
            customPeriodMaxIntervalErrorHint: 'O período não pode ser maior que {{ value }}',
            backToPeriodSelection: 'Voltar'
        }
    },
    clampedText: {
        openText: 'Expandir',
        closeText: 'Recolher',
        showMoreText: 'Mostrar mais {exceededItemCount}',
        moreText: 'mais',
        showMoreTextCompact: '{exceededItemCount} mais'
    },
    navbar: {
        toggle: {
            expand: 'Expandir',
            collapse: 'Colapso'
        },
        more: 'Mais'
    },
    searchExpandable: {
        tooltip: 'Pesquisar',
        placeholder: 'Pesquisar'
    },
    appSwitcher: {
        searchPlaceholder: 'Pesquisar',
        searchEmptyResult: 'Nada encontrado',
        sitesHeader: 'Outros sites',
        clearSearch: 'Limpar a pesquisa'
    },
    username: {
        siteLabel: 'site'
    },
    popoverConfirm: {
        confirmText: 'Tem certeza de que deseja continuar?',
        confirmButtonText: 'Sim'
    },
    timeRange: {
        title: {
            placeholder: 'Selecione o período'
        },
        editor: {
            from: 'de',
            to: 'até',
            apply: 'Aplicar',
            cancel: 'Cancelar',
            rangeLabel: 'Período',
            outOfBoundsError: 'Período permitido: {{ value }}',
            allTime: 'por todo o tempo',
            currentQuarter: 'pelo trimestre atual',
            currentYear: 'pelo ano atual',
            allTimeOption: 'Todo o tempo',
            currentQuarterOption: 'Trimestre atual',
            currentYearOption: 'Ano atual'
        },
        durationTemplate: {
            title: {
                SEPARATOR: ' e ',
                LAST_PART_SEPARATOR: '',
                YEARS: `{years, plural,
                one {# ano}
                other {últimos # anos}
            }`,
                MONTHS: `{months, plural,
                one {último mês}
                other {últimos # meses}
            }`,
                WEEKS: `{weeks, plural,
                one {última semana}
                other {últimas # semanas}
            }`,
                DAYS: `{days, plural,
                one {último dia}
                other {últimos # dias}
            }`,
                HOURS: `{hours, plural,
                one {última hora}
                other {últimas # horas}
            }`,
                MINUTES: `{minutes, plural,
                one {último minuto}
                other {últimos # minutos}
            }`,
                SECONDS: `{seconds, plural,
                one {último segundo}
                other {últimos # segundos}
            }`,
                YEARS_FRACTION: `{years} anos`,
                MONTHS_FRACTION: `{months} meses`
            },
            option: {
                SEPARATOR: ' e ',
                LAST_PART_SEPARATOR: '',
                YEARS: `{years, plural,
                one {Último ano}
                other {Últimos # anos}
            }`,
                MONTHS: `{months, plural,
                one {Último mês}
                other {Últimos # meses}
            }`,
                WEEKS: `{weeks, plural,
                one {Última semana}
                other {Últimas # semanas}
            }`,
                DAYS: `{days, plural,
                one {Último dia}
                other {Últimos # dias}
            }`,
                HOURS: `{hours, plural,
                one {Última hora}
                other {Últimas # horas}
            }`,
                MINUTES: `{minutes, plural,
                one {Último minuto}
                other {Últimos # minutos}
            }`,
                SECONDS: `{seconds, plural,
                one {Último segundo}
                other {Últimos # segundos}
            }`,
                YEARS_FRACTION: `{years} anos`,
                MONTHS_FRACTION: `{months} meses`
            }
        }
    },
    notificationCenter: {
        notifications: 'Notificações',
        remove: 'Remover',
        removeAll: 'Remover tudo',
        doNotDisturb: 'Não perturbe',
        showPopUpNotifications: 'Mostrar notificações pop-up',
        noNotifications: 'Sem notificações',
        failedToLoadNotifications: 'Falha ao carregar notificações',
        repeat: 'Repetir',
        loadingMore: 'Carregando mais notificações',
        unread: 'Não lida'
    }
} satisfies KbqLocaleStringsData;
