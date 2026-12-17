import type {
    DocsApiEntry,
    DocsApiEntryPoint,
    DocsApiMember,
    DocsApiParam,
    DocsApiReturns,
    DocsApiTypeLink,
    DocsApiTypePart
} from '../../../apps/docs/src/app/components/api-page/api-page.types';
import {
    type ClassEntry,
    type DocEntry,
    EntryType,
    type FunctionEntry,
    type JsDocTagEntry,
    type MemberEntry,
    MemberType,
    type ParameterEntry,
    type PropertyEntry
} from './entities';
import { isDeprecatedEntry } from './entities/categorization';
import {
    flattenMembers,
    getEntryKind,
    getMemberBinding,
    getMemberDisplayType,
    getMemberName,
    groupEntries,
    hasMemberDetails,
    isOptionalMember,
    orderMembers,
    renderEntrySignature,
    withoutUndefined
} from './signature';
import { exampleAsMarkdown } from './transforms/example-markdown';
import { normalizeFunctionFields } from './transforms/normalize-function-fields';
import { renderJsDocMarkdown } from './transforms/render-jsdoc-markdown';

/** An empty list is left out: the data goes to the browser as it is. */
const nonEmpty = <T>(items: T[]): T[] | undefined => (items.length ? items : undefined);

/** Where an entry is documented: on the API tab of its entry point. */
export interface ApiEntryPage {
    /**
     * Tab identifier compared by `getTypeLink` (`@koobiq/components/core`, or the virtual subpackage id
     * `@koobiq/components/date-formatter` for a `core` subpackage so links stay scoped per API tab).
     */
    entryPoint: string;
    /** The API tab showing the entry point, without the locale: `components/core/api`. */
    page: string;
    /** Set on a constant or a function, which declares no type: a type names it only after `typeof`. */
    isValue?: boolean;
}

/** Where a declaration of Angular, its CDK or RxJS is documented: on the site of its library. */
export interface ExternalApiPage {
    url: string;
    /** Set on a constant or a function, as on an entry. */
    isValue?: boolean;
}

/** What the types of an entry link to. */
export interface TypeLinks {
    /** Where each entry the API tabs document is, and each declaration of another library, by its name. */
    pages: ReadonlyMap<string, ApiEntryPage | ExternalApiPage>;
    /**
     * Identifier of the API tab the types are on (`@koobiq/components/<packageName>`, including virtual
     * subpackage ids): compared with `ApiEntryPage.entryPoint` by `getTypeLink` to emit same-tab anchors.
     */
    entryPoint: string;
    /** The entry the types are shown in, which a link would only lead back to. */
    self: string;
}

/** A quoted string, taken whole so that a name inside it stays text, or an identifier. */
const TYPE_TOKEN = /(["'`])(?:\\[\s\S]|(?!\1)[^\\])*\1|[A-Za-z_$][\w$]*/g;

/** Where a name in a type leads: to the documentation of another library, or to a section of this tab or another. */
function getTypeLink(target: ApiEntryPage | ExternalApiPage, entryPoint: string): DocsApiTypeLink {
    if ('url' in target) return { url: target.url };

    return target.entryPoint === entryPoint ? {} : { page: target.page };
}

/**
 * The type in parts, the names of the entries documented on an API tab linked to their sections, and those of Angular,
 * its CDK and RxJS to their documentation. A name counts where it names a type: not inside a string, after the dot of
 * a member access (a spread is no access), or as the name of a field or a parameter, followed by a colon.
 * The name of a constant or a function counts only after `typeof`: anywhere else, `T` is a type parameter rather than
 * the key code.
 */
export function linkType(type: string, { pages, entryPoint, self }: TypeLinks): DocsApiTypePart[] {
    const parts: DocsApiTypePart[] = [];
    let textStart = 0;

    for (const { 0: token, index } of type.matchAll(TYPE_TOKEN)) {
        const target = pages.get(token);
        const before = type.slice(0, index).trimEnd();
        const isFieldName = /^\??:/.test(type.slice(index + token.length).trimStart()) && /(^|[{;,(])$/.test(before);
        const isTypeQuery = /\btypeof$/.test(before);
        const isMemberAccess = /(^|[^.])\.$/.test(before);

        if (!target || (target.isValue && !isTypeQuery) || token === self || isMemberAccess || isFieldName) continue;

        if (index > textStart) parts.push({ text: type.slice(textStart, index) });

        parts.push({ text: token, link: getTypeLink(target, entryPoint) });
        textStart = index + token.length;
    }

    return textStart < type.length ? [...parts, { text: type.slice(textStart) }] : parts;
}

interface Documented {
    description?: string;
    jsdocTags?: JsDocTagEntry[];
}

/** What an entry and a member are documented with alike: the deprecation, the description and the examples. */
function getDocs(
    { description, jsdocTags = [] }: Documented,
    context: string
): Pick<DocsApiEntry, 'deprecated' | 'description' | 'examples'> {
    const deprecated = jsdocTags.find(({ name }) => name === 'deprecated');
    const examples = jsdocTags
        .filter(({ name, comment }) => name === 'example' && comment.trim())
        .map(({ comment }) => renderJsDocMarkdown(exampleAsMarkdown(comment), `${context} @example`));

    return {
        deprecated: deprecated && {
            reason: nonEmpty(renderJsDocMarkdown(deprecated.comment, `${context} @deprecated`))
        },
        description: nonEmpty(renderJsDocMarkdown(description ?? '', context)),
        examples: nonEmpty(examples)
    };
}

/** Parameters with a description; the signature above lists every one of them. */
const getParams = (params: ParameterEntry[], context: string, links: TypeLinks): DocsApiParam[] =>
    params
        .filter(({ description }) => description?.trim())
        .map(({ name, type, isOptional, description }) => ({
            name: `${name}${isOptional ? '?' : ''}`,
            type: linkType(isOptional ? withoutUndefined(type) : type, links),
            description: renderJsDocMarkdown(description, `${context}(${name})`)
        }));

const getReturns = (
    { returnType, returnDescription }: FunctionEntry,
    context: string,
    links: TypeLinks
): DocsApiReturns | undefined =>
    returnDescription?.trim()
        ? {
              type: linkType(returnType, links),
              description: renderJsDocMarkdown(returnDescription, `${context} @returns`)
          }
        : undefined;

/** The parameters and the return value of a function or a method whose fields are normalized. */
const getCallDocs = (
    fn: FunctionEntry,
    context: string,
    links: TypeLinks
): Pick<DocsApiEntry, 'params' | 'returns'> => ({
    params: nonEmpty(getParams(fn.params, context, links)),
    returns: getReturns(fn, context, links)
});

function getMember(entryName: string, member: MemberEntry, links: TypeLinks): DocsApiMember {
    const context = `${entryName}.${member.name}`;
    const isMethod = member.memberType === MemberType.Method;
    // A method documented on its overloads keeps its text under `signatures[0]`.
    const documented = isMethod ? normalizeFunctionFields(member as MemberEntry & Partial<FunctionEntry>) : member;
    const type = getMemberDisplayType(member);

    return {
        id: `${entryName}-${member.name}`,
        name: getMemberName(member),
        binding: getMemberBinding(member),
        type: type ? linkType(type, links) : undefined,
        required: (member as PropertyEntry).isRequiredInput || undefined,
        optional: isOptionalMember(member) || undefined,
        ...getDocs(documented, context),
        ...(isMethod ? getCallDocs(documented as MemberEntry & FunctionEntry, context, links) : {})
    };
}

/** What an entry lists under its signature: its members, or the parameters and the return value of a function. */
function getDetails(entry: DocEntry, links: TypeLinks): Pick<DocsApiEntry, 'members' | 'params' | 'returns'> {
    switch (entry.entryType) {
        case EntryType.Constant:
            return {};
        case EntryType.Function:
            return getCallDocs(entry as FunctionEntry, entry.name, links);
        default: {
            // The members a reader may want explained, in the order the signature lists the ones the class declares,
            // and the fields of an object literal type after the member they belong to. A type alias has members
            // when it names an object literal.
            const members = flattenMembers(orderMembers((entry as ClassEntry).members ?? [])).filter(hasMemberDetails);

            return { members: nonEmpty(members.map((member) => getMember(entry.name, member, links))) };
        }
    }
}

function getEntry(entry: DocEntry, links: TypeLinks): DocsApiEntry {
    // A function documented on its overloads keeps its text under `signatures[0]`.
    const documented = entry.entryType === EntryType.Function ? normalizeFunctionFields(entry as FunctionEntry) : entry;

    return {
        name: entry.name,
        kind: getEntryKind(entry),
        ...getDocs(documented, entry.name),
        signature: renderEntrySignature(documented),
        ...getDetails(documented, links)
    };
}

/**
 * The API tab of one entry point as the data `DocsApiPage` renders: the entries in their groups, each ordered by
 * name, and the import of the NgModule. The module itself is not listed — it only re-exports what the page
 * already shows. The types in it link to the entries of `pages`.
 */
export function getApiEntryPoint(
    entries: DocEntry[],
    moduleName: string,
    packageName: string,
    pages: ReadonlyMap<string, ApiEntryPage | ExternalApiPage> = new Map(),
    entryPointPackage: string = packageName,
    primaryExport?: string
): DocsApiEntryPoint {
    const path = `@koobiq/${moduleName}/${entryPointPackage}`;
    const tabId = `@koobiq/${moduleName}/${packageName}`;
    // `core` declares a dozen of modules, and none of them is the one to import.
    const ngModule =
        packageName === 'core'
            ? undefined
            : entries.find((entry) => entry.entryType === EntryType.NgModule && !isDeprecatedEntry(entry));

    return {
        path,
        primaryExport: ngModule?.name ?? primaryExport,
        groups: groupEntries(entries).map(({ group: { id, title }, entries: grouped }) => ({
            id,
            title,
            entries: grouped.map((entry) => getEntry(entry, { pages, entryPoint: tabId, self: entry.name }))
        }))
    };
}
