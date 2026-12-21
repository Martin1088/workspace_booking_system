// Karma configuration for @angular/build:karma. The builder still does the
// bundling; supplying this file only means restating frameworks, plugins and
// reporters it would otherwise add.
//
// Chromium refuses to start as root unless --no-sandbox is passed, which is the
// case in containers (devcontainer, cloud sessions). On a desktop or on GitHub's
// runners the process is not root and the sandbox stays on: dropping it weakens
// the browser's isolation, so it is applied only where Chromium would otherwise
// refuse to run. Don't pass --browsers on the command line; this file picks.

const runningAsRoot = typeof process.getuid === 'function' && process.getuid() === 0;

module.exports = function (config) {
  config.set({
    basePath: '',
    frameworks: ['jasmine'],
    plugins: [
      require('karma-jasmine'),
      require('karma-chrome-launcher'),
      require('karma-jasmine-html-reporter'),
      require('karma-coverage'),
    ],
    reporters: ['progress', 'kjhtml'],
    customLaunchers: {
      ChromeHeadlessNoSandbox: {
        base: 'ChromeHeadless',
        // Containers often cap /dev/shm at 64 MB, which Chromium exhausts and crashes.
        flags: ['--no-sandbox', '--disable-dev-shm-usage'],
      },
    },
    browsers: [runningAsRoot ? 'ChromeHeadlessNoSandbox' : 'ChromeHeadless'],
    restartOnFileChange: true,
  });
};
