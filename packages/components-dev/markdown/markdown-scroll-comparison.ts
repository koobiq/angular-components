import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqButtonToggleModule } from '@koobiq/components/button-toggle';
import { KbqMarkdown } from '@koobiq/components/markdown';
import { KbqScrollbarViewport } from '@koobiq/components/scrollbar';

@Component({
    selector: 'dev-markdown-scroll-comparison',
    imports: [NgTemplateOutlet, FormsModule, KbqButtonToggleModule, KbqMarkdown, KbqScrollbarViewport],
    template: `
        <h2>Прокрутка таблиц и кода</h2>
        <kbq-button-toggle-group aria-label="Размер статьи" [(ngModel)]="size">
            <kbq-button-toggle value="normal">Normal</kbq-button-toggle>
            <kbq-button-toggle value="big">Big</kbq-button-toggle>
        </kbq-button-toggle-group>

        <h3>1. Таблица без наложения, код с оверлеем</h3>
        <p>Таблица и код прокручиваются по горизонтали. Ползунок появляется при наведении или прокрутке.</p>
        <div class="dev-scroll-comparison-panel">
            <kbq-markdown [size]="size()" [markdownText]="tableAndCode" />
        </div>

        <h3>2. Отступы прокручиваемой таблицы</h3>
        <p>Область таблицы доходит до рамки, а крайние ячейки сохраняют отступ 24 px.</p>
        <div class="dev-scroll-comparison-panel kbq-markdown" [class.kbq-markdown_big]="size() === 'big'">
            <div class="kbq-markdown__output">
                <p class="kbq-markdown__p">{{ introduction }}</p>
                <div
                    kbqScrollbarViewport
                    class="kbq-markdown__table-scroll dev-scroll-comparison-edge"
                    tabindex="0"
                    role="region"
                    aria-label="Таблица до границ панели"
                >
                    <ng-container [ngTemplateOutlet]="table" />
                </div>
                <p class="kbq-markdown__p">{{ conclusion }}</p>
            </div>
        </div>

        <ng-template #table>
            <table class="kbq-markdown__table">
                <thead class="kbq-markdown__thead">
                    <tr class="kbq-markdown__tr">
                        @for (column of columns; track $index) {
                            <th class="kbq-markdown__th" scope="col">{{ column }}</th>
                        }
                    </tr>
                </thead>
                <tbody class="kbq-markdown__tbody">
                    @for (row of rows; track $index) {
                        <tr class="kbq-markdown__tr">
                            @for (cell of row; track $index) {
                                <td class="kbq-markdown__td">{{ cell }}</td>
                            }
                        </tr>
                    }
                </tbody>
            </table>
        </ng-template>
    `,
    styles: `
        dev-markdown-scroll-comparison {
            display: block;
            scroll-margin-top: 16px;
        }
        .dev-scroll-comparison-panel {
            padding: 24px;
            border: 1px solid var(--kbq-line-contrast-less);
        }
        .dev-scroll-comparison-panel .kbq-markdown__table {
            min-inline-size: 1600px;
            white-space: nowrap;
        }
        .dev-scroll-comparison-edge {
            max-width: none;
            margin-inline: -24px;
            padding-inline: 24px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class DevMarkdownScrollComparison {
    protected readonly size = signal<'normal' | 'big'>('normal');
    protected readonly columns = ['Сервис', 'Версия', 'Окружение', 'Состояние', 'Ответственный', 'Артефакт'];
    protected readonly rows = [
        ['Каталог сотрудников', '21.3.0', 'Рабочее', 'Доступен', 'Команда платформы', 'employee-directory-21.3.0.zip'],
        [
            'Хранилище документов',
            '21.3.0',
            'Рабочее',
            'Обновление запланировано',
            'Команда документов',
            'document-storage-21.3.0.zip'
        ],
        [
            'Сервис уведомлений',
            '21.2.4',
            'Тестовое',
            'Проверяется',
            'Команда коммуникаций',
            'notification-service-21.2.4.zip'
        ]
    ];
    protected readonly code =
        'const services = await client.getServices({ environment: "production", include: ["version", "status", "owner", "artifact"], sort: "updatedAt", direction: "descending" });';
    protected readonly introduction =
        'Перед публикацией проверь версии сервисов и состояние окружений. Таблица шире области статьи: прокрути её до последнего столбца.';
    protected readonly conclusion =
        'После проверки сохрани отчёт. Этот абзац показывает обычную границу текста и позволяет сравнить её с краями таблицы.';
    private readonly tableMarkdown = `| ${this.columns.join(' | ')} |\n| ${this.columns.map(() => '---').join(' | ')} |\n${this.rows.map((row) => `| ${row.join(' | ')} |`).join('\n')}`;
    protected readonly tableAndCode = `${this.tableMarkdown}\n\n\`\`\`\n${this.code}\n\`\`\``;
}
