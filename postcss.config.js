module.exports = {
  plugins: [
    require('postcss-import'),
    require('postcss-flexbugs-fixes'),
    require('postcss-preset-env')({
      autoprefixer: {
        flexbox: 'no-2009',
      },
      stage: 3,
      features: {
        'custom-properties': false,
      },
    }),
    require('postcss-normalize'),
    ...(process.env.NODE_ENV === 'production'
      ? [
          require('@fullhuman/postcss-purgecss')({
            content: ['./src/**/*.{js,jsx,ts,tsx}', './public/index.html'],
            defaultExtractor: (content) => content.match(/[A-Za-z0-9-_:/]+/g) || [],
            safelist: {
              standard: [/^(btn|form|input|select|textarea|label)/, /active/, /focus/, /hover/],
              deep: [/modal/, /dropdown/, /tooltip/],
              greedy: [/data-/, /aria-/],
            },
          }),
          require('cssnano')({
            preset: [
              'default',
              {
                discardComments: {
                  removeAll: true,
                },
                normalizeWhitespace: false,
              },
            ],
          }),
        ]
      : []),
  ],
};