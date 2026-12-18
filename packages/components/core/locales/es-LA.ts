import type { KbqLocaleStringsData } from './types';

export const esLALocaleData = {
    a11y: {
        close: 'Cerrar',
        save: 'Guardar',
        saving: 'Guardando',
        saveFailed: 'No se pudo guardar',
        cancel: 'Cancelar',
        edit: 'Editar',
        removeAll: 'Eliminar todo',
        remove: 'Eliminar',
        breadcrumbs: 'Ruta de navegación',
        expandBreadcrumbs: 'Mostrar elementos ocultos',
        previousMonth: 'Mes anterior',
        currentDate: 'Fecha actual',
        nextMonth: 'Mes siguiente',
        month: 'Mes',
        year: 'Año',
        clear: 'Borrar',
        showPassword: 'Mostrar la contraseña',
        hidePassword: 'Ocultar la contraseña',
        resizeColumns: 'Redimensionar columnas',
        resizePanels: 'Redimensionar paneles',
        toastRegion: 'Notificaciones',
        optionActions: 'Acciones',
        progressBar: 'Progreso',
        slider: 'Valor',
        sliderStart: 'Límite inferior',
        sliderEnd: 'Límite superior',
        date: 'Fecha',
        time: 'Hora',
        search: 'Búsqueda'
    },
    select: {
        hiddenItemsText: '+{{ number }}',
        selectAll: 'Seleccionar todo'
    },
    datepicker: {
        placeholder: 'dd/mm/aaaa'
    },
    timepicker: {
        placeholder: {
            full: 'hh:mm:ss',
            short: 'hh:mm'
        }
    },
    fileUpload: {
        a11y: {
            fileAdded: '{{ fileName }} agregado',
            fileRemoved: '{{ fileName }} eliminado',
            filesNotAdded: 'Algunos archivos no se agregaron'
        },
        single: {
            captionText: 'Arrastre el archivo aquí o {{ browseLink }}',
            captionTextOnlyFolder: 'Arrastre el archivo aquí o {{ browseLinkFolder }}',
            captionTextWithFolder: 'Arrastre el archivo aquí o {{ browseLink }} o {{ browseLinkFolderMixed }}',
            browseLink: 'elija',
            browseLinkFolder: 'carpeta',
            browseLinkFolderMixed: 'carpeta',
            remove: 'Eliminar'
        },
        multiple: {
            captionText: 'Arrastre aquí o {{ browseLink }}',
            captionTextOnlyFolder: 'Arrastre aquí o {{ browseLinkFolder }}',
            captionTextWithFolder: 'Arrastre aquí o {{ browseLink }} o {{ browseLinkFolderMixed }}',
            captionTextWhenSelected: 'Arrastre más archivos aquí o {{ browseLink }}',
            captionTextForCompactSize: 'Arrastre archivos o {{ browseLink }}',
            browseLink: 'elija',
            browseLinkFolder: 'carpeta',
            browseLinkFolderMixed: 'carpeta',
            title: 'Cargue los archivos',
            remove: 'Eliminar'
        }
    },
    codeBlock: {
        copyLinkText: 'Copiar enlace',
        selectLineText: 'Seleccionar línea {{ line }}',
        lineText: 'Línea {{ start }}',
        linesText: 'Líneas {{ start }}–{{ end }}',
        clearSelectionText: 'Borrar selección',
        selectionHiddenText: 'Parte de la selección está oculta',
        lineNavigationHint:
            'Las flechas mueven el foco, Shift amplía la selección y Enter copia el enlace. Escape vuelve al desplazamiento.',
        scrollHint: 'Use las flechas para desplazar el código.',
        lineNavigationStartHint: 'Las flechas desplazan el código. Enter activa la navegación por líneas; Escape vuelve al desplazamiento.',
        manualCopyText: 'Copie el texto seleccionado con Ctrl+C o Command+C',
        closeText: 'Cerrar',

        softWrapOnTooltip: 'Activar el ajuste de texto',
        softWrapOffTooltip: 'Desactivar el ajuste de texto',
        downloadTooltip: 'Descargar',
        copiedTooltip: '✓ Copiado',
        copyTooltip: 'Copiar',
        viewAllText: 'Mostrar todo',
        viewLessText: 'Mostrar menos',
        openExternalSystemTooltip: 'Abrir en el sistema externo'
    },
    timezone: {
        searchPlaceholder: 'Ciudad o zona horaria',
        otherCountriesLabel: 'Otros países'
    },
    actionsPanel: {
        closeTooltip: 'Desmarque'
    },
    filterBar: {
        reset: {
            buttonName: 'Restablecer'
        },
        search: {
            tooltip: 'Búsqueda',
            placeholder: 'Búsqueda'
        },
        filters: {
            defaultName: 'Filtros',
            saveNewFilterTooltip: 'Guardar el filtro nuevo',
            searchPlaceholder: 'Búsqueda',
            searchEmptyResult: 'No se encontró nada',
            saveAsNewFilter: 'Guardar como filtro nuevo',
            saveChangesHeader: 'Nuevo nombre',
            saveChangesButton: 'Guardar cambios',
            saveAsNewHeader: 'Nuevo filtro',
            saveAsNewButton: 'Guardar como nuevo',
            change: 'Renombrar',
            resetChanges: 'Restablecer',
            remove: 'Eliminar',
            errorHint: 'No se pudo guardar el filtro. Intente de nuevo o comuníquese con el administrador.',
            saveButton: 'Guardar',
            cancelButton: 'Cancelar',
            actionsTooltip: 'Acciones de filtro'
        },
        add: {
            tooltip: 'Agregar filtro',
            addedAnnouncement: 'Filtro {{ name }} agregado'
        },
        refresher: {
            refresh: 'Actualizar',
            settings: 'Configuración de actualización'
        },
        pipe: {
            clearButtonTooltip: 'Borrar',
            removeButtonTooltip: 'Eliminar',
            applyButton: 'Aplicar',
            emptySearchResult: 'No se encontró nada',
            selectAll: 'Seleccionar todo',
            noOptions: 'Sin opciones'
        },
        datePipe: {
            customPeriod: 'Personalizar período',
            customPeriodFrom: 'desde',
            customPeriodTo: 'hasta',
            customPeriodErrorHint: 'El inicio del período no puede estar después del fin',
            customPeriodMinIntervalErrorHint: 'El período no puede ser más corto que {{ value }}',
            customPeriodMaxIntervalErrorHint: 'El período no puede ser más largo que {{ value }}',
            backToPeriodSelection: 'Atrás'
        }
    },
    clampedText: {
        openText: 'Expandir',
        closeText: 'Contraer',
        showMoreText: 'Mostrar {exceededItemCount} más',
        moreText: 'más',
        showMoreTextCompact: '{exceededItemCount} más'
    },
    navbar: {
        toggle: {
            expand: 'Expandir',
            collapse: 'Colapsar'
        },
        more: 'Más'
    },
    searchExpandable: {
        tooltip: 'Búsqueda',
        placeholder: 'Búsqueda'
    },
    appSwitcher: {
        searchPlaceholder: 'Búsqueda',
        searchEmptyResult: 'No se encontró nada',
        sitesHeader: 'Otros sitios',
        clearSearch: 'Borrar la búsqueda'
    },
    username: {
        siteLabel: 'sitio'
    },
    popoverConfirm: {
        confirmText: '¿Está seguro de que desea continuar?',
        confirmButtonText: 'Sí'
    },
    timeRange: {
        title: {
            placeholder: 'Seleccione el período'
        },
        editor: {
            from: 'de',
            to: 'a',
            apply: 'Aplicar',
            cancel: 'Cancelar',
            rangeLabel: 'Período',
            outOfBoundsError: 'Período permitido: {{ value }}',
            allTime: 'por todo el tiempo',
            currentQuarter: 'por el trimestre actual',
            currentYear: 'por el año actual',
            allTimeOption: 'Todo el tiempo',
            currentQuarterOption: 'Trimestre actual',
            currentYearOption: 'Año actual'
        },
        durationTemplate: {
            title: {
                SEPARATOR: ', ',
                LAST_PART_SEPARATOR: '',
                YEARS: `{years, plural,
                one {# año}
                other {últimos # años}
            }`,
                MONTHS: `{months, plural,
                one {último mes}
                other {últimos # meses}
            }`,
                WEEKS: `{weeks, plural,
                one {última semana}
                other {últimas # semanas}
            }`,
                DAYS: `{days, plural,
                one {último día}
                other {últimos # días}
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
                YEARS_FRACTION: `{years} años`,
                MONTHS_FRACTION: `{months} meses`
            },
            option: {
                SEPARATOR: ', ',
                LAST_PART_SEPARATOR: '',
                YEARS: `{years, plural,
                one {Último año}
                other {Últimos # años}
            }`,
                MONTHS: `{months, plural,
                one {Último mes}
                other {Últimos # meses}
            }`,
                WEEKS: `{weeks, plural,
                one {Última semana}
                other {Últimas # semanas}
            }`,
                DAYS: `{days, plural,
                one {Último día}
                other {Últimos # días}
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
                YEARS_FRACTION: `{years} años`,
                MONTHS_FRACTION: `{months} meses`
            }
        }
    },
    notificationCenter: {
        notifications: 'Notificaciones',
        remove: 'Eliminar',
        removeAll: 'Eliminar todo',
        doNotDisturb: 'No molestar',
        showPopUpNotifications: 'Mostrar notificaciones emergentes',
        noNotifications: 'Sin notificaciones',
        failedToLoadNotifications: 'Error al cargar las notificaciones',
        repeat: 'Repetir',
        loadingMore: 'Cargando más notificaciones',
        unread: 'No leído'
    }
} satisfies KbqLocaleStringsData;
