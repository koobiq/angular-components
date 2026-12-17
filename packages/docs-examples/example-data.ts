// The example-module file will be auto-generated. As soon as the
// examples are being compiled, the module file will be generated.
import { EXAMPLE_COMPONENTS } from './example-module';

/**
 * Example data with information about component name, selector, files used in
 * example, and path to examples.
 */
export class ExampleData {
    /** Description of the example. */
    description = '';

    /** List of files that are part of this example. */
    exampleFiles: string[] = [];

    /** Files shared with other examples via relative imports, needed to compile the example
     *  (e.g. in StackBlitz) but not shown as a tab of its own in the docs source viewer,
     *  except `l10n.ts`, which the live-example viewer shows as the `l10n` tab. */
    localImportFiles: string[] = [];

    /** Selector name of the example component. */
    selectorName = '';

    /** Name of the file that contains the example component. */
    indexFilename = '';

    /** Name of the example component. */
    componentName = '';

    /** Whether the catalogue knows the key: every field above is filled only then. */
    isKnown = false;

    constructor(example: string) {
        if (!example || !Object.hasOwn(EXAMPLE_COMPONENTS, example)) {
            return;
        }

        this.isKnown = true;

        const { componentName, files, localImportFiles, selector, primaryFile, title } = EXAMPLE_COMPONENTS[example]!;
        const exampleName = example.replace(/(?:^\w|\b\w)/g, (letter) => letter.toUpperCase());

        this.exampleFiles = files;
        this.localImportFiles = localImportFiles;
        this.selectorName = selector;
        this.indexFilename = primaryFile;

        this.description = title || exampleName.replace(/-+/g, ' ') + ' Example';
        this.componentName = componentName;
    }
}
