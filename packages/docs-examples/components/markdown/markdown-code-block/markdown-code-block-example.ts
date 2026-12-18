import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqButtonToggleModule } from '@koobiq/components/button-toggle';
import { KbqMarkdown, type KbqMarkdownSize } from '@koobiq/components/markdown';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Markdown code block
 */
@Component({
    selector: 'markdown-code-block-example',
    imports: [KbqMarkdown, FormsModule, KbqButtonToggleModule],
    templateUrl: './markdown-code-block-example.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MarkdownCodeBlockExample {
    readonly markdownSource = signal(
        [
            '```html\n<!DOCTYPE html>\n<html lang="en">\n<head>\n    <meta charset="UTF-8">\n    <meta name="viewport" content="width=device-width, initial-scale=1.0">\n    <title>Koobiq</title>\n</head>\n<body>\n    <app></app>\n</body>\n</html>\n```',
            '```sql\nSELECT articles.title, authors.name, articles.published_at, articles.view_count FROM articles JOIN authors ON authors.id = articles.author_id WHERE articles.published_at IS NOT NULL ORDER BY articles.view_count DESC LIMIT 10;\n```',
            '```bash\nnpm install marked\n```'
        ].join('\n\n')
    );
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly size = signal<KbqMarkdownSize>('normal');
}
