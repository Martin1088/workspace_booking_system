// ESLint flat config.
//
// Purpose: this config is an accessibility regression net, not a general style
// gate. The rules that matter are angular-eslint's template accessibility preset
// (`angular.configs.templateAccessibility`): alt-text, elements-content,
// label-has-associated-control, valid-aria, interactive-supports-focus,
// click-events-have-key-events, table-scope and the rest of the a11y set.
//
//   npm run lint        # everything, including the advisory warnings below
//   npm run lint:a11y   # templates only, errors only - this is the CI gate
//
// Why the split: every template in src/ passes the a11y rules, so they gate CI.
// The general TypeScript rules flag pre-existing style debt unrelated to
// accessibility; they stay visible as warnings rather than turning CI red.
//
// `processInlineTemplates` extracts inline `template:` strings so the template
// rules see them too, should one ever be added.

const eslint = require('@eslint/js');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

module.exports = tseslint.config(
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      '.angular/**',
      'coverage/**',
      'serve/**',
      'tools/**',
      'eslint.config.js',
      'karma.conf.js',
    ],
  },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommended,
      ...angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],

      // Advisory only - see the note at the top of the file.
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': 'warn',
      '@angular-eslint/prefer-inject': 'warn',
      '@angular-eslint/prefer-on-push-component-change-detection': 'warn',
      'no-irregular-whitespace': 'warn',
      'prefer-const': 'warn',
      '@typescript-eslint/no-wrapper-object-types': 'warn',
      '@typescript-eslint/no-unused-expressions': 'warn',
    },
  },
  {
    files: ['**/*.html'],
    extends: [
      ...angular.configs.templateRecommended,
      ...angular.configs.templateAccessibility,
    ],
  },
);
