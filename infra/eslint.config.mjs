import tseslint from 'typescript-eslint';
import awscdk from 'eslint-plugin-awscdk';

export default tseslint.config(
  {
    ignores: ['node_modules/**', 'cdk.out/**', '*.js', '*.mjs'],
  },
  ...tseslint.configs.recommended,
  {
    files: ['bin/**/*.ts', 'lib/**/*.ts'],
    plugins: {
      awscdk,
    },
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-empty-object-type': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'awscdk/construct-constructor-property': 'error',
      'awscdk/no-mutable-property-of-props-interface': 'error',
      'awscdk/no-mutable-public-property-of-construct': 'error',
      'awscdk/no-unused-props': 'error',
      'awscdk/no-variable-construct-id': 'error',
      'awscdk/pascal-case-construct-id': 'error',
      'awscdk/require-passing-this': ['error', { allowNonThisAndDisallowScope: true }],
    },
  },
);
