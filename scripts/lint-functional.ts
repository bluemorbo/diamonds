// Lint rules for the functional style in docs/decisions/0004-stack.md that oxlint does not include.

type Node = Readonly<{ type: string; kind?: string; left?: Node }>;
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
    'no-let': {
      create: (context: Context) => ({
        VariableDeclaration: (node: Node): void => {
          if (node.kind === 'let') context.report({ node, message: 'Use const: data is never reassigned.' });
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
