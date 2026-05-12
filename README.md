# GAINS Playwright E2E Automation

This repository contains the End-to-End (E2E) automated test suite for the GAINS application, built using [Playwright](https://playwright.dev/) and TypeScript.

## Features
- **Page Object Model (POM)**: Organized and maintainable architecture for UI interactions.
- **Dynamic Assertions**: Smart auto-waiting mechanisms using `expect` to ensure tests are fast and non-flaky.
- **Environment Management**: Seamless switching between `dev`, `staging`, and `production` environments.
- **Centralized UI Helpers**: Reusable utility classes to handle complex UI elements like customized dropdowns.
- **Stability Enhancements**: Robust interaction logic with automated `Escape` handling, localized dropdown matching, and synchronized step transitions.

---

## Project Structure

```
GAINS/
├── config/           # Environment configurations (dev, staging, production)
├── fixtures/         # Test data generators and static data definitions
├── pages/            # Page Object Models (e.g., login, calculator, customer, leads)
├── tests/
│   ├── scenarios/    # Main E2E test scenarios (Create Customer, Calculator, etc.)
│   └── debug/        # Temporary/Debug scripts for troubleshooting
├── utils/            # Helper classes (e.g., ui-helper.ts for complex DOM actions)
├── playwright.config.ts # Playwright global settings and timeouts
└── package.json      # Dependencies and execution scripts
```

---

## Installation

1. Clone this repository.
2. Install the required Node modules:
   ```bash
   npm install
   ```
3. Install Playwright browsers (if not already installed):
   ```bash
   npx playwright install chromium
   ```

---

## Running the Tests

We use `cross-env` to pass environment variables directly into the NPM scripts. You can run the tests via the terminal.

### **1. Run Full Scenario (Recommended)**
Runs the complete end-to-end pipeline: Create Customer → Search in List → Calculator → Leads → Detail Verification.
- **Development**: `npm run test:dev:full`
- **Staging**: `npm run test:staging:full`
- **Production**: `npm run test:production:full`

### **2. Run Customer Creation Only**
Runs only the customer registration form logic.
- **Development**: `npm run test:dev:main`
- **Staging**: `npm run test:staging:main`

### **3. Run Calculator Only**
Runs the calculator logic using existing customer data or manual entry.
- **Development**: `npm run test:dev:calculator-only`

### **4. Run All Tests**
Runs all spec files inside the `tests/scenarios/` directory.
- **Development**: `npm run test:dev`
- **Staging**: `npm run test:staging`

### **UI Mode & Headed Mode**
- If you want to see the browser executing visually, append `:headed` to the script (e.g., `npm run test:dev:calculator:headed`).
- To use Playwright's interactive UI mode:
  ```bash
  npm run test:ui
  ```

---

## Development Guidelines

1. **Adding New Pages**: Create new Page Object Models inside the `pages/` directory and export them via `pages/index.ts`.
2. **Handling Complex UI**: If a UI component (like a custom multi-select dropdown) is tricky to interact with, do not hardcode the logic inside the Page Object. Add it to `utils/ui-helper.ts` and call `this.uiHelper.yourMethod()` to keep the codebase DRY (Don't Repeat Yourself).
3. **Avoid Hardcoded Sleeps**: Do not use `page.waitForTimeout()`. Instead, use assertions like `await expect(locator).toBeVisible()` or `toHaveURL` to create fast, dynamic waits.
