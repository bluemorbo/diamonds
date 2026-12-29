// Lint rules for the readability and functional style in docs/decisions/0004-stack.md that oxlint does not include.

type Position = Readonly<{ line: number }>;
type Node = Readonly<{
  type: string;
  kind?: string;
  consequent?: Node;
  loc: Readonly<{ start: Position; end: Position }>;
}>;
type Context = Readonly<{ report: (problem: Readonly<{ node: Node; message: string }>) => void }>;

const banned = (message: string, ...types: readonly string[]) => ({
  create: (context: Context) =>
    Object.fromEntries(
      types.map((type) => [
        type,
        (node: Node): void => {
          context.report({ node, message });
        },
      ]),
    ),
});

export default {
  meta: { name: 'functional' },
  rules: {
    // The built-in "curly" rule requires braces. This also requires the body to be on its own lines.
    'no-inline-if': {
      create: (context: Context) => ({
        IfStatement: ({ consequent }: Node): void => {
          if (consequent === undefined) {
            return;
          }

          const { start, end } = consequent.loc;

          if (consequent.type === 'BlockStatement' && start.line === end.line) {
            context.report({ node: consequent, message: 'Put the body of the if on its own lines.' });
          }
        },
      }),
    },
    'no-let': {
      create: (context: Context) => ({
        VariableDeclaration: (node: Node): void => {
          if (node.kind === 'let') {
            context.report({ node, message: 'Use const: data is never reassigned.' });
          }
        },
      }),
    },
    'no-mutation': banned(
      'Return a new value instead of changing an existing one.',
      'AssignmentExpression',
      'UpdateExpression',
    ),
    'no-loops': banned(
      'Use map, filter or reduce instead of a loop.',
      'ForStatement',
      'ForInStatement',
      'ForOfStatement',
      'WhileStatement',
      'DoWhileStatement',
    ),
    'no-class': banned('Use plain functions and data instead of a class.', 'ClassDeclaration', 'ClassExpression'),
  },
};
