import {
    computed,
    Directive,
    forwardRef,
    inject,
    InjectionToken,
    input,
    type Provider,
    type Signal
} from '@angular/core';

/** Signal with the prefix of library-internal `data-testid` attributes. Defaults to `'kbq'`. */
export const KBQ_TEST_ID_PREFIX = new InjectionToken<Signal<string>>('KBQ_TEST_ID_PREFIX', {
    providedIn: 'root',
    factory: () => computed(() => 'kbq')
});

/** Provides the prefix that every library-internal `data-testid` under this injector starts with. */
export const kbqTestIdPrefixProvider = (prefix: string): Provider => ({
    provide: KBQ_TEST_ID_PREFIX,
    useFactory: () => computed(() => prefix)
});

/**
 * Overrides the prefix of the library-internal `data-testid` attributes of the component it is set on,
 * or of any element inside its subtree.
 */
@Directive({
    selector: '[kbqTestIdPrefix]',
    providers: [
        {
            provide: KBQ_TEST_ID_PREFIX,
            useFactory: (directive: KbqTestIdPrefix) => directive.prefix,
            deps: [forwardRef(() => KbqTestIdPrefix)]
        }
    ]
})
export class KbqTestIdPrefix {
    /** Prefix to use instead of the default `kbq`. An empty string removes the prefix. */
    readonly kbqTestIdPrefix = input<string>('');

    /** Equal to `kbqTestIdPrefix`; provided under the token for the internal markers. @docs-private */
    readonly prefix: Signal<string> = computed(() => this.kbqTestIdPrefix());
}

/** Joins a test id suffix with its prefix. An empty prefix leaves the suffix alone. @docs-private */
export const kbqResolveTestId = (prefix: string, suffix: string): string => (prefix ? `${prefix}-${suffix}` : suffix);

/**
 * Sets `data-testid` on this element, scoped by the nearest test id prefix.
 *
 * @docs-private
 */
@Directive({
    selector: '[kbqTestId]',
    host: {
        '[attr.data-testid]': 'testId()'
    }
})
export class KbqTestId {
    private readonly prefix = inject(KBQ_TEST_ID_PREFIX);

    /** Stable suffix of the test id, starting with the component name. */
    readonly kbqTestId = input.required<string>();

    readonly testId = computed(() => kbqResolveTestId(this.prefix(), this.kbqTestId()));
}
