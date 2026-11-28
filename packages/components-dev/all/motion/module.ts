import { ChangeDetectionStrategy, Component, signal, WritableSignal } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';

type ToastAnimation = 'entering' | 'leaving';

type ToastPhase = ToastAnimation | 'shown' | 'hidden';

@Component({
    selector: 'dev-motion-app',
    imports: [KbqButtonModule],
    templateUrl: './template.html',
    styleUrl: './styles.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { lang: 'ru' }
})
export class DevMotionApp {
    protected readonly toggleOn = signal(false);
    protected readonly actionsOpen = signal(false);
    protected readonly toastRun = signal(0);
    protected readonly versions = [
        { name: 'before', label: 'Было', toastPhase: signal<ToastPhase>('hidden') },
        { name: 'after', label: 'Стало', toastPhase: signal<ToastPhase>('hidden') }
    ] as const;

    protected playToast(phase: ToastAnimation): void {
        for (const version of this.versions) {
            version.toastPhase.set(phase);
        }

        // A new element restarts the keyframes even when the same control is pressed again mid-animation.
        this.toastRun.update((run) => run + 1);
    }

    protected finishToast(run: number, phase: WritableSignal<ToastPhase>): void {
        if (run === this.toastRun()) {
            phase.update((current) => (current === 'entering' ? 'shown' : 'hidden'));
        }
    }
}
