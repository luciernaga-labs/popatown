export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      ['feat', 'fix', 'docs', 'refactor', 'test', 'perf', 'style', 'build', 'chore'],
    ],
    'header-max-length': [2, 'always', 72],
    // Permite empezar con un nombre propio: "feat: Popayán de noche".
    'subject-case': [0],
    'body-empty': [2, 'always'],
    'footer-empty': [2, 'always'],
  },
};
