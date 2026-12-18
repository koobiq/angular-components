import type { ScrollStrategy } from '@angular/cdk/overlay';
import { InjectionToken, type Injector } from '@angular/core';
import type { KbqCanClose } from '@koobiq/components/core';

/** Injection token that can be used to access the data that was passed in to a sidepanel. */
export const KBQ_SIDEPANEL_DATA = new InjectionToken<any>('KbqSidepanelData');

export enum KbqSidepanelPosition {
    Right = 'right',
    Left = 'left',
    Top = 'top',
    Bottom = 'bottom'
}

export enum KbqSidepanelSize {
    Small = 'small',
    Medium = 'medium',
    Large = 'large'
}

export class KbqSidepanelConfig<D = any> {
    /** ID for the sidepanel. If omitted, a unique one will be generated. */
    id?: string;

    /**
     * Persists whether this sidepanel is open, under this key, so the application can bring it back on
     * the next visit — see `KbqSidepanelService.wasOpen()`.
     *
     * Omit it and nothing is persisted. The key is the opt-in because there is nothing else stable to
     * persist under: a sidepanel lives in an overlay, and `id` falls back to a counter that means
     * something different on every load.
     */
    stateSavingKey?: string;

    /** Whether the focus trap is active. Defaults to whether the sidepanel has a backdrop. */
    trapFocus?: boolean;

    /** capture focus on initialization. This option sets cdkTrapFocusAutoCapture. Defaults to `true`. */
    trapFocusAutoCapture?: boolean;

    /**
     * Accessible name of the sidepanel, used when no `kbq-sidepanel-header` names it and no
     * `ariaLabelledBy` is given.
     */
    ariaLabel?: string;

    /**
     * Id of the element that labels the sidepanel. When omitted, `kbq-sidepanel-header` labels the
     * sidepanel with its own title.
     */
    ariaLabelledBy?: string;

    /** Data being injected into the child component. */
    data?: D | null = null;
    position?: KbqSidepanelPosition = KbqSidepanelPosition.Right;
    size?: KbqSidepanelSize = KbqSidepanelSize.Medium;

    /** Lets the user drag the width of a left or right side panel. Defaults to `false`. Top and bottom ignore it. */
    resizable?: boolean = false;

    /** Minimum width in pixels while `resizable` is set. Defaults to `400`. */
    minWidth?: number = 400;

    /** Maximum width in pixels while `resizable` is set. Defaults to `960`. The viewport can make the limit lower. */
    maxWidth?: number = 960;

    /** Whether the sidepanel has a backdrop. */
    hasBackdrop?: boolean = true;
    backdropClass?: string;

    /** Whether the user can close the sidepanel by escape or clicking outside. The close button is not affected. */
    disableClose?: boolean = false;

    /**
     * Guard intercepting every close attempt, including the programmatic `close()`.
     * Returning `true` closes the panel, `false` keeps it open; async decisions are awaited.
     * Defaults to no guard: every close attempt is allowed.
     */
    canClose?: KbqCanClose;

    /** Custom class for the overlay pane. */
    overlayPanelClass?: string | string[] = '';

    /**
     * Injector used for the instantiation of the component to be attached.
     * Allows to pass a custom injector to provide a dependency injection hierarchy for the sidepanel content.
     */
    injector?: Injector;

    /**
     * Scroll strategy of the sidepanel overlay, resolved once when the sidepanel opens.
     * Defaults to blocking the page scroll for sidepanels with a backdrop and to repositioning for the rest.
     */
    scrollStrategy?: () => ScrollStrategy;
}
