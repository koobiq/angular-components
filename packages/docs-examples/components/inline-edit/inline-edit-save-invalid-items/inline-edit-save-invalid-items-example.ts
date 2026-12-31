import { ChangeDetectionStrategy, Component, inject, signal, type TemplateRef, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { type Observable, of, switchMap, throwError, timer } from 'rxjs';
import { KbqBadgeColors, KbqBadgeModule } from '@koobiq/components/badge';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqComponentColors } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import {
    type KbqInlineEditMode,
    KbqInlineEditModule,
    type KbqInlineEditSaveErrorContext,
    type KbqInlineEditSaveHandler
} from '@koobiq/components/inline-edit';
import { KbqLink } from '@koobiq/components/link';
import { KbqSelectModule } from '@koobiq/components/select';
import { KbqTagsModule } from '@koobiq/components/tags';
import { type KbqToastComponent, KbqToastModule, KbqToastService, KbqToastStyle } from '@koobiq/components/toast';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

const ROLES = ['user:read', 'user:create', 'user:update', 'user:delete', 'audit:read'];
/** Roles the fake server refuses to grant. */
const FORBIDDEN_ROLES = ['user:delete', 'user:update'];

class ExampleRolesError extends Error {
    constructor(
        readonly rejectedRoles: string[],
        message: string
    ) {
        super(message);
    }
}

/**
 * @title Inline edit save invalid items
 */
@Component({
    selector: 'inline-edit-save-invalid-items-example',
    imports: [
        ReactiveFormsModule,
        KbqInlineEditModule,
        KbqSelectModule,
        KbqBadgeModule,
        KbqButtonModule,
        KbqIconModule,
        KbqLink,
        KbqTagsModule,
        KbqToastModule
    ],
    template: `
        <p class="example-intro kbq-layout-margin-bottom-l">
            {{ t().invalidItemsIntro1 }}
            <span class="kbq-text-normal-strong">{{ forbiddenRoles }}</span>
            {{ t().invalidItemsIntro2 }}
        </p>

        <kbq-inline-edit
            showActions
            [saveHandler]="save"
            (saved)="rejectedRoles.set([])"
            (saveError)="showToast($event)"
            (modeChange)="onModeChange($event)"
        >
            <kbq-label>{{ t().roles }}</kbq-label>

            <ng-template let-value kbqInlineEditViewMode>
                <div class="kbq-layout-row kbq-layout-gap-xxs" style="flex-wrap: wrap;">
                    @for (role of rolesOf(value); track role) {
                        <!-- The server reports which values it refused, so only those badges turn into the error state. -->
                        <kbq-badge
                            [badgeColor]="rejectedRoles().includes(role) ? badgeColors.Error : badgeColors.FadeContrast"
                        >
                            {{ role }}
                        </kbq-badge>
                    } @empty {
                        <span kbqInlineEditPlaceholder>{{ placeholder }}</span>
                    }
                </div>
            </ng-template>

            <kbq-form-field>
                <kbq-select kbqInlineEditSelect multiple [placeholder]="placeholder" [formControl]="control">
                    @for (role of roles; track role) {
                        <kbq-option [value]="role">{{ role }}</kbq-option>
                    }

                    <!-- The tags carry the same marks as the badges, so the refused role is visible while editing. -->
                    <ng-template #kbqSelectTagContent let-option let-select="select" let-visible="visible">
                        <kbq-tag
                            [selectable]="false"
                            [disabled]="option.disabled || select.disabled()"
                            [color]="rejectedRoles().includes(option.value) ? tagColors.Error : tagColors.ContrastFade"
                        >
                            {{ option.viewValue }}
                            <!-- The custom template replaces the built-in markup, so the remove control is up to us. -->
                            @if (!option.disabled && !select.disabled()) {
                                <button
                                    type="button"
                                    kbqTagRemove
                                    [tabIndex]="visible ? 0 : -1"
                                    (click)="select.onRemoveMatcherItem(option, $event)"
                                >
                                    <i kbq-icon="kbq-xmark-s_16"></i>
                                </button>
                            }
                        </kbq-tag>
                    </ng-template>
                </kbq-select>
            </kbq-form-field>
        </kbq-inline-edit>

        <ng-template #title>
            {{ t().couldntUpdate }}
            <span class="kbq-text-normal-strong">Roles</span>
        </ng-template>

        <ng-template #actions let-toast>
            <button kbqLink type="button" class="kbq-layout-margin-right-m" (click)="edit(toast)">
                {{ t().edit }}
            </button>
            <button kbqLink type="button" (click)="discard(toast)">{{ t().discardChanges }}</button>
        </ng-template>

        <!-- Closing the notification without reacting discards the unsaved value as well. -->
        <ng-template #closeButton let-toast>
            <button
                type="button"
                kbq-toast-close-button
                kbq-icon-button="kbq-xmark-s_16"
                [attr.aria-label]="t().close"
                (click)="discard(toast)"
            ></button>
        </ng-template>
    `,
    styles: `
        /* Lines the text up with the inline edit content, which its own horizontal padding indents. */
        .example-intro {
            padding-inline: var(--kbq-size-s);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-column'
    }
})
export class InlineEditSaveInvalidItemsExample {
    private readonly toastService = inject(KbqToastService);

    private readonly title = viewChild.required<TemplateRef<unknown>>('title');
    private readonly actions = viewChild.required<TemplateRef<unknown>>('actions');
    private readonly closeButton = viewChild.required<TemplateRef<unknown>>('closeButton');

    private failedSave: KbqInlineEditSaveErrorContext<ExampleRolesError> | null = null;
    private toastId: number | null = null;

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly roles = ROLES;
    protected readonly badgeColors = KbqBadgeColors;
    protected readonly tagColors = KbqComponentColors;
    protected readonly forbiddenRoles = FORBIDDEN_ROLES.join(', ');
    protected readonly control = new FormControl<string[]>(['user:read', 'user:create'], { nonNullable: true });

    /** Values of the last failed save the server refused, matched against the badges in view mode. */
    protected readonly rejectedRoles = signal<string[]>([]);

    protected get placeholder(): string {
        return this.t().placeholder;
    }

    constructor() {
        // Editing the value drops the marks: they belong to the values that were sent.
        this.control.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.rejectedRoles.set([]));
    }

    protected rolesOf(value: unknown): string[] {
        return Array.isArray(value) ? value : [];
    }

    protected readonly save: KbqInlineEditSaveHandler = () => this.saveOnServer(this.control.value);

    protected showToast(context: KbqInlineEditSaveErrorContext<ExampleRolesError>): void {
        const { error } = context;

        this.rejectedRoles.set(error.rejectedRoles);
        this.failedSave = context;

        const { id } = this.toastService.show(
            {
                style: KbqToastStyle.Error,
                title: this.title(),
                caption: error.message,
                actions: this.actions(),
                closeButton: this.closeButton()
            },
            0
        );

        this.toastId = id;
    }

    /** The field is being edited again, so the notification about the previous attempt has nothing left to say. */
    protected onModeChange(mode: KbqInlineEditMode): void {
        if (mode === 'edit') {
            this.hideToast();
        }
    }

    protected edit(toast: KbqToastComponent): void {
        this.failedSave?.inlineEdit.toggleMode();
        toast.close();
        this.toastId = null;
    }

    protected discard(toast: KbqToastComponent): void {
        this.failedSave?.inlineEdit.rollback();
        toast.close();
        this.toastId = null;
    }

    private hideToast(): void {
        if (this.toastId === null) return;

        this.toastService.hide(this.toastId);
        this.toastId = null;
    }

    // Emulates a request; in a real project return the HttpClient observable.
    private saveOnServer(value: string[]): Observable<unknown> {
        const rejected = value.filter((role) => FORBIDDEN_ROLES.includes(role));

        return timer(1000).pipe(
            switchMap(() =>
                rejected.length
                    ? throwError(
                          () => new ExampleRolesError(rejected, this.t().theseRolesNotAvailable(rejected.join(', ')))
                      )
                    : of(value)
            )
        );
    }
}
