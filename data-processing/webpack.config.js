module.exports = (options, webpack) => {
  const lazyImports = [
    '@nestjs/microservices/microservices-module',
    '@nestjs/websockets/socket-module',
  ];

  return {
    ...options,
    externals: [
      'graphql/language/visitor',
      'graphql/language/printer',
      'graphql/utilities',
    ],
    output: {
      ...options.output,
      libraryTarget: 'commonjs2',
    },
    target: 'node',
    devtool: 'source-map',
    plugins: [
      ...options.plugins,
      new webpack.IgnorePlugin({
        checkResource(resource) {
          if (lazyImports.includes(resource)) {
            try {
              require.resolve(resource);
            } catch (err) {
              return true;
            }
          }
          return false;
        },
      }),
    ],
  };
};

