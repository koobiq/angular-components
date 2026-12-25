import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    type OnChanges,
    type SimpleChanges,
    TemplateRef,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { KbqButtonModule } from '@koobiq/components/button';
import {
    DateAdapter,
    KBQ_TEST_ID_PREFIX,
    KbqReadStateDirective,
    kbqResolveTestId,
    KbqTestId
} from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqTitleModule } from '@koobiq/components/title';
import { KbqToastStyle } from '@koobiq/components/toast';
import { KbqNotificationCenterService, type KbqNotificationItem } from './notification-center.service';
import { KBQ_NOTIFICATION_CENTER_PANEL } from './notification-center.tokens';

/** @docs-private */
@Component({
    selector: 'kbq-notification-item',
    imports: [
        NgTemplateOutlet,
        KbqIconModule,
        KbqTitleModule,
        KbqButtonModule,
        KbqTestId
    ],
    templateUrl: './notification-item.html',
    styleUrl: './notification-item.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-notification-item',
        '[class]': 'styleClass',
        '[attr.data-testid]': 'testId()'
    },
    hostDirectives: [KbqReadStateDirective]
})
export class KbqNotificationItemComponent implements OnChanges {
    private readonly adapter: DateAdapter<unknown> = inject(DateAdapter);
    protected readonly service = inject(KbqNotificationCenterService);
    protected readonly readStateDirective = inject<KbqReadStateDirective>(KbqReadStateDirective, { host: true });
    protected readonly panel = inject(KBQ_NOTIFICATION_CENTER_PANEL);
    private readonly testIdPrefix = inject(KBQ_TEST_ID_PREFIX);

    /** @docs-private */
    readonly dataInput = input<KbqNotificationItem | undefined>(undefined, { alias: 'data' });

    private _data?: KbqNotificationItem;

    protected readonly testId = computed(() => kbqResolveTestId(this.testIdPrefix(), 'notification-item'));

    /** Time of day the notification happened; empty when its `date` could not be parsed. */
    protected time: string = '';

    /** Style modifier class of the host, recomputed with `data` instead of allocated on every check. */
    protected styleClass: string = '';

    /** Context handed to the consumer's templates. Exposes the item only, never this component. */
    protected context: { $implicit: KbqNotificationItem } | undefined;

    // `KbqToastService` used to write these defaults into the item handed to `push()`; it now leaves the
    // caller's object untouched, so the row resolves them itself instead of rendering an unstyled,
    // icon-less notification.
    protected get style(): string | KbqToastStyle {
        return this.data?.style || KbqToastStyle.Contrast;
    }

    protected get icon(): boolean | TemplateRef<unknown> {
        return this.data?.icon ?? true;
    }

    protected get read(): boolean {
        return !!this.data && this.service.isRead(this.data);
    }

    /** The notification the row renders, `undefined` until one is set. */
    get data(): KbqNotificationItem | undefined {
        return this._data;
    }

    set data(value: KbqNotificationItem) {
        this._data = value;
        this.context = { $implicit: value };
        // Through `style`, so an item pushed without one still gets the contrast modifier rather than
        // no class at all.
        this.styleClass = `kbq-notification-item_${this.style}`;

        // `DateAdapter.parse` returns null for anything it does not recognise, and every adapter throws
        // when that null reaches `format` — which would take the whole panel down with it.
        const parsed = this.adapter.parse(value.date, '');

        this.time = parsed !== null && this.adapter.isValid(parsed) ? this.adapter.format(parsed, 'HH:mm') : '';
    }

    constructor() {
        this.readStateDirective.read
            .pipe(
                filter((value: boolean) => value),
                takeUntilDestroyed()
            )
            .subscribe(() => {
                const data = this.data;

                if (!data || data.read) {
                    return;
                }

                data.read = true;

                this.service.onRead.next(data);
            });
    }

    ngOnChanges(changes: SimpleChanges): void {
        // A bound input is handed to its member; unbound, it leaves what code wrote.
        if (changes['dataInput']) {
            const data = this.dataInput();

            if (data !== undefined) this.data = data;
        }
    }

    /** Removes this notification, keeping keyboard focus inside the panel once the button unmounts. */
    protected remove(): void {
        if (!this.data) return;

        this.panel.restoreFocusAfterRemove();

        this.service.remove(this.data);
    }

    protected isTemplateRef<C>(value: unknown): value is TemplateRef<C> {
        return value instanceof TemplateRef;
    }
}
