import { ChangeDetectionStrategy, Component, signal, type WritableSignal } from '@angular/core';
import { FormsModule, type NgModel } from '@angular/forms';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqInputSlider, KbqSlider, type KbqSliderMark } from '@koobiq/components/slider';

type InputSliderVariant = {
    name: string;
    value: WritableSignal<number>;
    withFormField: boolean;
    marks: readonly KbqSliderMark[];
};

@Component({
    selector: 'dev-input-slider-variants',
    imports: [FormsModule, KbqFormFieldModule, KbqInputModule, KbqSlider, KbqInputSlider],
    template: `
        <section>
            <h3>Отдельные слайдер и поле ввода</h3>
            @for (example of separate; track example.name) {
                <div class="example-pair" [class.example-pair_with-label]="example.withFormField">
                    <kbq-form-field>
                        @if (example.withFormField) {
                            <kbq-label>Яркость экрана</kbq-label>
                        }
                        <kbq-slider
                            showTooltip
                            [aria-label]="example.name"
                            [marks]="example.marks"
                            [displayWith]="formatPercent"
                            [(value)]="example.value"
                        />
                        @if (example.withFormField) {
                            <kbq-hint>Значение от 0 до 100%</kbq-hint>
                        }
                    </kbq-form-field>
                    <kbq-form-field>
                        <input
                            #editor="ngModel"
                            kbqNumberInput
                            integer
                            [min]="0"
                            [max]="100"
                            [ngModel]="example.value()"
                            [ngModelOptions]="{ updateOn: 'blur' }"
                            [attr.aria-label]="example.name + ', значение'"
                            (ngModelChange)="updateValue(example.value, $event, editor)"
                        />
                        <span kbqSuffix>%</span>
                    </kbq-form-field>
                </div>
            }
        </section>
        <section>
            <h3>Встроенный Input Slider</h3>
            @for (example of embedded; track example.name) {
                @if (example.withFormField) {
                    <kbq-form-field>
                        <kbq-label>Яркость экрана</kbq-label>
                        <kbq-input-slider unit="%" [marks]="example.marks" [(value)]="example.value" />
                        <kbq-hint>Значение от 0 до 100%</kbq-hint>
                    </kbq-form-field>
                } @else {
                    <kbq-input-slider
                        unit="%"
                        [aria-label]="example.name"
                        [marks]="example.marks"
                        [(value)]="example.value"
                    />
                }
            }
        </section>
    `,
    styles: `
        :host {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
            align-items: start;
            gap: var(--kbq-size-xxl);
        }
        section {
            display: grid;
            gap: var(--kbq-size-l);
            min-width: 0;
        }
        h3 {
            margin: 0;
        }
        .example-pair {
            display: grid;
            grid-template-columns: minmax(0, 1fr) 88px;
            align-items: start;
            gap: var(--kbq-size-s);
        }
        .example-pair_with-label > kbq-form-field:last-child {
            margin-top: calc(var(--kbq-typography-text-normal-line-height) + var(--kbq-size-xs));
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DevInputSliderVariants {
    private readonly ticks = [0, 25, 50, 75, 100].map((value) => ({ value }));

    protected readonly formatPercent = (value: number): string => `${value}%`;
    private readonly labels = this.ticks.map(({ value }) => ({ value, label: this.formatPercent(value) }));
    protected readonly separate = this.createVariants();
    protected readonly embedded = this.createVariants();

    protected updateValue(value: WritableSignal<number>, draft: number | null, editor: NgModel): void {
        const next = draft === null ? value() : Math.max(0, Math.min(100, draft));

        value.set(next);
        if (next !== draft) editor.control.setValue(next, { emitViewToModelChange: false });
    }

    private createVariants(): InputSliderVariant[] {
        return [
            { name: 'Яркость экрана', value: signal(40), withFormField: false, marks: [] },
            { name: 'Яркость с подсказкой', value: signal(60), withFormField: true, marks: [] },
            { name: 'Яркость с отметками', value: signal(65), withFormField: false, marks: this.ticks },
            { name: 'Яркость с подписями отметок', value: signal(50), withFormField: true, marks: this.labels }
        ];
    }
}
