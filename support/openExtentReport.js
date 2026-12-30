const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const reportPath = path.resolve(__dirname, '..', 'reports', 'extent-report.html');
if (!fs.existsSync(reportPath)) {
  throw new Error(`Extent report not found at ${reportPath}. Run "npm test" first.`);
}

const chromeCandidates = [
  process.env.CHROME_PATH,
  process.env.PROGRAMFILES && path.join(process.env.PROGRAMFILES, 'Google', 'Chrome', 'Application', 'chrome.exe'),
  process.env['PROGRAMFILES(X86)'] && path.join(process.env['PROGRAMFILES(X86)'], 'Google', 'Chrome', 'Application', 'chrome.exe'),
  process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe'),
].filter(Boolean);
const chromePath = chromeCandidates.find(candidate => fs.existsSync(candidate));

if (!chromePath) {
  throw new Error('Chrome was not found. Set CHROME_PATH to the full path of chrome.exe and try again.');
}

const chrome = spawn(chromePath, [reportPath], {
  detached: true,
  stdio: 'ignore',
});

chrome.once('error', error => {
  console.error(`Could not open the Extent report in Chrome: ${error.message}`);
  process.exitCode = 1;
});

chrome.unref();
console.log(`Opened ${reportPath} in Chrome.`);
