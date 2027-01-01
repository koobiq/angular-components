import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DOCS_NEXT_COMPONENTS } from '../data/components';
import { docsNextFrameworkTitle } from '../data/site';
import { DocsNextSiteState } from '../services/site-state';
import { DocsNextPageLayout } from '../ui/page-layout';

/**
 * Every component in alphabetical order; the ones missing in the selected framework are grey cards leading to the
 * stub (spec/components/components.md). SVG previews come in stage 3.
 */
@Component({
    selector: 'docs-next-components-grid-page',
    imports: [RouterLink, DocsNextPageLayout],
    template: `
        <docs-next-page-layout [wide]="true" [withActions]="false" [withToc]="false">
            <div class="docs-next-catalog-header kbq-markdown kbq-markdown_size_big">
                <h1 class="kbq-markdown__h1">{{ title() }}</h1>
            </div>

            <ul class="docs-next-grid">
                @for (component of components; track component.id) {
                    <li>
                        <a
                            class="docs-next-grid__card"
                            [class.docs-next-grid__card_unavailable]="!component[state.framework()]"
                            [routerLink]="state.link('components', component.id)"
                        >
                            <span class="docs-next-grid__preview" aria-hidden="true"></span>
                            <span class="docs-next-grid__title">{{ component.title }}</span>
                        </a>
                    </li>
                }
            </ul>
        </docs-next-page-layout>
    `,
    styles: `
        @media (min-width: 720px) {
            :host {
                /* Start where the centered article starts and let the grid use the space of its outline. */
                --outline-space: var(--docs-next-toc-width);
                --docs-next-column-start: max(0px, (100% - var(--docs-next-text-width) - var(--outline-space)) / 2);
            }
        }

        .docs-next-grid {
            --column-gap: var(--kbq-size-l);
            --card-padding: calc(var(--column-gap) / 2);

            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(calc(200px + var(--column-gap)), 1fr));
            margin: calc(var(--kbq-size-xl) - var(--kbq-size-s)) calc(-1 * var(--card-padding))
                calc(-1 * var(--kbq-size-s));
            padding: 0;
            list-style: none;
        }

        @media (width > 1024px) {
            .docs-next-grid {
                margin-top: var(--kbq-size-xxs);
            }
        }

        @media (min-width: 720px) and (max-width: 1024px) {
            :host {
                --docs-next-page-padding-inline: var(--kbq-size-xxl);
                --outline-space: calc(
                    var(--docs-next-toc-rail-width) + var(--kbq-size-l) - var(--docs-next-page-padding-inline)
                );
            }

            .docs-next-grid {
                margin-top: calc(var(--kbq-size-xxl) - var(--kbq-size-s));
            }
        }

        @media (max-width: 719.98px) {
            .docs-next-grid {
                --column-gap: var(--kbq-size-m);

                grid-template-columns: repeat(2, minmax(0, 1fr));
            }
        }

        .docs-next-grid > li {
            display: grid;
        }

        .docs-next-grid__card {
            display: flex;
            flex-direction: column;
            gap: var(--kbq-size-s);
            padding: var(--kbq-size-s) var(--card-padding);
            color: var(--kbq-foreground-contrast);
            text-decoration: none;
            outline: none;
        }

        .docs-next-grid__preview {
            display: block;
            aspect-ratio: 1.91 / 1;
            border: 1px solid var(--kbq-line-contrast-less);
            border-radius: var(--kbq-size-m);
            background: var(--kbq-background-bg-secondary);
        }

        .docs-next-grid__card:hover .docs-next-grid__preview {
            border-color: var(--kbq-line-contrast-fade);
        }

        .docs-next-grid__card:focus-visible .docs-next-grid__preview {
            border-color: transparent;
            outline: 2px solid var(--kbq-states-line-focus-theme);
        }

        .docs-next-grid__title {
            font-size: var(--kbq-typography-text-normal-medium-font-size);
            font-weight: var(--kbq-typography-text-normal-medium-font-weight);
            line-height: var(--kbq-typography-text-normal-medium-line-height);
        }

        .docs-next-grid__card_unavailable:not(:hover) {
            color: var(--kbq-foreground-contrast-secondary);
        }

        .docs-next-grid__card_unavailable:not(:hover, :focus-visible) .docs-next-grid__preview {
            opacity: 0.5;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DocsNextComponentsGridPage {
    protected readonly state = inject(DocsNextSiteState);

    protected readonly components = DOCS_NEXT_COMPONENTS;
    protected readonly title = computed(() =>
        this.state.t('componentsTitle', { framework: docsNextFrameworkTitle(this.state.framework()) })
    );
}
