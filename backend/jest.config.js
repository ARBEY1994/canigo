module.exports = {
  testEnvironment: 'node',
  globalSetup: '<rootDir>/test/setup-db.cjs',
  setupFiles: ['<rootDir>/test/setup-env.cjs'],
  testRegex: '\\.e2e-spec\\.ts$',
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: { module: 'commonjs' } }],
  },
  testTimeout: 30000,
};
