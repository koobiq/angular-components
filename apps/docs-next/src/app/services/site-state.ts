import { DOCUMENT } from '@angular/common';
import { computed, effect, inject, Injectable, isDevMode, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { KBQ_LOCALE_SERVICE, KBQ_WINDOW } from '@koobiq/components/core';
import { DOCS_NEXT_COMPONENTS } from '../data/components';
import { docsNextGetSection, docsNextGetSectionPages, docsNextIsAvailable } from '../data/sections';
import {
    DOCS_NEXT_I18N,
    DOCS_NEXT_MOBILE_QUERY,
    DOCS_NEXT_TABLET_QUERY,
    DOCS_NEXT_VERSIONS,
    docsNextFormat,
    type DocsNextFramework,
    docsNextFrameworkTitle,
    type DocsNextI18nKey,
    docsNextIsFramework,
    docsNextIsLocale,
    type DocsNextLocale,
    type DocsNextVersion,
    docsNextVersionShortTitle,
    docsNextVersionsOfCount
} from '../data/site';

const STORAGE_KEYS = {
    locale: 'docs-next-locale',
    framework: 'docs-next-framework',
    version: 'docs-next-version',
    articleExpanded: 'docs-next-article-expanded'
};

/**
 * Reads a stored choice. The storage may be unavailable, for instance in a private window, or the browser may block
 * it, which throws on the property access itself, so the window is passed and the storage read inside the guard.
 */
const readStored = (win: Window, key: string): string | null => {
    try {
        return win.localStorage.getItem(key);
    } catch {
        return null;
    }
};

const writeStored = (win: Window, key: string, value: string): void => {
    try {
        win.localStorage.setItem(key, value);
    } catch {
        // The choice just won't outlive the visit.
    }
};

/** Parts of a path `/:locale/:framework/:section/:page/:tab`. */
interface DocsNextPath {
    locale: DocsNextLocale;
    framework: DocsNextFramework;
    rest: string[];
}

const parsePath = (url: string): DocsNextPath | null => {
    const [locale, framework, ...rest] = url
        .replace(/[?#].*/, '')
        .split('/')
        .filter(Boolean);

    return docsNextIsLocale(locale) && docsNextIsFramework(framework) ? { locale, framework, rest } : null;
};

/** The language, framework and version the visitor looks at, all of which the header switches. */
@Injectable({ providedIn: 'root' })
export class DocsNextSiteState {
    private readonly router = inject(Router);
    private readonly document = inject(DOCUMENT);
    private readonly window = inject(KBQ_WINDOW);
    private readonly mobileQuery = this.window.matchMedia?.(DOCS_NEXT_MOBILE_QUERY);
    private readonly tabletQuery = this.window.matchMedia?.(DOCS_NEXT_TABLET_QUERY);
    private readonly url = toSignal(
        this.router.events.pipe(
            filter((event) => event instanceof NavigationEnd),
            map(({ urlAfterRedirects }) => urlAfterRedirects)
        ),
        { initialValue: this.router.url }
    );
    private readonly path = computed(() => parsePath(this.url()));
    private pendingNotice: string | null = null;

    readonly locale = computed<DocsNextLocale>(() => this.path()?.locale ?? docsNextStoredLocale(this.window));
    readonly framework = computed<DocsNextFramework>(
        () => this.path()?.framework ?? docsNextStoredFramework(this.window)
    );

    /** Section, page and subsection of the open page. */
    readonly rest = computed(() => this.path()?.rest ?? []);
    readonly section = computed(() => this.rest()[0] ?? null);

    /** Versions to pick from; `?versions=N` in the address the site opens with tries a list of another length. */
    readonly versions = signal<readonly DocsNextVersion[]>(DOCS_NEXT_VERSIONS);
    readonly version = signal(readStored(this.window, STORAGE_KEYS.version) ?? '21');

    /** Title of the chosen version in the header: Next goes without its number. */
    readonly versionTitle = computed(() =>
        this.version() === 'next'
            ? docsNextVersionShortTitle(this.version())
            : (this.versions().find(({ id }) => id === this.version())?.title ?? this.version())
    );

    /** Whether articles drop their line length and take the whole width next to the contents. */
    readonly articleExpanded = signal(readStored(this.window, STORAGE_KEYS.articleExpanded) === 'true');

    /** Whether the phone layout is on. */
    readonly isMobile = signal(this.mobileQuery?.matches ?? false);

    /** Whether the tablet layout is on. */
    readonly isTablet = signal(this.tabletQuery?.matches ?? false);

    /** Repository of the selected framework, until the monorepo of both libraries exists. */
    readonly githubUrl = computed(() =>
        this.framework() === 'angular'
            ? 'https://github.com/koobiq/angular-components'
            : 'https://github.com/koobiq/react-components'
    );

    /** Explains why a framework switch opened another page than the one the visitor was on. */
    readonly notice = signal<string | null>(null);

    /** Component of the open page, if it is a component page. */
    readonly component = computed(() =>
        this.section() === 'components' ? DOCS_NEXT_COMPONENTS.find(({ id }) => id === this.rest()[1]) : undefined
    );

    constructor() {
        const examplesLocale = inject(KBQ_LOCALE_SERVICE);

        effect(() => examplesLocale.setLocale(this.locale() === 'ru' ? 'ru-RU' : 'en-US'));

        effect(() => {
            writeStored(this.window, STORAGE_KEYS.locale, this.locale());
            writeStored(this.window, STORAGE_KEYS.framework, this.framework());
            this.document.documentElement.lang = this.locale();
        });

        effect(() => writeStored(this.window, STORAGE_KEYS.version, this.version()));
        effect(() => writeStored(this.window, STORAGE_KEYS.articleExpanded, String(this.articleExpanded())));

        if (isDevMode()) {
            const count = Number(new URLSearchParams(this.window.location.search).get('versions'));

            this.versions.set(docsNextVersionsOfCount(count));
        }

        this.mobileQuery?.addEventListener('change', ({ matches }) => this.isMobile.set(matches));
        this.tabletQuery?.addEventListener('change', ({ matches }) => this.isTablet.set(matches));

        this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
            this.notice.set(this.pendingNotice);
            this.pendingNotice = null;
        });
    }

    t(key: DocsNextI18nKey, values?: Record<string, string>): string {
        const text = DOCS_NEXT_I18N[key][this.locale()];

        return values ? docsNextFormat(text, values) : text;
    }

    /** Link to a page of the current language and framework. */
    link(...parts: string[]): string {
        return ['', this.locale(), this.framework(), ...parts].join('/');
    }

    /** The open page in another language. */
    localeUrl(locale: DocsNextLocale): string {
        return ['', locale, this.framework(), ...this.rest()].join('/');
    }

    /**
     * The open page in another framework (spec/context/framework.md). A component stays on its address, where a stub
     * replaces a missing implementation; another page missing in that framework gives way to the first page of its
     * section, with a notice.
     */
    frameworkTarget(framework: DocsNextFramework): { url: string; notice: string | null } {
        const [sectionId, pageId] = this.rest();
        const base = ['', this.locale(), framework];
        const section = sectionId ? docsNextGetSection(sectionId) : undefined;
        const page = section && pageId ? docsNextGetSectionPages(section).find(({ id }) => id === pageId) : undefined;

        if (!section || !page || docsNextIsAvailable(page, framework)) {
            return { url: [...base, ...this.rest()].join('/'), notice: null };
        }

        const first = docsNextGetSectionPages(section).find((item) => docsNextIsAvailable(item, framework));
        const notice = this.t('redirectedNotice', {
            page: page.title[this.locale()],
            framework: docsNextFrameworkTitle(framework),
            section: section.title[this.locale()]
        });

        // Without a page in the framework the section opens on its redirect to the home page of the framework.
        return { url: [...base, section.id, ...(first ? [first.id] : [])].join('/'), notice };
    }

    /** Shows the notice once the navigation it explains ends. */
    setPendingNotice(notice: string | null): void {
        this.pendingNotice = notice;
    }
}

/** Called in an injection context unless a window is passed. */
export const docsNextStoredLocale = (win = inject(KBQ_WINDOW)): DocsNextLocale => {
    const stored = readStored(win, STORAGE_KEYS.locale);

    return docsNextIsLocale(stored) ? stored : 'ru';
};

/** Angular is the default framework of a first visit (spec/context/framework.md). */
export const docsNextStoredFramework = (win = inject(KBQ_WINDOW)): DocsNextFramework => {
    const stored = readStored(win, STORAGE_KEYS.framework);

    return docsNextIsFramework(stored) ? stored : 'angular';
};
