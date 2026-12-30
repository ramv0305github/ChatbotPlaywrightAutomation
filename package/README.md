# Market Buddy tests (Playwright + Cucumber-style BDD)

Uses playwright-bdd: Gherkin feature files run by the Playwright test runner.

## Setup (Node 20 or later)
    npm install
    npx playwright install chromium

## Run
    npm test               # everything
    npm run test:smoke     # @smoke only
    npm run test:headed    # watch the browser
    npm run report         # open the HTML report

Every test run also creates an Extent-style summary at
`reports/extent-report.html`, including status totals, searchable results, durations,
failure details, annotations, a visual result chart, and Gherkin steps for each
scenario. Click a status tile to filter and jump to a matching scenario; each
expected-failure case also has a direct link. Open that file in a browser after
`npm test`.
In VS Code, run **Tasks: Run Task** from the Command Palette and choose
**Open Extent report in Chrome**. You can also run `npm run report:extent:chrome`
from this project folder.

## Layout
    app/        copy of the app under test (replace it when the app changes)
    features/   Gherkin scenarios, tagged with test case IDs
    steps/      step definitions
    pages/      page object
    support/    fixtures, Claude stub, local server
    docs/       test plan and test cases

## Scope
The AI is stubbed, so tests check how the app behaves, not whether live answers or
prices are correct. They do not sign in to or automate claude.ai.

## Known defects
@TC22 and @TC23 are tagged @fail: they pass while the defect exists and will report
a failure once it is fixed. Then remove the tag.
