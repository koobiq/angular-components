import {
    type AST,
    ASTWithSource,
    Binary,
    BindingType,
    Conditional,
    Interpolation,
    Lexer,
    LiteralArray,
    LiteralMap,
    LiteralPrimitive,
    ParenthesizedExpression,
    ParseLocation,
    Parser,
    ParseSourceFile,
    ParseSourceSpan,
    TemplateLiteral
} from '@angular-eslint/bundled-angular-compiler';
import type { AST as ESLintAST, Linter, Rule } from 'eslint';
import { layoutClasses } from '../../packages/schematics/src/migrations/layout-class-prefix/layout-classes';

function staticString(expression: AST): string | undefined {
    if (expression instanceof ParenthesizedExpression) return staticString(expression.expression);
    if (expression instanceof LiteralPrimitive && typeof expression.value === 'string') return expression.value;
    if (!(expression instanceof Binary) || expression.operation !== '+') return;

    const left = staticString(expression.left);
    const right = staticString(expression.right);

    return left !== undefined && right !== undefined ? left + right : undefined;
}

function classValues(expression: AST): string[] {
    if (expression instanceof ASTWithSource) return classValues(expression.ast);
    if (expression instanceof ParenthesizedExpression) return classValues(expression.expression);
    const literal = staticString(expression);

    if (literal !== undefined) return [literal];
    if (expression instanceof LiteralArray) return expression.expressions.flatMap(classValues);
    if (expression instanceof LiteralMap)
        return expression.keys.flatMap((key) => (key.kind === 'property' ? [key.key] : []));
    if (expression instanceof Conditional)
        return [...classValues(expression.trueExp), ...classValues(expression.falseExp)];
    if (expression instanceof Binary && expression.operation === '&&') return classValues(expression.right);

    if (expression instanceof Binary && ['||', '??'].includes(expression.operation)) {
        return [...classValues(expression.left), ...classValues(expression.right)];
    }

    // Keep a dynamic part inside its class token so "flex{{suffix}}" does not match "flex".
    if (expression instanceof Interpolation) return [expression.strings.join('\uFFFC')];
    if (expression instanceof TemplateLiteral) return [expression.elements.map((part) => part.text).join('\uFFFC')];

    return [];
}

const hostEntry =
    'Decorator > CallExpression[callee.name=/^(Component|Directive)$/] > ObjectExpression > ' +
    'Property:matches([key.name="host"], [key.value="host"]) > ObjectExpression > Property';

const noLayoutClasses: Rule.RuleModule = {
    meta: {
        type: 'problem',
        schema: [],
        messages: {
            layoutClass:
                'Define the layout in the component stylesheet. The "{{name}}" utility requires the application to import layout-flex.'
        }
    },
    create(context) {
        function check(loc: ESLintAST.SourceLocation, values: string[]) {
            const names = new Set(values.flatMap((value) => value.split(/\s+/)));

            for (const name of names) {
                if (layoutClasses.has(name.replace(/^kbq-/, ''))) {
                    context.report({ loc, messageId: 'layoutClass', data: { name } });
                }
            }
        }

        return {
            'TextAttribute[name=/^(class|ngClass)$/]'(node: { loc: ESLintAST.SourceLocation; value: string }) {
                check(node.loc, [node.value]);
            },
            BoundAttribute(node: {
                loc: ESLintAST.SourceLocation;
                name: string;
                __originalType: BindingType;
                value: AST;
            }) {
                if (node.__originalType === BindingType.Class) {
                    check(node.loc, [node.name]);
                } else if (
                    (node.__originalType === BindingType.Property && ['class', 'ngClass'].includes(node.name)) ||
                    (node.__originalType === BindingType.Attribute && node.name === 'class')
                ) {
                    check(node.loc, classValues(node.value));
                }
            },
            [hostEntry](node: Rule.Node) {
                if (node.type !== 'Property' || node.computed || !node.loc) return;
                const { key, value } = node;
                const name = key.type === 'Identifier' ? key.name : key.type === 'Literal' ? key.value : undefined;

                if (typeof name !== 'string') return;

                const boundClass = /^\[class\.([\w-]+)\]$/.exec(name);

                if (boundClass) {
                    check(node.loc, [boundClass[1]!]);

                    return;
                }

                const text =
                    value.type === 'Literal'
                        ? value.value
                        : value.type === 'TemplateLiteral' && !value.expressions.length
                          ? value.quasis[0]?.value.cooked
                          : undefined;

                if (typeof text !== 'string') return;

                if (name === 'class') {
                    check(node.loc, [text]);
                } else if (name === '[class]' || name === '[attr.class]') {
                    const start = new ParseLocation(new ParseSourceFile(text, context.filename), 0, 0, 0);
                    const span = new ParseSourceSpan(start, start.moveBy(text.length));

                    check(node.loc, classValues(new Parser(new Lexer()).parseBinding(text, span, 0)));
                }
            }
        } as Rule.RuleListener;
    }
};

export const noLayoutClassesConfig: Linter.Config = {
    name: 'koobiq/no-layout-classes',
    files: ['packages/{components,components-experimental}/**/*.{html,ts}'],
    ignores: [
        '**/{e2e,*.spec,*.spec-helper,*.playwright-spec}.{ts,html}',
        '**/{e2e,*.spec,*.spec-helper,*.playwright-spec}.ts/**',
        '**/testing/**'
    ],
    plugins: { koobiq: { rules: { 'no-layout-classes': noLayoutClasses } } },
    rules: { 'koobiq/no-layout-classes': 'error' }
};
