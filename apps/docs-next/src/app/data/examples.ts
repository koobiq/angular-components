import { docsGetItems } from '../../../../docs/src/app/structure';
import { DOCS_NEXT_COMPONENTS } from './components';

const guideIds: Record<string, string> = {
    'date-formatter': 'formatter-date',
    validation: 'form-validation'
};

/** Only published examples articles have a tab. Some other examples.*.mdx files are drafts. */
export const DOCS_NEXT_EXAMPLES = new Map<string, string>();

for (const { id, hasExamples } of docsGetItems()) {
    if (!hasExamples) continue;

    const page = DOCS_NEXT_COMPONENTS.find((component) => component.angular === id)?.id ?? guideIds[id];

    if (page) DOCS_NEXT_EXAMPLES.set(page, id);
}
