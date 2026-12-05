import typescriptEslint from '@typescript-eslint/eslint-plugin';
import core from 'ultracite/eslint/core';

export default [
  ...core,
  {
    // This rule detects empty test files and should only run for tests.
    files: ['**/*.{ts,tsx,js,mjs,cjs}'],
    ignores: ['**/*.test.*', '**/*.spec.*', '**/__tests__/**'],
    rules: {
      'sonarjs/no-empty-test-file': 'off',
    },
  },
  {
    rules: {
      // Preserve the project's existing style policy during the toolchain upgrade.
      'sonarjs/shorthand-property-grouping': 'off',
      'unicorn/no-top-level-side-effects': ['error', { checkUnknownCalls: false }],
      'unicorn/prefer-minimal-ternary': [
        'error',
        { checkComputedMemberAccess: false, checkVaryingBase: false },
      ],
      'unicorn/prefer-ternary': [
        'error',
        'always',
        { checkComputedMemberAccess: false, checkVaryingBase: false },
      ],
    },
  },
  {
    ignores: ['**/*.js', '**/*.cjs', '**/*.mjs', 'package.json', 'tsconfig.json'],
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parserOptions: {
        project: false,
      },
    },
    rules: {
      ...typescriptEslint.configs['flat/disable-type-checked'].rules,
      'require-await': 'off',
    },
  },
  {
    files: ['src/index.ts', 'src/*/index.ts'],
    rules: {
      'unicorn/no-barrel-files': 'off',
    },
  },
  {
    files: ['src/**/*.ts'],
    rules: {
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-require-imports': 'off',
      '@typescript-eslint/no-unsafe-function-type': 'off',
      'arrow-body-style': 'off',
      'unicorn/consistent-arrow-return-style': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
    },
  },
  {
    files: ['tests/**/*.ts'],
    rules: {
      'arrow-body-style': 'off',
      'unicorn/consistent-arrow-return-style': 'off',
    },
  },
];
