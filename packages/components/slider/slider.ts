import { type FocusOrigin, InputModalityDetector } from '@angular/cdk/a11y';
import { Directionality } from '@angular/cdk/bidi';
import type { NumberInput } from '@angular/cdk/coercion';
import {
    DOWN_ARROW,
    END,
    ESCAPE,
    HOME,
    LEFT_ARROW,
    PAGE_DOWN,
    PAGE_UP,
    RIGHT_ARROW,
    UP_ARROW
} from '@angular/cdk/keycodes';
import { Overlay } from '@angular/cdk/overlay';
import { Platform } from '@angular/cdk/platform';
import { DOCUMENT } from '@angular/common';
import {
    afterNextRender,
    afterRenderEffect,
    type AfterRenderRef,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    effect,
    type ElementRef,
    forwardRef,
    inject,
    Injector,
    input,
    numberAttribute,
    Renderer2,
    runInInjectionContext,
    signal,
    untracked,
    viewChild,
    viewChildren,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { KBQ_WINDOW, kbqAnimationsDisabled, KbqLocaleOverridesDirective, KbqTestId } from '@koobiq/components/core';
import { KbqFormFieldControl } from '@koobiq/components/form-field';
import { KBQ_TOOLTIP_DEFAULT_ENTER_DELAY, KbqTooltipTrigger } from '@koobiq/components/tooltip';
import type {
    KbqSliderFill,
    KbqSliderScale,
    KbqSliderSelection,
    KbqSliderThumbAlignment,
    KbqSliderValue
} from './slider.types';
import { KbqSliderBase } from './slider-base';
import { sliderEqual, sliderMove, sliderSnap, sliderStops } from './slider-value';

type SliderPointerGesture = {
    id: number;
    start: KbqSliderValue | null;
    offset: number;
    overlapped: boolean;
    surface: HTMLElement;
    cleanup: () => void;
};

type SliderMarkSnapshot = { element: HTMLElement; before: DOMRect };

type SliderMarkAnimation = {
    index: number;
    animations: Animation[];
    fillSizes: { element: HTMLElement; property: string }[];
    render?: AfterRenderRef;
    frame?: number;
};

const NAVIGATION_KEYS = new Set<number>([RIGHT_ARROW, LEFT_ARROW, UP_ARROW, DOWN_ARROW, HOME, END, PAGE_UP, PAGE_DOWN]);

const POINTER_TOOLTIP_HIDE_DELAY = 600;
const HOVER_TOOLTIP_HANDOFF_DELAY = 150;

type SliderTooltipOrigin = 'hover' | 'pointer' | 'keyboard';

const MARK_ANIMATION_TIMING: KeyframeAnimationOptions = {
    duration: 120,
    easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
    fill: 'both'
};

/** Selects a number or range by dragging, clicking the scale or using the keyboard. */
@Component({
    selector: 'kbq-slider',
    imports: [KbqTooltipTrigger, KbqTestId],
    templateUrl: './slider.html',
    styleUrls: ['./slider.scss', './slider-tokens.scss'],
    providers: [{ provide: KbqFormFieldControl, useExisting: forwardRef(() => KbqSlider) }],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-slider',
        '[attr.id]': 'id()',
        '[class.kbq-disabled]': 'disabled()',
        '[class.kbq-readonly]': 'readonly()',
        '[class.kbq-invalid]': 'errorState()',
        '[class.kbq-slider_snap]': 'animateMark()',
        '[class.kbq-slider_dragging]': 'dragging()',
        '[class.kbq-slider_focus-visible]': 'focusVisible()',
        '[class.kbq-slider_vertical]': 'vertical()',
        '[class.kbq-slider_center]': "thumbAlignment() === 'center'",
        '[class.kbq-slider_with-labels]': 'hasMarkLabels()'
    },
    hostDirectives: [{ directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] }],
    exportAs: 'kbqSlider'
})
export class KbqSlider<T extends KbqSliderValue = KbqSliderValue>
    extends KbqSliderBase<T>
    implements KbqFormFieldControl<KbqSliderSelection<T>>
{
    private readonly platform = inject(Platform);
    private readonly injector = inject(Injector);
    private readonly modality = inject(InputModalityDetector);
    private readonly overlay = inject(Overlay);
    private readonly directionality = inject(Directionality, { optional: true });
    private readonly document = inject(DOCUMENT);
    private readonly renderer = inject(Renderer2);
    private readonly window = inject(KBQ_WINDOW);

    /** Vertical layout, increasing from bottom to top. Defaults to `false`. */
    readonly vertical = input<boolean, boolean | string | null | undefined>(this.options.vertical, {
        transform: booleanAttribute
    });

    /** Reverses the scale direction. Defaults to `false`. */
    readonly reversed = input<boolean, boolean | string | null | undefined>(this.options.reversed, {
        transform: booleanAttribute
    });

    /** Keeps thumbs within the control, or centres them on its endpoints. Defaults to `'contain'`. */
    readonly thumbAlignment = input<KbqSliderThumbAlignment>(this.options.thumbAlignment);

    /** Highlighted portion of the scale. Ranges fill between their bounds unless set to `'outside'`. Defaults to `'start'`. */
    readonly fill = input<KbqSliderFill>(this.options.fill);

    /** Origin of the `'origin'` fill, in value units. Defaults to `0`. */
    readonly fillOrigin = input<number, NumberInput>(this.options.fillOrigin, { transform: numberAttribute });

    /** Optional mapping for a non-linear scale. Defaults to a linear scale. */
    readonly scale = input<KbqSliderScale | undefined>(this.options.scale);

    /** Shows the value on keyboard focus, hover and drag. Defaults to `false`. */
    readonly showTooltip = input<boolean, boolean | string | null | undefined>(this.options.showTooltip, {
        transform: booleanAttribute
    });

    private readonly thumbInputs = viewChildren<ElementRef<HTMLInputElement>>('thumbInput');
    private readonly rail = viewChild<ElementRef<HTMLElement>>('rail');
    private readonly surface = viewChild<ElementRef<HTMLElement>>('surface');
    private readonly tooltips = viewChildren(KbqTooltipTrigger);

    private readonly direction = signal(this.directionality?.value ?? 'ltr');
    private readonly discreteStops = computed(() => (this.step() === null ? sliderStops(this.settings()) : []), {
        equal: (previous, next) =>
            previous.length === next.length && previous.every((stop, index) => stop === next[index])
    });
    private readonly filledRanges = computed<readonly (readonly [number, number])[]>(() => {
        const values = this.values();
        const { min, max } = this.bounds();
        const fill = this.fill();

        if (fill === 'none') return [];

        if (values.length === 2) {
            return fill === 'outside'
                ? [
                      [min, values[0]],
                      [values[1], max]
                  ]
                : [[values[0], values[1]]];
        }

        if (fill === 'end' || fill === 'outside') return [[values[0], max]];
        if (fill === 'origin') return [[this.fillOrigin(), values[0]]];

        return [[min, values[0]]];
    });
    private pointer: SliderPointerGesture | null = null;
    private keyboardStart?: KbqSliderValue | null;
    private readonly gestureKeys = new Set<number>();
    private readonly cancelledKeys = new Set<number>();
    private pointerMotion = false;
    private tooltipOrigin?: SliderTooltipOrigin;
    private pointerRelease?: { x: number; y: number };
    private keyboardTooltipIndex: number | null = null;
    private tooltipShowTimer?: ReturnType<typeof setTimeout>;
    private tooltipHideTimer?: ReturnType<typeof setTimeout>;
    private tooltipHover?: { index: number; unlisten: () => void };
    private markAnimation?: SliderMarkAnimation;

    /** @docs-private */
    readonly controlType = 'slider';
    protected readonly animationsDisabled = kbqAnimationsDisabled();
    protected readonly animateMark = signal(false);
    protected readonly activeIndex = signal(0);
    protected readonly tooltipIndex = signal<number | null>(null);
    protected readonly visibleMarks = computed(() =>
        this.marks().filter(
            (mark) => Number.isFinite(mark.value) && mark.value >= this.bounds().min && mark.value <= this.bounds().max
        )
    );
    protected readonly hasMarkLabels = computed(() => this.visibleMarks().some((mark) => !!mark.label));
    protected readonly segments = computed(() =>
        this.filledRanges().map(([a, b]) => {
            const first = this.position(a);
            const second = this.position(b);
            const end = Math.max(first, second);

            const start = Math.min(first, second);
            const size = end - start;
            const inset = 'var(--kbq-slider-inset)';

            return {
                // Keep a collapsing fill anchored to the outer track edge.
                start: `calc(${start}% - ${start === 0 ? inset : '0px'} + ${start === 100 ? inset : '0px'})`,
                size: `calc(${size}% + ${size > 0 && end < 100 ? 'var(--kbq-slider-fill-extension, 0px)' : '0px'} + ${size > 0 && start === 0 ? inset : '0px'} + ${size > 0 && end === 100 ? inset : '0px'})`
            };
        })
    );
    protected readonly dragging = signal(false);
    protected readonly focusVisible = signal(false);

    constructor() {
        super();
        const destroyRef = inject(DestroyRef);

        this.trackPointerMotion(destroyRef);
        this.focusMonitor
            .monitor(this.element, true)
            .pipe(takeUntilDestroyed(destroyRef))
            .subscribe((origin) => {
                this.focusVisible.set(origin === 'keyboard');
                if (origin !== 'keyboard' || this.markAnimation) return;

                const index = this.thumbInputs().findIndex((thumb) => thumb.nativeElement.matches(':focus'));

                if (index >= 0) this.showKeyboardTooltip(index);
            });
        this.directionality?.change.pipe(takeUntilDestroyed()).subscribe((direction) => this.direction.set(direction));
        effect(() => this.cancelGestureOnConfigChange());
        effect(() => {
            if (!this.showTooltip()) this.clearTooltip();
        });
        afterRenderEffect(() => this.updateTooltipPosition());
        afterNextRender(() => this.listenForWindowBlur(destroyRef));
        destroyRef.onDestroy(() => this.disposeInteraction());
    }

    protected readonly tooltipScrollStrategy = () => this.overlay.scrollStrategies.reposition();

    private trackPointerMotion(destroyRef: DestroyRef): void {
        this.modality.modalityDetected
            .pipe(takeUntilDestroyed(destroyRef))
            .subscribe((modality) => this.setPointerMotion(modality === 'mouse' || modality === 'touch'));
    }

    private cancelGestureOnConfigChange(): void {
        this.disabled();
        this.readonly();

        // Marks only constrain selection when they define the selectable stops.
        this.min();
        this.max();
        this.step();
        this.minDistance();
        this.discreteStops();
        this.thumbCollisionBehavior();
        this.vertical();
        this.reversed();
        this.scale();
        this.thumbAlignment();
        this.direction();
        untracked(() => this.cancelGesture());
    }

    private updateTooltipPosition(): void {
        const index = this.tooltipIndex();

        this.values();
        if (index !== null) this.tooltips()[index]?.overlayRef?.updatePosition();
    }

    private listenForWindowBlur(destroyRef: DestroyRef): void {
        const stop = this.renderer.listen(this.window, 'blur', () => this.cancelGesture());

        destroyRef.onDestroy(stop);
    }

    private disposeInteraction(): void {
        this.finishMarkAnimation();
        this.clearTooltip();
        this.tooltipHover?.unlisten();
        this.releasePointer();
    }

    /** Focuses a thumb by its stable lower/upper index. Defaults to the first thumb. */
    override focus(options?: FocusOptions, index = 0): void {
        this.focusThumb(index, this.modality.mostRecentModality ?? 'program', options);
    }

    /** @docs-private */
    focusFromLabel(): void {
        this.focus();
        this.focusVisible.set(this.focused());
    }

    private focusThumb(index: number, origin: FocusOrigin, options?: FocusOptions): void {
        const input = this.thumbInputs()[index];

        if (input) this.focusMonitor.focusVia(input, origin, options);
    }

    /** @docs-private */
    onContainerClick(event: MouseEvent): void {
        if (!this.element.nativeElement.contains(event.target as Node)) this.focus();
    }

    protected isMarkFilled(value: number): boolean {
        return this.filledRanges().some(([start, end]) => value > Math.min(start, end) && value < Math.max(start, end));
    }

    protected isMarkLabelSelectable(value: number): boolean {
        if (this.disabled() || this.readonly()) return false;
        const start = this.value();

        if (typeof start === 'number') {
            return this.step() === null || sliderSnap(value, this.settings()) === value;
        }

        return this.selectionAtMark(start, value) !== undefined;
    }

    protected position(value: number): number {
        const { min, max } = this.bounds();
        const fraction = this.scale()?.toPosition(value) ?? (max === min ? 0 : (value - min) / (max - min));
        const position = Math.max(0, Math.min(1, fraction));

        return (this.isFlipped() ? 1 - position : position) * 100;
    }

    private isFlipped(): boolean {
        return (this.vertical() || this.direction() === 'rtl') !== this.reversed();
    }

    private setPointerMotion(enabled: boolean): void {
        if (this.pointerMotion === enabled) return;
        this.pointerMotion = enabled;

        // Tab moves focus before Angular flushes host bindings. Disable the pointer transition before the ring appears.
        const host = this.element.nativeElement;

        if (enabled) this.renderer.addClass(host, 'kbq-slider_pointer-motion');
        else this.renderer.removeClass(host, 'kbq-slider_pointer-motion');
    }

    protected onPointerDown(event: PointerEvent): void {
        if (!this.platform.isBrowser) return;

        const target = event.target as HTMLElement;

        const markLabel = target.closest('.kbq-slider__mark-label');

        if (markLabel) {
            event.stopPropagation();
            event.preventDefault();

            if (
                event.isPrimary &&
                event.button === 0 &&
                markLabel.classList.contains('kbq-slider__mark-label_selectable')
            ) {
                this.setPointerMotion(true);
            }

            return;
        }

        if (this.disabled() || this.pointer || event.button !== 0 || !event.isPrimary) return;

        this.setPointerMotion(true);
        // Focusing the same thumb inside a shadow root may not emit a new focus origin.
        this.focusVisible.set(false);
        this.finishMarkAnimation();
        this.clearTooltip();
        const thumb = target.closest<HTMLElement>('[data-thumb-index]');
        const next = this.valueAt(event);
        let index = thumb ? Number(thumb.dataset['thumbIndex']) : this.nearest(next);

        event.preventDefault();
        this.activeIndex.set(index);
        const origin = event.pointerType === 'touch' ? 'touch' : 'mouse';

        this.focusThumb(index, origin, { preventScroll: true });

        if (!thumb) {
            // Focusing the thumb can commit a pending numeric edit in the enclosing input slider.
            const nearest = this.nearest(next);

            if (nearest !== index) {
                index = nearest;
                this.activeIndex.set(index);
                this.focusThumb(index, origin, { preventScroll: true });
            }
        }

        if (this.readonly()) {
            if (thumb && origin === 'mouse') this.revealTooltip(index, 'hover');
            else {
                this.revealTooltip(index, 'pointer');
                this.schedulePointerTooltipHide();
            }

            return;
        }

        this.finishKeyboard();
        const surface = this.surface()?.nativeElement;

        if (!surface?.isConnected) return;

        surface.setPointerCapture(event.pointerId);
        this.pointer = {
            id: event.pointerId,
            start: this.formValue,
            overlapped: !!thumb && this.values().length === 2 && this.thumbValue(0) === this.thumbValue(1),
            offset: thumb ? this.position(this.thumbValue(index)) - this.pointerPosition(event) : 0,
            surface,
            cleanup: this.trackPointerEnd(surface, origin === 'mouse')
        };
        this.dragging.set(true);
        this.revealTooltip(index, 'pointer');
        if (!thumb) this.updateFromPointer(next, origin);
    }

    protected onPointerMove(event: PointerEvent): void {
        if (this.pointer?.id !== event.pointerId) return;

        if (event.pointerType === 'mouse' && !(event.buttons & 1)) {
            this.onPointerUp(event);

            return;
        }

        const next = this.valueAt(event, this.pointer.offset);
        const origin = event.pointerType === 'touch' ? 'touch' : 'mouse';

        if (this.pointer.overlapped && sliderSnap(next, this.settings()) !== this.thumbValue(0)) {
            this.activeIndex.set(next < this.thumbValue(0) ? 0 : 1);
            this.focusThumb(this.activeIndex(), origin, { preventScroll: true });
            this.pointer.overlapped = false;
        }

        this.updateFromPointer(next, origin);
    }

    protected onPointerUp(event: PointerEvent): void {
        if (this.pointer?.id !== event.pointerId) return;
        const start = this.pointer.start;

        this.releasePointer();
        if (this.tooltipOrigin === 'pointer') this.pointerRelease = { x: event.clientX, y: event.clientY };
        this.schedulePointerTooltipHide();
        this.commitValue(start, 'pointer');
    }

    protected onPointerCancel(event: PointerEvent): void {
        if (this.pointer?.id === event.pointerId) this.cancelGesture();
    }

    protected onKeyDown(event: KeyboardEvent, index: number): void {
        const { keyCode } = event;

        if (keyCode === ESCAPE) {
            if (
                this.tooltipIndex() !== null ||
                this.markAnimation ||
                this.pointer ||
                this.keyboardStart !== undefined
            ) {
                event.stopPropagation();
                event.preventDefault();
            }

            if (this.pointer || this.keyboardStart !== undefined) {
                for (const key of this.gestureKeys) this.cancelledKeys.add(key);
                this.cancelGesture();
            }

            this.finishMarkAnimation();
            this.clearTooltip();

            return;
        }

        if (!NAVIGATION_KEYS.has(keyCode) || event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        if (this.disabled() || this.pointer) return;
        if (event.repeat && this.cancelledKeys.has(keyCode)) return;
        this.cancelledKeys.delete(keyCode);

        this.focusVisible.set(true);

        if (this.readonly()) {
            this.showKeyboardTooltip(index);

            return;
        }

        this.finishMarkAnimation();
        if (this.keyboardStart === undefined) this.keyboardStart = this.formValue;
        this.gestureKeys.add(keyCode);
        this.activeIndex.set(index);
        let direction = keyCode === RIGHT_ARROW || keyCode === UP_ARROW || keyCode === PAGE_UP ? 1 : -1;

        if (keyCode === RIGHT_ARROW || keyCode === LEFT_ARROW) {
            if (!this.vertical() && this.direction() === 'rtl') direction *= -1;
            if (this.reversed()) direction *= -1;
        } else if (this.vertical() && this.reversed() && (keyCode === UP_ARROW || keyCode === DOWN_ARROW)) {
            direction *= -1;
        }

        const isBigStep = keyCode === PAGE_UP || keyCode === PAGE_DOWN || event.shiftKey;
        const step = isBigStep ? this.bigStepSize() : this.bounds().step;
        let next = this.stepTarget(this.thumbValue(index), direction * step, isBigStep);

        if (keyCode === HOME) next = this.thumbMin(index);
        if (keyCode === END) next = this.thumbMax(index);
        const nextIndex = this.move(index, this.skipSwapGap(index, next));

        this.activeIndex.set(nextIndex);
        if (nextIndex !== index) this.focusThumb(nextIndex, 'keyboard', { preventScroll: true });
        this.showKeyboardTooltip(nextIndex);
    }

    protected onKeyUp(event: KeyboardEvent): void {
        if (NAVIGATION_KEYS.has(event.keyCode) && !this.cancelledKeys.delete(event.keyCode)) this.finishKeyboard();
    }

    protected onNativeInput(event: Event, index: number): void {
        const input = event.target as HTMLInputElement;

        if (this.disabled() || this.readonly()) {
            input.value = String(this.thumbValue(index));

            return;
        }

        if (this.pointer) return;
        this.finishMarkAnimation();
        const start = this.value();

        const current = this.thumbValue(index);
        // Assistive technology may request a percentage jump when the native input has no numeric step.
        const next =
            this.step() === null
                ? this.stepTarget(current, Math.sign(input.valueAsNumber - current), false)
                : input.valueAsNumber;

        const active = this.move(index, this.skipSwapGap(index, next));

        input.value = String(this.thumbValue(index));
        if (active !== index) this.focus({ preventScroll: true }, active);

        if (this.commitValue(start, 'input')) this.showKeyboardTooltip(active);
    }

    protected onThumbFocus(index: number): void {
        this.activeIndex.set(index);
        if (this.markAnimation?.index === index) return;

        this.finishMarkAnimation();
    }

    protected override finishInteraction(): void {
        this.finishMarkAnimation();
        this.finishKeyboard();
        if (this.pointer) this.cancelGesture();
        this.clearTooltip();
    }

    private nearest(value: number): number {
        const values = this.values();

        if (values.length === 1) return 0;
        const lower = Math.abs(this.position(values[0]) - this.position(value));
        const upper = Math.abs(this.position(values[1]) - this.position(value));

        if (lower === upper) {
            if (values[0] === values[1] && value !== values[0]) return value > values[0] ? 1 : 0;

            return this.activeIndex();
        }

        return lower < upper ? 0 : 1;
    }

    private pointerPosition(event: PointerEvent): number {
        const rect = this.rail()?.nativeElement.getBoundingClientRect();

        if (!rect) return 0;
        const size = this.vertical() ? rect.height : rect.width;

        return size <= 0 ? 0 : ((this.vertical() ? event.clientY - rect.top : event.clientX - rect.left) / size) * 100;
    }

    private valueAt(event: PointerEvent, offset = 0): number {
        let fraction = Math.max(0, Math.min(1, (this.pointerPosition(event) + offset) / 100));

        if (this.isFlipped()) fraction = 1 - fraction;

        return (
            this.scale()?.toValue(fraction) ?? this.bounds().min + fraction * (this.bounds().max - this.bounds().min)
        );
    }

    private updateFromPointer(value: number, origin: FocusOrigin): void {
        const index = this.activeIndex();
        const nextIndex = this.move(index, value);

        this.activeIndex.set(nextIndex);
        if (nextIndex !== index) this.focusThumb(nextIndex, origin, { preventScroll: true });
        this.revealTooltip(nextIndex, 'pointer');
    }

    private finishKeyboard(): void {
        if (this.keyboardStart === undefined) return;
        const start = this.keyboardStart;

        this.keyboardStart = undefined;
        this.gestureKeys.clear();
        this.commitValue(start, 'keyboard');
    }

    private releasePointer(): void {
        const pointer = this.pointer;

        this.pointer = null;
        this.dragging.set(false);
        if (!pointer) return;

        pointer.cleanup();
        if (pointer.surface.hasPointerCapture(pointer.id)) pointer.surface.releasePointerCapture(pointer.id);
    }

    private trackPointerEnd(surface: HTMLElement, showCursor: boolean): () => void {
        // After the surface is detached, capture loss targets the document. An early detach can also prevent capture.
        const unlisten = ['lostpointercapture', 'pointerup', 'pointercancel'].map((type) =>
            this.renderer.listen(
                this.document,
                type,
                (event: PointerEvent) => {
                    if (event.target === this.document || !surface.isConnected) this.onPointerCancel(event);
                },
                { capture: true }
            )
        );
        const cursorLayer = showCursor ? this.showDragCursor(surface) : undefined;

        return () => {
            for (const stop of unlisten) stop();
            cursorLayer?.remove();
            if (cursorLayer) surface.classList.remove('kbq-slider__surface_drag-cursor');
        };
    }

    private showDragCursor(surface: HTMLElement): HTMLElement {
        // Keep hit testing above shadow trees and iframes while pointer capture routes the drag to the surface.
        const layer = this.document.createElement('div');

        layer.className = 'kbq-slider__drag-cursor';
        layer.setAttribute('aria-hidden', 'true');
        surface.classList.add('kbq-slider__surface_drag-cursor');

        if (typeof layer.showPopover === 'function') {
            layer.setAttribute('popover', 'manual');
            surface.append(layer);
            layer.showPopover();
        } else {
            this.document.body.append(layer);
        }

        return layer;
    }

    private cancelGesture(): void {
        this.finishMarkAnimation();
        const start = this.pointer ? this.pointer.start : this.keyboardStart;

        this.releasePointer();
        this.keyboardStart = undefined;
        this.gestureKeys.clear();
        if (start !== undefined) this.restoreSelection(start);
        this.clearTooltip();
    }

    private revealTooltip(index: number, origin: SliderTooltipOrigin): void {
        if (this.disabled() || !this.showTooltip()) return;

        clearTimeout(this.tooltipShowTimer);
        clearTimeout(this.tooltipHideTimer);
        this.tooltipOrigin = origin;
        this.tooltipIndex.set(index);
    }

    private showKeyboardTooltip(index: number): void {
        if (!this.showTooltip() || this.disabled()) return;

        this.keyboardTooltipIndex = index;
        this.revealTooltip(index, 'keyboard');
    }

    private schedulePointerTooltipHide(): void {
        if (this.tooltipOrigin !== 'pointer') return;

        clearTimeout(this.tooltipHideTimer);
        this.tooltipHideTimer = setTimeout(() => this.hideTooltip(), POINTER_TOOLTIP_HIDE_DELAY);
    }

    protected hover(index: number, event: PointerEvent): void {
        if (
            event.pointerType === 'touch' ||
            !this.showTooltip() ||
            this.disabled() ||
            this.pointer ||
            this.markAnimation
        )
            return;

        if (this.tooltipOrigin === 'hover') {
            this.revealTooltip(index, 'hover');

            return;
        }

        if (this.tooltipIndex() === index) {
            // Releasing pointer capture can generate pointerenter without the pointer moving.
            if (
                this.tooltipOrigin !== 'pointer' ||
                (this.pointerRelease?.x === event.clientX && this.pointerRelease.y === event.clientY)
            )
                return;

            this.revealTooltip(index, 'hover');

            return;
        }

        clearTimeout(this.tooltipShowTimer);
        this.tooltipShowTimer = setTimeout(() => this.revealTooltip(index, 'hover'), KBQ_TOOLTIP_DEFAULT_ENTER_DELAY);
    }

    protected leave(index: number): void {
        this.pointerRelease = undefined;
        clearTimeout(this.tooltipShowTimer);
        if (this.tooltipOrigin !== 'hover' || this.tooltipIndex() !== index) return;

        clearTimeout(this.tooltipHideTimer);
        this.tooltipHideTimer = setTimeout(() => {
            if (this.keyboardTooltipIndex === null) this.clearTooltip();
            else this.revealTooltip(this.keyboardTooltipIndex, 'keyboard');
        }, HOVER_TOOLTIP_HANDOFF_DELAY);
    }

    protected onTooltipVisibility(index: number, visible: boolean): void {
        if (!visible) {
            if (this.tooltipHover?.index === index) {
                this.tooltipHover.unlisten();
                this.tooltipHover = undefined;
            }

            if (this.tooltipIndex() === index) this.clearTooltip();

            return;
        }

        const pane = this.tooltips()[index]?.overlayRef?.overlayElement;

        if (!pane || this.tooltipIndex() !== index) return;
        this.tooltipHover?.unlisten();
        const unlistenEnter = this.renderer.listen(pane, 'pointerenter', () => {
            if (this.tooltipOrigin === 'hover' && this.tooltipIndex() === index) clearTimeout(this.tooltipHideTimer);
        });
        const unlistenLeave = this.renderer.listen(pane, 'pointerleave', () => this.leave(index));

        this.tooltipHover = {
            index,
            unlisten: () => {
                unlistenEnter();
                unlistenLeave();
            }
        };
    }

    protected finishMarkAnimation(): void {
        const motion = this.markAnimation;

        if (!motion) return;
        this.markAnimation = undefined;
        motion.render?.destroy();
        if (motion.frame !== undefined) this.window.cancelAnimationFrame(motion.frame);
        for (const animation of motion.animations) animation.cancel();
        for (const { element, property } of motion.fillSizes) element.style.removeProperty(property);
        this.animateMark.set(false);
    }

    protected selectMark(value: number): void {
        if (this.pointer || !this.isMarkLabelSelectable(value)) return;

        this.finishKeyboard();
        const index = this.nearest(value);

        // Focusing the thumb can commit a draft in the enclosing numeric editor.
        this.focus({ preventScroll: true }, index);
        const start = this.formValue;
        const selection = this.value();
        const next = this.selectionAtMark(selection, value);

        if (!next || (!this.empty() && sliderEqual(selection, next.value))) return;

        this.keyboardTooltipIndex = null;
        this.prepareMarkAnimation(next.index);
        this.changeValue(next.value);
        if (next.index !== index) this.focus({ preventScroll: true }, next.index);

        if (!this.markAnimation) {
            this.revealTooltip(next.index, 'pointer');
            this.schedulePointerTooltipHide();
        }

        this.commitValue(start, 'pointer');
    }

    private selectionAtMark(start: KbqSliderValue, value: number) {
        const next = sliderMove(start, this.nearest(value), value, this.settings(), this.thumbCollisionBehavior());
        const thumbValue = typeof next.value === 'number' ? next.value : next.value[next.index];

        return thumbValue === value ? next : undefined;
    }

    private prepareMarkAnimation(index: number): void {
        const rail = this.rail()?.nativeElement;

        if (
            !this.platform.isBrowser ||
            typeof rail?.animate !== 'function' ||
            this.animationsDisabled ||
            runInInjectionContext(this.injector, kbqAnimationsDisabled)
        ) {
            this.finishMarkAnimation();

            return;
        }

        const vertical = this.vertical();
        const snapshots = Array.from(rail.querySelectorAll<HTMLElement>('.kbq-slider__thumb, .kbq-slider__fill')).map(
            (element) => ({ element, before: element.getBoundingClientRect() })
        );

        // Take the measurements before cancelling so a second click starts at the current visual position.
        this.finishMarkAnimation();
        if (this.tooltipIndex() !== index || !this.tooltips()[index]?.overlayRef?.hasAttached()) this.clearTooltip();

        const motion: SliderMarkAnimation = { index, animations: [], fillSizes: [] };

        this.markAnimation = motion;
        this.animateMark.set(true);
        motion.render = afterNextRender(() => this.playMarkAnimation(motion, snapshots, vertical), {
            injector: this.injector
        });
    }

    private playMarkAnimation(motion: SliderMarkAnimation, snapshots: SliderMarkSnapshot[], vertical: boolean): void {
        const geometry = snapshots.map(({ element, before }) => ({
            element,
            before,
            after: element.getBoundingClientRect()
        }));

        for (const { element, before, after } of geometry) {
            const start = vertical ? before.top : before.left;
            const end = vertical ? after.top : after.left;
            const translate = (distance: number): string => (vertical ? '0px ' + distance + 'px' : distance + 'px');

            if (element.classList.contains('kbq-slider__thumb')) {
                if (start !== end) {
                    motion.animations.push(
                        element.animate({ translate: [translate(start - end), '0px'] }, MARK_ANIMATION_TIMING)
                    );
                }

                continue;
            }

            const from = vertical ? before.height : before.width;
            const to = vertical ? after.height : after.width;

            if ((from === 0 && to === 0) || (start === end && from === to)) continue;

            // Keep enough of the fill laid out to collapse it all the way to zero with transforms.
            const size = Math.max(from, to);

            if (size > to) {
                const property = vertical ? 'min-height' : 'min-width';

                element.style.setProperty(property, size + 'px');
                motion.fillSizes.push({ element, property });
            }

            const scale = (length: number): string => (vertical ? '1 ' + length / size : length / size + ' 1');

            // Interpolate both ends together. A fixed outer end stays fixed even when the fill collapses.
            motion.animations.push(
                element.animate(
                    {
                        translate: [translate(start - end + (from - size) / 2), translate((to - size) / 2)],
                        scale: [scale(from), scale(to)]
                    },
                    MARK_ANIMATION_TIMING
                )
            );
        }

        const complete = (): void => {
            if (this.markAnimation !== motion) return;

            this.finishMarkAnimation();

            if (this.focused() && this.activeIndex() === motion.index) {
                this.revealTooltip(motion.index, 'pointer');
                this.schedulePointerTooltipHide();
            }

            this.tooltips()[motion.index]?.overlayRef?.updatePosition();
        };

        if (!motion.animations.length) return complete();

        this.followMarkTooltip(motion);
        void Promise.allSettled(motion.animations.map(({ finished }) => finished)).then(complete);
    }

    private followMarkTooltip(motion: SliderMarkAnimation): void {
        const overlay = this.tooltips()[motion.index]?.overlayRef;

        if (this.markAnimation !== motion || this.tooltipIndex() !== motion.index || !overlay?.hasAttached()) return;

        overlay.updatePosition();
        motion.frame = this.window.requestAnimationFrame(() => this.followMarkTooltip(motion));
    }

    override writeValue(value: KbqSliderValue | null): void {
        this.releasePointer();
        this.keyboardStart = undefined;
        this.gestureKeys.clear();
        this.clearTooltip();
        this.finishMarkAnimation();
        super.writeValue(value);
    }

    private clearTooltip(): void {
        clearTimeout(this.tooltipShowTimer);
        clearTimeout(this.tooltipHideTimer);
        this.keyboardTooltipIndex = null;
        this.hideTooltip();
    }

    private hideTooltip(): void {
        this.pointerRelease = undefined;
        this.tooltipOrigin = undefined;
        this.tooltipIndex.set(null);
    }
}
