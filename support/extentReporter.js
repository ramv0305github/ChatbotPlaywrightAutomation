const fs = require('node:fs');
const path = require('node:path');

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripAnsi(value) {
  return String(value || '').replace(/\u001B\[[0-?]*[ -/]*[@-~]/g, '');
}

function serializeSteps(steps) {
  return steps.flatMap(step => {
    if (/^(Given|When|Then|And|But)\b/.test(step.title)) {
      return [{
        title: step.title,
        duration: step.duration,
        error: step.error && stripAnsi(step.error.message),
        steps: [],
      }];
    }
    return serializeSteps(step.steps);
  });
}

function countSteps(steps) {
  return steps.reduce((total, step) => total + 1 + countSteps(step.steps), 0);
}

function renderSteps(steps) {
  if (!steps.length) return '<p>No execution steps were recorded.</p>';

  return `<ol class="step-list">${steps.map(step => `
    <li class="step ${step.error ? 'failed' : 'passed'}">
      <span class="step-icon">${step.error ? '!' : '&#10003;'}</span>
      <span class="step-title">${escapeHtml(step.title)}</span>
      <span class="step-duration">${(step.duration / 1000).toFixed(2)}s</span>
      ${step.error ? `<pre>${escapeHtml(step.error)}</pre>` : ''}
      ${step.steps.length ? renderSteps(step.steps) : ''}
    </li>`).join('')}</ol>`;
}

class ExtentReporter {
  constructor(options = {}) {
    this.outputFile = options.outputFile || 'reports/extent-report.html';
    this.tests = [];
  }

  onBegin(config, suite) {
    this.startedAt = new Date();
    this.testCount = suite.allTests().length;
  }

  onTestEnd(test, result) {
    const titlePath = test.titlePath();
    const featureFile = titlePath.find(title => /\.feature\.spec\.js$/.test(title));
    this.tests.push({
      title: test.title,
      suite: titlePath.slice(1, -1).filter(title => !/\.feature\.spec\.js$/.test(title)).join(' › '),
      file: featureFile ? featureFile.replace(/\.spec\.js$/, '') : path.relative(process.cwd(), test.location.file),
      line: test.location.line,
      status: result.status === 'failed' && test.expectedStatus === 'failed'
        ? 'expected'
        : result.status === 'passed' && result.retry > 0
          ? 'flaky'
          : result.status,
      duration: result.duration,
      retry: result.retry,
      annotations: test.annotations,
      errors: result.errors,
      steps: serializeSteps(result.steps),
      attachments: result.attachments.map(({ name, contentType, path: filePath }) => ({
        name,
        contentType,
        path: filePath,
      })),
    });
  }

  async onEnd() {
    const finishedAt = new Date();
    const counts = this.tests.reduce((summary, test) => {
      summary[test.status] += 1;
      return summary;
    }, { passed: 0, expected: 0, failed: 0, skipped: 0, timedOut: 0, interrupted: 0, flaky: 0 });
    const total = this.tests.length;
    const chartParts = [
      [counts.passed, '#2f9e61'],
      [counts.expected, '#e8ad41'],
      [counts.failed + counts.timedOut + counts.interrupted, '#db5757'],
      [counts.skipped, '#a4adb8'],
      [counts.flaky, '#7b61a8'],
    ];
    let chartPosition = 0;
    const chartStops = chartParts.map(([count, color]) => {
      const start = chartPosition;
      chartPosition += total ? count / total * 100 : 0;
      return `${color} ${start}% ${chartPosition}%`;
    });
    const chartBackground = total
      ? `conic-gradient(${chartStops.join(', ')})`
      : '#e5e9ed';

    const rows = this.tests.map((test, index) => {
      const tags = test.annotations
        .map(({ type, description }) => description ? `${type}: ${description}` : type)
        .join(', ');
      const errors = test.errors.map(({ message, stack }) =>
        `<pre>${escapeHtml(stripAnsi(message || stack || 'Test failed'))}</pre>`,
      ).join('');
      const attachments = test.attachments.map(({ name, contentType }) =>
        `<span class="attachment">${escapeHtml(name)} (${escapeHtml(contentType)})</span>`,
      ).join('');
      const detailsOpen = ['expected', 'failed', 'timedOut', 'interrupted'].includes(test.status) ? ' open' : '';
      return `<article class="test-card" id="scenario-${index}" data-status="${escapeHtml(test.status)}">
        <button class="test-heading" type="button" aria-expanded="false" aria-controls="details-${index}">
          <span class="status ${escapeHtml(test.status)}">${escapeHtml(test.status === 'expected' ? 'expected fail' : test.status)}</span>
          <span class="test-name">${escapeHtml(test.title)}</span>
          <span class="duration">${(test.duration / 1000).toFixed(2)}s</span>
        </button>
        <div class="test-meta">${escapeHtml(test.suite)} · ${escapeHtml(test.file)}:${test.line} · ${countSteps(test.steps)} steps${tags ? ` · ${escapeHtml(tags)}` : ''}</div>
        <div class="test-details" id="details-${index}" hidden>
          <details class="scenario-details"${detailsOpen}>
            <summary>Scenario execution · ${countSteps(test.steps)} steps</summary>
            ${renderSteps(test.steps)}
          </details>
          ${errors || '<p>No error details.</p>'}
          ${attachments}
          ${test.retry > 0 ? `<p>Retry: ${test.retry}</p>` : ''}
        </div>
      </article>`;
    }).join('\n');
    const expectedCaseLinks = this.tests
      .map((test, index) => ({ test, index }))
      .filter(({ test }) => test.status === 'expected')
      .map(({ test, index }) => `<a class="case-link" href="#scenario-${index}" data-case-target="${index}">
        <strong>${escapeHtml(test.title)}</strong><span>${escapeHtml(test.file)}:${test.line}</span>
      </a>`)
      .join('');

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Market Buddy · Extent Report</title>
  <style>
    :root{font-family:Arial,Helvetica,sans-serif;color:#263238;background:#f4f6f8}
    *{box-sizing:border-box}body{margin:0}.topbar{background:#263238;color:#fff;padding:18px 5%;font-size:20px;font-weight:600}
    main{max-width:1200px;margin:28px auto;padding:0 20px}.heading{display:flex;justify-content:space-between;align-items:end;gap:12px}
    h1{font-size:24px;margin:0 0 6px}.muted,.test-meta{color:#718096;font-size:13px}.summary{display:grid;grid-template-columns:repeat(6,minmax(110px,1fr));gap:12px;margin:22px 0}
    .metric,.results{background:#fff;border-radius:6px;box-shadow:0 1px 4px #172b4d18}.metric{padding:16px}.metric strong{display:block;font-size:26px;margin-top:8px}
    .metric-link{width:100%;border:0;text-align:left;color:inherit;font:inherit;cursor:pointer;transition:transform .15s,box-shadow .15s}.metric-link:hover{transform:translateY(-2px);box-shadow:0 4px 12px #172b4d24}.metric-link:focus-visible,.case-link:focus-visible{outline:2px solid #2878c7;outline-offset:2px}
    .overview{display:flex;align-items:center;gap:24px;background:#fff;border-radius:6px;padding:18px 22px;box-shadow:0 1px 4px #172b4d18;margin:18px 0 22px}
    .donut{width:142px;height:142px;flex:none;border-radius:50%;display:grid;place-items:center}
    .donut-center{width:96px;height:96px;border-radius:50%;background:#fff;display:grid;place-content:center;text-align:center;font-size:25px;font-weight:bold}
    .donut-center span{display:block;font-size:11px;font-weight:normal;color:#718096}
    .legend{display:flex;flex-wrap:wrap;gap:12px 20px}.legend-item{font-size:13px;color:#52606d}.legend-item strong{margin-left:5px}
    .legend-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px}
    .expected-cases{background:#fff9eb;border:1px solid #f1d99f;border-radius:6px;padding:14px 18px;margin:18px 0}.expected-cases h2{font-size:15px;margin:0 0 10px;color:#805b09}.case-links{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px}.case-link{display:flex;flex-direction:column;gap:5px;background:white;border:1px solid #f1e6c9;border-radius:4px;padding:10px;color:#34495e;text-decoration:none}.case-link:hover{border-color:#d5a83b;background:#fffdf7}.case-link span{font-size:12px;color:#718096}
    .controls{display:flex;gap:10px;margin-bottom:12px}.controls input{flex:1;padding:10px;border:1px solid #d5dce3;border-radius:4px}
    .filters button{border:0;border-radius:4px;background:#e8edf2;padding:9px 12px;cursor:pointer;margin-right:4px}.filters button.active{background:#263238;color:white}
    .test-card{border-bottom:1px solid #edf0f2;padding:14px 18px;border-left:4px solid transparent}.test-card[data-status="passed"]{border-left-color:#2f9e61}.test-card[data-status="expected"]{border-left-color:#e8ad41}.test-card[data-status="failed"],.test-card[data-status="timedOut"],.test-card[data-status="interrupted"]{border-left-color:#db5757}.test-heading{display:flex;align-items:center;gap:12px;width:100%;border:0;background:transparent;text-align:left;cursor:pointer;padding:0;color:inherit}
    .test-name{font-weight:600;flex:1}.duration{font-variant-numeric:tabular-nums;color:#718096}.status{font-size:11px;text-transform:uppercase;font-weight:bold;min-width:76px}
    .passed{color:#16803c}.failed,.timedOut,.interrupted{color:#c0392b}.skipped,.expected{color:#a87900}.flaky{color:#7b61a8}.test-meta{margin:8px 0 0 88px}
    .test-details{margin:12px 0 0 88px}.test-details pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#fff2f0;padding:12px;border-left:3px solid #d9534f}
    .scenario-details{background:#f8fafb;border:1px solid #e8edf1;border-radius:5px;padding:10px 12px;margin-bottom:12px}.scenario-details summary{cursor:pointer;font-weight:600;color:#34495e}
    .step-list{list-style:none;padding-left:17px;margin:8px 0}.step{position:relative;padding:7px 8px 7px 24px;border-left:1px solid #dbe2e8;font-size:13px}.step-icon{position:absolute;left:-9px;top:7px;background:#f8fafb;border-radius:50%;color:#16803c}.step.failed>.step-icon{color:#c0392b}
    .step-title{overflow-wrap:anywhere}.step-duration{float:right;color:#718096;font-variant-numeric:tabular-nums;margin-left:12px}
    .step>.step-list{margin-bottom:0}.step pre{margin:8px 0}
    .attachment{display:inline-block;background:#edf2f7;border-radius:3px;padding:5px 8px;margin:4px;font-size:12px}
    @media(max-width:800px){.summary{grid-template-columns:repeat(2,1fr)}.heading{align-items:start;flex-direction:column}.test-meta,.test-details{margin-left:0}.overview{align-items:start;flex-direction:column}.filters{display:flex;flex-wrap:wrap}}
  </style>
</head>
<body>
  <header class="topbar">ExtentReports <span style="font-weight:400">/ Market Buddy Playwright</span></header>
  <main>
    <div class="heading"><div><h1>Test Execution Report</h1><div class="muted">${escapeHtml(this.startedAt.toLocaleString())} – ${escapeHtml(finishedAt.toLocaleString())}</div></div><div class="muted">${this.testCount} tests discovered</div></div>
    <section class="summary">
      <button class="metric metric-link" type="button" data-filter="all" data-jump-to-first>Total<strong>${this.tests.length}</strong></button>
      <button class="metric metric-link" type="button" data-filter="passed" data-jump-to-first>Passed<strong class="passed">${counts.passed}</strong></button>
      <button class="metric metric-link" type="button" data-filter="expected" data-jump-to-first>Expected fail<strong class="expected">${counts.expected}</strong></button>
      <button class="metric metric-link" type="button" data-filter="failed" data-jump-to-first>Failed<strong class="failed">${counts.failed + counts.timedOut + counts.interrupted}</strong></button>
      <button class="metric metric-link" type="button" data-filter="skipped" data-jump-to-first>Skipped<strong class="skipped">${counts.skipped}</strong></button>
      <button class="metric metric-link" type="button" data-filter="flaky" data-jump-to-first>Flaky<strong class="flaky">${counts.flaky}</strong></button>
    </section>
    ${expectedCaseLinks ? `<section class="expected-cases"><h2>Expected failure cases</h2><div class="case-links">${expectedCaseLinks}</div></section>` : ''}
    <section class="overview" aria-label="Scenario result chart">
      <div class="donut" style="background:${chartBackground}">
        <div class="donut-center">${total}<span>scenarios</span></div>
      </div>
      <div class="legend">
        <span class="legend-item"><i class="legend-dot" style="background:#2f9e61"></i>Passed<strong>${counts.passed}</strong></span>
        <span class="legend-item"><i class="legend-dot" style="background:#e8ad41"></i>Expected fail<strong>${counts.expected}</strong></span>
        <span class="legend-item"><i class="legend-dot" style="background:#db5757"></i>Failed<strong>${counts.failed + counts.timedOut + counts.interrupted}</strong></span>
        <span class="legend-item"><i class="legend-dot" style="background:#a4adb8"></i>Skipped<strong>${counts.skipped}</strong></span>
        <span class="legend-item"><i class="legend-dot" style="background:#7b61a8"></i>Flaky<strong>${counts.flaky}</strong></span>
      </div>
    </section>
    <div class="controls"><input id="search" type="search" placeholder="Search tests"><div class="filters">
      <button class="active" data-filter="all">All</button><button data-filter="passed">Passed</button><button data-filter="expected">Expected fail</button><button data-filter="failed">Failed</button><button data-filter="skipped">Skipped</button><button data-filter="flaky">Flaky</button>
    </div></div>
    <section class="results" id="scenario-results">${rows || '<p class="test-card">No tests were executed.</p>'}<p id="no-matches" class="test-card" hidden>No scenarios match this selection.</p></section>
  </main>
  <script>
    const cards=[...document.querySelectorAll('.test-card[data-status]')];
    let filter='all';
    function matchesFilter(card){return filter==='all'||(filter==='failed'?['failed','timedOut','interrupted'].includes(card.dataset.status):card.dataset.status===filter);}
    function update(){const query=document.querySelector('#search').value.toLowerCase();let visible=0;cards.forEach(card=>{card.hidden=!matchesFilter(card)||!card.innerText.toLowerCase().includes(query);if(!card.hidden)visible++;});document.querySelector('#no-matches').hidden=visible!==0;}
    function selectFilter(value){filter=value;document.querySelectorAll('.filters [data-filter]').forEach(item=>item.classList.toggle('active',item.dataset.filter===value));update();}
    document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{document.querySelector('#search').value='';selectFilter(button.dataset.filter);if(button.hasAttribute('data-jump-to-first')){const first=cards.find(matchesFilter);if(first){first.scrollIntoView({behavior:'smooth',block:'center'});const heading=first.querySelector('.test-heading');if(heading.getAttribute('aria-expanded')==='false')heading.click();}}}));
    document.querySelectorAll('[data-case-target]').forEach(link=>link.addEventListener('click',()=>{const card=document.getElementById('scenario-'+link.dataset.caseTarget);if(!card)return;document.querySelector('#search').value='';selectFilter(card.dataset.status);setTimeout(()=>{card.scrollIntoView({behavior:'smooth',block:'center'});const heading=card.querySelector('.test-heading');if(heading.getAttribute('aria-expanded')==='false')heading.click();},0);}));
    document.querySelector('#search').addEventListener('input',update);
    document.querySelectorAll('.test-heading').forEach(button=>button.addEventListener('click',()=>{const details=document.getElementById(button.getAttribute('aria-controls'));details.hidden=!details.hidden;button.setAttribute('aria-expanded',String(!details.hidden));}));
  </script>
</body>
</html>`;

    const outputPath = path.resolve(process.cwd(), this.outputFile);
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, html, 'utf8');
    console.log(`Extent-style report: ${outputPath}`);
  }
}

module.exports = ExtentReporter;
