import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['dist/**', 'node_modules/**', 'docs/**', '.agents/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    files: ['src/**/*.ts', 'tests/**/*.ts', 'vite.config.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  {
    files: ['src/domain/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['../ports/*', '../adapters/*', '../config/*', '../*', 'vite', 'vitest'],
              message: 'src/domain must remain pure and may only import from src/domain/*.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/domain/run/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '../../ports/*',
                '../../adapters/*',
                '../../config/*',
                '../../*',
                'vite',
                'vitest',
              ],
              message: 'src/domain/run must remain pure and may only import from src/domain/*.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/domain/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        'window',
        'document',
        'navigator',
        'location',
        'history',
        'localStorage',
        'sessionStorage',
        'AudioContext',
        'webkitAudioContext',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
        'setTimeout',
        'setInterval',
        'fetch',
        'HTMLElement',
        'HTMLCanvasElement',
        'CanvasRenderingContext2D',
        'PointerEvent',
        'KeyboardEvent',
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'Use injected deterministic PRNG state instead of Math.random().',
        },
        {
          object: 'Date',
          property: 'now',
          message: 'Inject dtMs via TICK intent instead of calling Date.now().',
        },
      ],
    },
  },
);
