import {
  visit,
  TypeInfo,
  visitWithTypeInfo,
  isObjectType,
  isNonNullType,
  isListType,
} from 'graphql';
import type { DocumentNode, GraphQLSchema, GraphQLOutputType } from 'graphql';

const unwrapType = (type: GraphQLOutputType): GraphQLOutputType => {
  return isNonNullType(type) || isListType(type) ? unwrapType(type.ofType) : type;
};

export const getMutationTypes = (document: DocumentNode, schema: GraphQLSchema): string[] => {
  const typeNames = new Set<string>();
  const typeInfo = new TypeInfo(schema);

  visit(
    document,
    visitWithTypeInfo(typeInfo, {
      // eslint-disable-next-line sonarjs/function-name -- GraphQL visitor keys use AST node names.
      Field: () => {
        const fieldDefinition = typeInfo.getFieldDef();
        if (!fieldDefinition) {
          return;
        }
        const returnType = unwrapType(fieldDefinition.type);
        if (isObjectType(returnType)) {
          typeNames.add(returnType.name);
        }
      },
      // eslint-disable-next-line sonarjs/function-name -- GraphQL visitor keys use AST node names.
      OperationDefinition: (node) => {
        // Returning false skips non-mutation operations.
        return node.operation === 'mutation' ? undefined : false;
      },
    }),
  );

  return [...typeNames];
};
