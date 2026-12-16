import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { KbqButtonToggleModule } from '@koobiq/components/button-toggle';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqLink } from '@koobiq/components/link';
import { KbqMarkdown, type KbqMarkdownSize } from '@koobiq/components/markdown';
import { KbqSlider } from '@koobiq/components/slider';
import { KbqTextareaModule } from '@koobiq/components/textarea';
import { devBlockArticle, devTypographyArticle } from './markdown-fixtures';

@Component({
    selector: 'dev-markdown-content',
    imports: [KbqButtonToggleModule, KbqFormFieldModule, KbqLink, KbqMarkdown, KbqSlider, KbqTextareaModule],
    template: `
        <h2>Article blocks and live content</h2>
        <div class="dev-markdown-controls">
            <div class="dev-markdown-size">
                <span id="dev-markdown-size-label">Size</span>
                <kbq-button-toggle-group
                    aria-labelledby="dev-markdown-size-label"
                    [value]="size()"
                    (valueChange)="size.set($event)"
                >
                    <kbq-button-toggle value="normal">Normal</kbq-button-toggle>
                    <kbq-button-toggle value="big">Big</kbq-button-toggle>
                </kbq-button-toggle-group>
            </div>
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
            <button kbqLink type="button" (click)="source.set(blocks)">Article blocks</button>
            <button kbqLink type="button" (click)="source.set(headings)">Headings</button>
        </div>
        <kbq-form-field class="dev-markdown-source">
            <kbq-label>Markdown source</kbq-label>
            <textarea
                #editor
                kbqTextarea
                canGrow="false"
                rows="12"
                [value]="source()"
                (input)="source.set(editor.value)"
            ></textarea>
        </kbq-form-field>
        <kbq-markdown
            [size]="size()"
            [style.width]="width() === fullWidthValue ? '100%' : width() + 'px'"
            [markdownText]="source()"
        />
    `,
    styles: `
        kbq-label {
            display: flex;
            justify-content: space-between;
            gap: var(--kbq-size-s);
        }
        .dev-markdown-controls {
            display: flex;
            flex-wrap: wrap;
            align-items: end;
            gap: 16px;
        }
        .dev-markdown-size {
            display: grid;
            gap: 8px;
        }
        .dev-markdown-width {
            inline-size: 100%;
        }
        .dev-markdown-source {
            inline-size: 100%;
            margin-block: 16px;
        }
        .dev-markdown-source textarea {
            font-family: var(--kbq-font-family-mono);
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
export class DevMarkdownContent {
    protected readonly size = signal<KbqMarkdownSize>('normal');
    protected readonly fullWidthValue = 650;

    protected readonly formatWidth = (value: number): string =>
        value === this.fullWidthValue ? '100%' : `${value} px`;
    protected readonly marks = [320, 400, 480, 560, this.fullWidthValue].map((value) => ({
        value,
        label: this.formatWidth(value)
    }));
    protected readonly width = signal(this.fullWidthValue);
    protected readonly blocks = devBlockArticle;
    protected readonly headings = devTypographyArticle;
    protected readonly source = signal(devBlockArticle);
}
