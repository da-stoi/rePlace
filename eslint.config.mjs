import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import tseslint from 'typescript-eslint'
import unusedImports from 'eslint-plugin-unused-imports'
import prettier from 'eslint-config-prettier/flat'

export default defineConfig([
  ...nextVitals,

  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.json', './renderer/tsconfig.json'],
        tsconfigRootDir: import.meta.dirname
      }
    },
    plugins: {
      'unused-imports': unusedImports
    },
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': 'off',

      'unused-imports/no-unused-imports': 'error',
      'unused-imports/no-unused-vars': [
        'warn',
        {
          vars: 'all',
          varsIgnorePattern: '^_',
          args: 'after-used',
          argsIgnorePattern: '^_'
        }
      ],

      'no-multiple-empty-lines': ['error', { max: 1 }],

      'react/jsx-sort-props': [
        'error',
        {
          callbacksLast: true,
          shorthandFirst: true,
          noSortAlphabetically: true,
          reservedFirst: true
        }
      ],

      camelcase: ['error', { properties: 'always' }],

      '@typescript-eslint/naming-convention': [
        'error',
        {
          selector: 'variableLike',
          format: ['camelCase', 'PascalCase'],
          leadingUnderscore: 'allow'
        }
      ],

      '@typescript-eslint/no-floating-promises': 'off',
      'react/jsx-no-useless-fragment': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      'react/jsx-boolean-value': ['error', 'never'],
      'no-template-curly-in-string': 'error',
      'react/no-danger': 'warn',
      '@typescript-eslint/no-unsafe-assignment': 'warn',
      '@typescript-eslint/no-unsafe-return': 'warn'
    }
  },

  prettier,

  globalIgnores([
    '**/.next/**',
    '**/node_modules/**',
    '**/dist/**',
    '**/app/**',
    '!renderer/app/**',
    '**/.husky/**',
    '**/.vscode/**',
    '**/*.md',
    '**/*.mdx'
  ])
])
