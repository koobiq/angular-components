import type { KbqLocaleStringsData } from './types';

export const tkTMLocaleData = {
    a11y: {
        close: 'Ýap',
        save: 'Ýazdyr',
        saving: 'Ýazdyrylýar',
        saveFailed: 'Ýazdyryp bolmady',
        cancel: 'Ýatyr',
        edit: 'Üýtget',
        removeAll: 'Ählisini aýyr',
        remove: 'Aýyr',
        breadcrumbs: 'Nawigasiýa ýoly',
        expandBreadcrumbs: 'Gizlenen elementleri görkez',
        previousMonth: 'Öňki aý',
        currentDate: 'Şu günki sene',
        nextMonth: 'Indiki aý',
        month: 'Aý',
        year: 'Ýyl',
        clear: 'Arassala',
        showPassword: 'Paroly görkez',
        hidePassword: 'Paroly gizle',
        resizeColumns: 'Sütünleriň giňligini üýtget',
        resizePanels: 'Panelleriň ölçegini üýtget',
        toastRegion: 'Bildirişler',
        optionActions: 'Hereketler',
        progressBar: 'Ösüş',
        slider: 'Baha',
        sliderStart: 'Aşaky çäk',
        sliderEnd: 'Ýokarky çäk',
        date: 'Sene',
        time: 'Wagt',
        search: 'Gözleg'
    },
    select: {
        hiddenItemsText: '+{{ number }}',
        selectAll: 'Ählisini saýla'
    },
    datepicker: {
        placeholder: 'gg.aa.ýý.',
        dateInput: 'gg.aa.ýý.'
    },
    timepicker: {
        placeholder: {
            full: 'ss:mm:seksek',
            short: 'ss:mm'
        }
    },
    fileUpload: {
        a11y: {
            fileAdded: '{{ fileName }} goşuldy',
            fileRemoved: '{{ fileName }} pozuldy',
            filesNotAdded: 'Käbir faýllar goşulmady'
        },
        single: {
            captionText: 'Faýly geçiriň ýa-da {{ browseLink }}',
            captionTextOnlyFolder: 'Faýly geçiriň ýa-da {{ browseLinkFolder }}',
            captionTextWithFolder: 'Faýly geçiriň ýa-da {{ browseLink }} ýa-da {{ browseLinkFolderMixed }}',
            browseLink: 'saýlaň',
            browseLinkFolder: 'bukja',
            browseLinkFolderMixed: 'bukja',
            remove: 'Aýyr'
        },
        multiple: {
            captionText: 'Şu ýere geçiriň ýa-da {{ browseLink }}',
            captionTextOnlyFolder: 'Şu ýere geçiriň ýa-da {{ browseLinkFolder }}',
            captionTextWithFolder: 'Şu ýere geçiriň ýa-da {{ browseLink }} ýa-da {{ browseLinkFolderMixed }}',
            captionTextWhenSelected: 'Ýene geçiriň ýa-da {{ browseLink }}',
            captionTextForCompactSize: 'Faýllary geçiriň ýa-da {{ browseLink }}',
            browseLink: 'saýlaň',
            browseLinkFolder: 'bukja',
            browseLinkFolderMixed: 'bukja',
            title: 'Faýl ýükläň',
            remove: 'Aýyr'
        }
    },
    codeBlock: {
        copyLinkText: 'Salgyny göçürmek',
        selectLineText: '{{ line }} setiri saýlamak',
        lineText: 'Setir {{ start }}',
        linesText: 'Setirler {{ start }}–{{ end }}',
        clearSelectionText: 'Saýlawy aýyrmak',
        selectionHiddenText: 'Saýlawyň bir bölegi gizlenen',
        lineNavigationHint: 'Oklar fokusy geçirýär, Shift saýlawy giňeldýär, Enter salgyny göçürýär. Esc aýlamaga gaýtarýar.',
        scrollHint: 'Kody aýlamak üçin oklary ulanyň.',
        lineNavigationStartHint: 'Oklar kody aýlaýar. Enter setirler boýunça geçmegi işjeňleşdirýär; Esc aýlamaga gaýtarýar.',
        manualCopyText: 'Saýlanan teksti Ctrl+C ýa-da Command+C bilen göçüriň',
        closeText: 'Ýapmak',

        softWrapOnTooltip: 'Sözler boýunça geçirmäni işjeňleşdirmek',
        softWrapOffTooltip: 'Sözler boýunça geçirmäni öçürmek',
        downloadTooltip: 'Ýüklemek',
        copiedTooltip: '✓ Göçürildi',
        copyTooltip: 'Göçürmek',
        viewAllText: 'Hemmesini görkezmek',
        viewLessText: 'Ýygyrmak',
        openExternalSystemTooltip: 'Daşarky ulgamda açmak'
    },
    timezone: {
        searchPlaceholder: 'Şäher ýa-da sagat guşagy',
        otherCountriesLabel: 'Beýleki ýurtlar'
    },
    actionsPanel: {
        closeTooltip: 'Saýlawy ýatyr'
    },
    filterBar: {
        reset: {
            buttonName: 'Täzeden düz'
        },
        search: {
            tooltip: 'Gözleg',
            placeholder: 'Gözleg'
        },
        filters: {
            defaultName: 'Filtrler',
            saveNewFilterTooltip: 'Täze filtri ýazdyr',
            searchPlaceholder: 'Gözleg',
            searchEmptyResult: 'Hiç zat tapylmady',
            saveAsNewFilter: 'Täze filtr hökmünde ýazdyr',
            saveChangesHeader: 'Täze at',
            saveChangesButton: 'Üýtgetmeleri ýazdyr',
            saveAsNewHeader: 'Täze filtr',
            saveAsNewButton: 'Täze hökmünde ýazdyr',
            change: 'Adyny üýtget',
            resetChanges: 'Täzeden düz',
            remove: 'Poz',
            errorHint: 'Filtri ýazdyryp bolmady. Täzeden synanyň ýa-da administratora ýüz tutuň.',
            saveButton: 'Ýazdyr',
            cancelButton: 'Ýatyr',
            actionsTooltip: 'Filtr amallary'
        },
        add: {
            tooltip: 'Filtr goş',
            addedAnnouncement: '{{ name }} filtri goşuldy'
        },
        refresher: {
            refresh: 'Täzele',
            settings: 'Täzeleme sazlamalary'
        },
        pipe: {
            clearButtonTooltip: 'Arassala',
            removeButtonTooltip: 'Ýokla',
            applyButton: 'Ulan',
            emptySearchResult: 'Hiç zat tapylmady',
            selectAll: 'Ählisini saýla',
            noOptions: 'Wariant ýok'
        },
        datePipe: {
            customPeriod: 'Laýyk döwür',
            customPeriodFrom: 'başy',
            customPeriodTo: 'soňy',
            customPeriodErrorHint: 'Döwür gutarýan wagtyndan soň başlap bilmeýär',
            customPeriodMinIntervalErrorHint: 'Döwür azyndan {{ value }} bolmaly',
            customPeriodMaxIntervalErrorHint: 'Döwür köpi bilen {{ value }} bolmaly',
            backToPeriodSelection: 'Yzyna'
        }
    },
    clampedText: {
        openText: 'Giňelt',
        closeText: 'Ýap',
        showMoreText: 'Ýene {exceededItemCount} görkeziň',
        moreText: 'has köp',
        showMoreTextCompact: '{exceededItemCount} has köp'
    },
    navbar: {
        toggle: {
            expand: 'Giňeltmek',
            collapse: 'Ýykmak'
        },
        more: 'Köpräk'
    },
    searchExpandable: {
        tooltip: 'Gözleg',
        placeholder: 'Gözleg'
    },
    appSwitcher: {
        searchPlaceholder: 'Gözleg',
        searchEmptyResult: 'Hiç zat tapylmady',
        sitesHeader: 'Beýleki saýtlar',
        clearSearch: 'Gözlegi arassala'
    },
    username: {
        siteLabel: 'sayt'
    },
    popoverConfirm: {
        confirmText: 'Dowam etmek isleýändigiňize ynanýarsyňyzmy?',
        confirmButtonText: 'Hawa'
    },
    timeRange: {
        title: {
            placeholder: 'Möhleti saýla'
        },
        editor: {
            from: 'şundan',
            to: 'şuňa',
            apply: 'Ulanmak',
            cancel: 'Ýatyrmak',
            rangeLabel: 'Döwür',
            outOfBoundsError: 'Rugsat berlen döwür: {{ value }}',
            allTime: 'hemme döwür üçin',
            currentQuarter: 'şu çärýek üçin',
            currentYear: 'şu ýyl üçin',
            allTimeOption: 'Hemme döwür',
            currentQuarterOption: 'Şu çärýek',
            currentYearOption: 'Şu ýyl'
        },
        durationTemplate: {
            title: {
                SEPARATOR: ' ',
                LAST_PART_SEPARATOR: '',
                YEARS: `{years, plural,
                one {soňky # ýyl}
                other {soňky # ýyl}
            }`,
                MONTHS: `{months, plural,
                one {soňky aý}
                other {soňky # aý}
            }`,
                WEEKS: `{weeks, plural,
                one {soňky hepde}
                other {soňky # hepde}
            }`,
                DAYS: `{days, plural,
                one {soňky gün}
                other {soňky # gün}
            }`,
                HOURS: `{hours, plural,
                one {soňky sagat}
                other {soňky # sagat}
            }`,
                MINUTES: `{minutes, plural,
                one {soňky minut}
                other {soňky # minut}
            }`,
                SECONDS: `{seconds, plural,
                one {soňky sekunt}
                other {soňky # sekunt}
            }`,
                YEARS_FRACTION: `soňky {years} ýyl`,
                MONTHS_FRACTION: `soňky {months} aý`
            },
            option: {
                SEPARATOR: ' ',
                LAST_PART_SEPARATOR: '',
                YEARS: `{years, plural,
                one {Ýyl}
                other {# ýyl}
            }`,
                MONTHS: `{months, plural,
                one {Aý}
                other {# aý}
            }`,
                WEEKS: `{weeks, plural,
                one {Hepde}
                other {# hepde}
            }`,
                DAYS: `{days, plural,
                one {Gün}
                other {# gün}
            }`,
                HOURS: `{hours, plural,
                one {Sagat}
                other {# sagat}
            }`,
                MINUTES: `{minutes, plural,
                one {Minut}
                other {# minut}
            }`,
                SECONDS: `{seconds, plural,
                one {Sekunt}
                other {# sekunt}
            }`,
                YEARS_FRACTION: `{years} ýyl`,
                MONTHS_FRACTION: `{months} aý`
            }
        }
    },
    notificationCenter: {
        notifications: 'Duýduryşlar',
        remove: 'Aýyr',
        removeAll: 'Ählisini aýyr',
        doNotDisturb: 'Alada etme',
        showPopUpNotifications: 'Açylýan bildirişleri görkeziň',
        noNotifications: 'Duýduryş ýok',
        failedToLoadNotifications: 'Duýduryşlary ýükläp bilmedi',
        repeat: 'Gaýtalama',
        loadingMore: 'Duýduryşlar ýüklenýär',
        unread: 'Okalmadyk'
    }
} satisfies KbqLocaleStringsData;
