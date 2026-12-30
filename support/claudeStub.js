// Runs in the browser before the app's own script. Replaces window.claude so no
// real AI call is made. Tests change behaviour through window.__stub.
function installClaudeStub() {
  window.__stub = {
    webSearch: true, text: 'Stubbed answer', sources: [],
    truncated: false, errorCode: null, hold: false, calls: [], release: null,
  };
  const sample = async (input, opts = {}) => {
    const s = window.__stub;
    s.calls.push({ input, webSearch: opts.webSearch === true });
    if (s.hold) await new Promise((resolve) => { s.release = resolve; });
    if (s.errorCode) throw { code: s.errorCode };
    opts.onText?.({ text: s.text, delta: s.text });
    return { text: s.text, sources: s.sources, truncated: s.truncated };
  };
  sample.limits = async () => ({ webSearch: window.__stub.webSearch });
  window.claude = { use: async () => sample };
}
module.exports = { installClaudeStub };
