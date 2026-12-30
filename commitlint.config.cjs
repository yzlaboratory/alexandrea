module.exports = {
  parserPreset: {
    parserOpts: {
      headerPattern: /^(.*)$/,
      headerCorrespondence: ['subject'],
    },
  },
  plugins: [
    {
      rules: {
        'subject-capitalised': ({ subject }) => [
          /^[A-Z]/.test((subject || '').trim()),
          'subject must start with a capital letter',
        ],
        'subject-imperative-mood': ({ subject }) => {
          const first = ((subject || '').trim().split(/\s+/)[0] || '').toLowerCase();
          const whitelist = /^(bring|ring|sing|string|spring|embed|feed|seed|speed|proceed|exceed|succeed|breed|bleed|need)$/;
          const looksPast = /(ed|ing)$/.test(first) && !whitelist.test(first);
          return [
            !looksPast,
            'subject should be imperative mood ("Add x", not "Added x")',
          ];
        },
      },
    },
  ],
  rules: {
    'subject-empty': [2, 'never'],
    'subject-capitalised': [2, 'always'],
    'subject-full-stop': [2, 'never', '.'],
    'header-max-length': [2, 'always', 50],
    'body-leading-blank': [2, 'always'],
    'footer-leading-blank': [2, 'always'],
    'body-max-line-length': [2, 'always', 72],
    'subject-imperative-mood': [1, 'always'],
  },
  helpUrl: 'https://cbea.ms/git-commit/',
};
