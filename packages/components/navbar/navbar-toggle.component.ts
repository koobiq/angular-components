import { CdkMonitorFocus } from '@angular/cdk/a11y';
import { ENTER, SPACE } from '@angular/cdk/keycodes';
import { Platform } from '@angular/cdk/platform';
import { DOCUMENT } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    effect,
    inject,
    Injectable,
    NgZone,
    type OnDestroy,
    untracked,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { Subscription } from 'rxjs';
import {
    KBQ_ACTIVE_ELEMENT,
    KBQ_DOCUMENT_KEYDOWN_EVENTS,
    KBQ_HOTKEY_SCOPE,
    KBQ_PLATFORM_MAC,
    type KbqHotkeyScope,
    KbqHotkeyScopeStack,
    kbqInjectNativeElement,
    kbqMatchShortcut,
    type KbqShortcutBinding,
    PopUpPlacements
} from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqTooltipTrigger } from '@koobiq/components/tooltip';
import { DEFAULT_NAVBAR_TOGGLE_SHORTCUT, KBQ_NAVBAR_SHORTCUTS } from './navbar-shortcuts';
import { KbqVerticalNavbar } from './vertical-navbar.component';

interface NavbarToggleShortcutMeta {
    readonly binding: KbqShortcutBinding;
    readonly scope: KbqHotkeyScope | null;
}

const toggleShortcutMeta = new WeakMap<KbqNavbarToggle, NavbarToggleShortcutMeta>();

/**
 * Dispatches the global `Ctrl+/` shortcut to exactly one navbar toggle.
 *
 * Every toggle used to bind its own window listener and call `toggle()` unconditionally, so a single keypress
 * collapsed *every* vertical navbar on the page. One shared listener instead picks the toggle whose navbar
 * currently holds focus, and falls back to the first registered one so the shortcut still works from anywhere.
 *
 * @docs-private
 */
@Injectable({ providedIn: 'root' })
export class KbqNavbarToggleRegistry implements OnDestroy {
    private readonly keydown$ = inject(KBQ_DOCUMENT_KEYDOWN_EVENTS);
    private readonly activeElement$ = inject(KBQ_ACTIVE_ELEMENT);
    private readonly isMac = inject(KBQ_PLATFORM_MAC);
    private readonly scopeStack = inject(KbqHotkeyScopeStack);
    private readonly document = inject(DOCUMENT);
    private readonly ngZone = inject(NgZone);

    private readonly toggles = new Set<KbqNavbarToggle>();
    private activeElement: Element | null = null;
    private keydownSubscription: Subscription | null = null;
    private activeElementSubscription: Subscription | null = null;

    ngOnDestroy(): void {
        this.stopListening();
        this.toggles.clear();
    }

    /** Starts listening for the shortcut on behalf of the given toggle. */
    add(toggle: KbqNavbarToggle): void {
        if (this.toggles.size === 0) {
            this.startListening();
        }

        this.toggles.add(toggle);
    }

    /** Stops dispatching the shortcut to the given toggle. */
    remove(toggle: KbqNavbarToggle): void {
        this.toggles.delete(toggle);

        if (this.toggles.size === 0) {
            this.stopListening();
        }
    }

    private startListening(): void {
        this.activeElementSubscription = this.activeElement$.subscribe((element) => {
            this.activeElement = element;
        });

        this.keydownSubscription = this.keydown$.subscribe((event) => this.handleKeydown(event));
    }

    private stopListening(): void {
        this.keydownSubscription?.unsubscribe();
        this.keydownSubscription = null;
        this.activeElementSubscription?.unsubscribe();
        this.activeElementSubscription = null;
        this.activeElement = null;
    }

    private handleKeydown(event: KeyboardEvent): void {
        if (event.defaultPrevented) return;

        const matching: KbqNavbarToggle[] = [];

        for (const toggle of this.toggles) {
            const meta = toggleShortcutMeta.get(toggle);

            if (!meta || !this.scopeStack.isActive(meta.scope)) continue;
            if (!kbqMatchShortcut(event, meta.binding, this.isMac)) continue;

            matching.push(toggle);
        }

        const target = this.resolveTarget(matching);

        if (!target) return;

        this.ngZone.run(() => target.toggle());
    }

    private resolveTarget(toggles: KbqNavbarToggle[]): KbqNavbarToggle | undefined {
        if (toggles.length === 0) return undefined;

        let activeElement = this.activeElement ?? this.document.activeElement;

        while (activeElement) {
            const element = activeElement;
            const focused = toggles.find((toggle) => toggle.contains(element));

            if (focused) return focused;

            const root = activeElement.getRootNode();

            activeElement = root instanceof ShadowRoot ? root.host : null;
        }

        return toggles[0];
    }
}

@Component({
    selector: 'kbq-navbar-toggle, [kbq-navbar-toggle]',
    imports: [
        KbqIconModule
    ],
    template: `
        <span class="kbq-navbar-toggle__circle">
            <ng-content select="[kbq-icon]">
                <i
                    kbq-icon
                    [class.kbq-chevron-double-left-s_16]="navbar.expanded()"
                    [class.kbq-chevron-double-right-s_16]="!navbar.expanded()"
                ></i>
            </ng-content>
        </span>
    `,
    styleUrl: './navbar-toggle.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-navbar-toggle kbq-vertical',
        '[class.kbq-collapsed]': '!navbar.expanded()',
        '[class.kbq-expanded]': 'navbar.expanded()',

        // The toggle is icon-only and its tooltip is a transient overlay, never an accessible name. Role, name
        // and state are published on the host so assistive technology announces an expand/collapse control
        // instead of an unlabelled element.
        role: 'button',
        '[attr.aria-expanded]': 'navbar.expanded()',
        '[attr.aria-label]': 'label',
        'aria-keyshortcuts': 'Control+/',

        '(keydown)': 'keydownHandler($event)',
        '(click)': 'toggle()'
    },
    hostDirectives: [CdkMonitorFocus, KbqTooltipTrigger]
})
export class KbqNavbarToggle implements OnDestroy {
    private readonly nativeElement = kbqInjectNativeElement();
    private readonly registry = inject(KbqNavbarToggleRegistry);
    private readonly isBrowser = inject(Platform).isBrowser;
    private readonly tooltip = inject(KbqTooltipTrigger, { self: true });
    private readonly shortcuts = inject(KBQ_NAVBAR_SHORTCUTS);
    private readonly hotkeyScope = inject(KBQ_HOTKEY_SCOPE, { optional: true });

    /** @docs-private */
    protected readonly navbar = inject(KbqVerticalNavbar);

    /** Accessible name of the toggle; it names the action the toggle performs. @docs-private */
    protected get label(): string {
        return this.navbar.expanded()
            ? this.navbar.localeConfiguration().toggle.collapse
            : this.navbar.localeConfiguration().toggle.expand;
    }

    constructor() {
        const binding = this.shortcuts.toggle !== undefined ? this.shortcuts.toggle : DEFAULT_NAVBAR_TOGGLE_SHORTCUT;

        toggleShortcutMeta.set(this, { binding, scope: this.hotkeyScope });

        if (this.isBrowser) {
            this.registry.add(this);
        }

        this.tooltip.arrow = false;
        this.updateTooltipContent();
        this.tooltip.tooltipPlacement = PopUpPlacements.Right;

        this.tooltip.visibleChange.pipe(takeUntilDestroyed()).subscribe(this.updateTooltipContent);

        // `content` is a plain property, so a tooltip that is already open keeps the string it was given.
        // Reading the navbar's signal-backed configuration here re-applies it on a locale change instead
        // of leaving the previous locale on screen until the next show.
        effect(() => this.updateTooltipContent());
    }

    /** @docs-private */
    ngOnDestroy(): void {
        this.registry.remove(this);
        toggleShortcutMeta.delete(this);
    }

    /** Whether the given element sits inside the navbar this toggle belongs to. @docs-private */
    contains(element: Element): boolean {
        return this.navbar.getNativeElement().contains(element) || this.nativeElement.contains(element);
    }

    /** toggles the state of the navbar */
    toggle() {
        // Untracked: called from a consumer's `effect()`, the state read on the way — `expanded`, the tooltip's — would
        // make the effect run again on every expand and collapse.
        untracked(() => {
            this.navbar.toggle();
            this.tooltip.hide();
        });
    }

    /** @docs-private */
    protected keydownHandler($event: KeyboardEvent) {
        if ([SPACE, ENTER].includes($event.keyCode)) {
            this.toggle();

            $event.stopPropagation();
            $event.preventDefault();
        }
    }

    private updateTooltipContent = () => {
        this.tooltip.content = this.label;
    };
}
