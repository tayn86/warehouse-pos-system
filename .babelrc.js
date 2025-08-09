module.exports = {
  presets: [
    [
      '@babel/preset-env',
      {
        targets: {
          browsers: ['> 1%', 'not dead', 'not ie <= 11'],
        },
        useBuiltIns: 'usage',
        corejs: 3,
        modules: false, // Let webpack handle modules for tree shaking
        shippedProposals: true,
      },
    ],
    [
      '@babel/preset-react',
      {
        runtime: 'automatic', // Use new JSX transform
        development: process.env.NODE_ENV === 'development',
      },
    ],
    '@babel/preset-typescript',
  ],
  plugins: [
    '@babel/plugin-proposal-class-properties',
    '@babel/plugin-proposal-optional-chaining',
    '@babel/plugin-proposal-nullish-coalescing-operator',
    [
      '@babel/plugin-transform-runtime',
      {
        corejs: false,
        helpers: true,
        regenerator: true,
        useESModules: true,
      },
    ],
    // Development plugins
    ...(process.env.NODE_ENV === 'development'
      ? ['react-refresh/babel']
      : []),
    // Production optimizations
    ...(process.env.NODE_ENV === 'production'
      ? [
          ['transform-remove-console', { exclude: ['error', 'warn'] }],
          'babel-plugin-transform-react-remove-prop-types',
        ]
      : []),
  ],
  env: {
    test: {
      presets: [
        [
          '@babel/preset-env',
          {
            targets: { node: 'current' },
            useBuiltIns: 'usage',
            corejs: 3,
          },
        ],
        '@babel/preset-react',
        '@babel/preset-typescript',
      ],
    },
  },
};