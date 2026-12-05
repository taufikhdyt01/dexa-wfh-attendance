// Integration tests against a real MySQL database (`npm run test:int`).
const base = require('../package.json').jest;

module.exports = {
  ...base,
  rootDir: '..',
  testRegex: '.*\.int-spec\.ts$',
  testTimeout: 30000,
};
