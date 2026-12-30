import { ChangeDetectionStrategy, Component, type ElementRef, inject, signal, viewChild } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KBQ_PLATFORM_MAC, kbqInjectShortcut } from '@koobiq/components/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqInputModule } from '@koobiq/components/input';
import { KBQ_MODAL_DATA, KbqModalModule, KbqModalRef, KbqModalService } from '@koobiq/components/modal';
import { KbqToggleModule } from '@koobiq/components/toggle';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

interface ShortcutsModalData {
    readonly onLog: (message: string) => void;
}

@Component({
    selector: 'shortcuts-modal-content',
    imports: [KbqButtonModule, KbqModalModule],
    template: `
        <kbq-modal-title>{{ t().modalTitle }}</kbq-modal-title>

        <kbq-modal-body>
            <p class="kbq-text-normal">{{ t().modalDescription }}</p>
            <p class="kbq-text-compact">
                <kbd>{{ modLabel }} + K</kbd>
                — {{ t().openModal }} ·
                <kbd>{{ modLabel }} + S</kbd>
                —
                {{ t().modalSave }}
            </p>
        </kbq-modal-body>

        <div kbq-modal-footer>
            <button kbq-button type="button" color="contrast" (click)="saveAndClose()">
                {{ t().modalSave }} ({{ modLabel }} + S)
            </button>
            <button kbq-button type="button" (click)="close()">{{ t().modalClose }}</button>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ShortcutsModalContent {
    private readonly modalRef = inject(KbqModalRef);
    private readonly data = inject<ShortcutsModalData>(KBQ_MODAL_DATA);
    protected readonly modLabel = inject(KBQ_PLATFORM_MAC) ? '⌘' : 'Ctrl';

    protected readonly t = injectTranslation(TRANSLATIONS);

    constructor() {
        // Inherits `KBQ_HOTKEY_SCOPE` from `KbqModalComponent`: runs only while this modal is topmost.
        kbqInjectShortcut('mod+KeyS', () => this.saveAndClose(), { allowInInput: true });
    }

    protected saveAndClose(): void {
        this.data.onLog(this.t().logModalSaved);
        this.modalRef.close('saved');
    }

    protected close(): void {
        this.modalRef.close();
    }
}

/**
 * @title Keyboard shortcuts with modal scope isolation
 */
@Component({
    selector: 'shortcuts-with-modal-example',
    imports: [KbqButtonModule, KbqFormFieldModule, KbqInputModule, KbqToggleModule],
    template: `
        <div class="shortcuts-demo">
            <div class="shortcuts-demo__row">
                <button kbq-button type="button" color="contrast" (click)="openModal()">
                    {{ t().openModal }} ({{ modLabel }} + K)
                </button>

                <kbq-toggle [checked]="isEditing()" (change)="isEditing.set($event.checked)">
                    {{ t().editMode }} ({{ modLabel }} + S)
                </kbq-toggle>
            </div>

            <kbq-form-field>
                <input kbqInput type="text" [placeholder]="t().inputPlaceholder" />
            </kbq-form-field>

            <div #focusZone tabindex="0" class="shortcuts-demo__zone">
                <div class="kbq-text-normal-strong">{{ t().focusZoneTitle }}</div>
                <div class="kbq-text-compact">{{ t().focusZoneHint }}</div>
            </div>

            <div class="shortcuts-demo__log">
                <div class="shortcuts-demo__log-header">
                    <span class="kbq-text-compact-strong">{{ t().logTitle }}</span>
                    @if (entries().length) {
                        <button kbq-button type="button" class="kbq-button_transparent" (click)="entries.set([])">
                            {{ t().clearLog }}
                        </button>
                    }
                </div>

                @if (entries().length) {
                    <ul class="shortcuts-demo__list">
                        @for (entry of entries(); track $index) {
                            <li class="kbq-text-compact">{{ entry }}</li>
                        }
                    </ul>
                } @else {
                    <div class="kbq-text-compact">{{ t().logEmpty }}</div>
                }
            </div>
        </div>
    `,
    styles: `
        .shortcuts-demo {
            display: flex;
            flex-direction: column;
            gap: var(--kbq-size-m);
            max-width: 480px;
        }

        .shortcuts-demo__row {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: var(--kbq-size-l);
        }

        .shortcuts-demo__zone {
            padding: var(--kbq-size-m);
            border: 1px dashed var(--kbq-line-contrast);
            border-radius: var(--kbq-size-s);
            cursor: pointer;
        }

        .shortcuts-demo__zone:focus-visible {
            outline: 2px solid var(--kbq-states-line-focus-theme);
            outline-offset: 2px;
        }

        .shortcuts-demo__log {
            padding: var(--kbq-size-m);
            border-radius: var(--kbq-size-s);
            background: var(--kbq-background-bg-secondary);
        }

        .shortcuts-demo__log-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: var(--kbq-size-xs);
        }

        .shortcuts-demo__list {
            margin: 0;
            padding-left: var(--kbq-size-l);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ShortcutsWithModalExample {
    private readonly modalService = inject(KbqModalService);
    protected readonly modLabel = inject(KBQ_PLATFORM_MAC) ? '⌘' : 'Ctrl';

    protected readonly focusZone = viewChild<ElementRef<HTMLElement>>('focusZone');

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly isEditing = signal(true);
    protected readonly entries = signal<string[]>([]);

    constructor() {
        kbqInjectShortcut('mod+KeyK', () => this.openModal());

        kbqInjectShortcut('mod+KeyS', () => this.record(this.t().logSavedDraft), {
            allowInInput: true,
            enabled: this.isEditing
        });

        kbqInjectShortcut(['Delete', 'Backspace'], () => this.record(this.t().logDeletedItem), {
            target: this.focusZone
        });
    }

    protected openModal(): void {
        this.record(this.t().logOpenedModal);

        this.modalService.open<ShortcutsModalContent>({
            kbqComponent: ShortcutsModalContent,
            data: {
                onLog: (message) => this.record(message)
            } satisfies ShortcutsModalData
        });
    }

    private record(message: string): void {
        this.entries.update((list) => [message, ...list].slice(0, 5));
    }
}
