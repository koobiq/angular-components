import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqMarkdown, type KbqMarkdownSize } from '@koobiq/components/markdown';
import { KbqSlider } from '@koobiq/components/slider';
import { devTypographyArticle } from './markdown-fixtures';

@Component({
    selector: 'dev-markdown-typography',
    imports: [KbqFormFieldModule, KbqMarkdown, KbqSlider],
    template: `
        <h2>Typography and container width</h2>
        <kbq-form-field class="dev-markdown-width">
            <kbq-label>
                <span>Maximum article width</span>
                <output aria-hidden="true">{{ formatWidth(width()) }}</output>
            </kbq-label>
            <kbq-slider
                [min]="320"
                [max]="fullWidthValue"
                [step]="1"
                [marks]="marks"
                [displayWith]="formatWidth"
                [(value)]="width"
            />
        </kbq-form-field>
        <div class="dev-markdown-comparison">
            @for (size of sizes; track size) {
                <section>
                    <h3>{{ size === 'normal' ? 'Normal' : 'Big' }}</h3>
                    <kbq-markdown
                        [size]="size"
                        [style.width]="width() === fullWidthValue ? '100%' : width() + 'px'"
                        [markdownText]="article"
                    />
                </section>
            }
        </div>
    `,
    styles: `
        kbq-label {
            display: flex;
            justify-content: space-between;
            gap: var(--kbq-size-s);
        }
        .dev-markdown-width {
            inline-size: 100%;
        }
        .dev-markdown-comparison {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(min(100%, 480px), 1fr));
            gap: 24px;
        }
        section {
            min-width: 0;
        }
        kbq-markdown {
            box-sizing: content-box;
            max-width: calc(100% - 2 * var(--kbq-size-l));
            padding: var(--kbq-size-l);
            outline: 1px solid var(--kbq-line-contrast-less);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DevMarkdownTypography {
    protected readonly sizes: KbqMarkdownSize[] = ['normal', 'big'];
    protected readonly fullWidthValue = 650;

    protected readonly formatWidth = (value: number): string =>
        value === this.fullWidthValue ? '100%' : `${value} px`;
    protected readonly marks = [320, 400, 480, 560, this.fullWidthValue].map((value) => ({
        value,
        label: this.formatWidth(value)
    }));
    protected readonly width = signal(this.fullWidthValue);
    protected readonly article = devTypographyArticle;
}
