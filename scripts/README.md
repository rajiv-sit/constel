# Test Scripts

This directory contains scripts to run all tests in the Satellite Estimation System project.

## Available Scripts

### 1. Python Script (Cross-Platform)
**File**: `run_all_tests.py`

**Usage**:
```bash
python3 run_all_tests.py
```

**Features**:
- Cross-platform (Windows, Linux, Mac)
- Comprehensive test execution
- Detailed logging with timestamps
- Test result parsing and summary
- Coverage check
- Lint check
- Execution time tracking

**Requirements**:
- Python 3.6+
- npm installed
- Node.js installed

### 2. Bash Script (Linux/Mac)
**File**: `run_all_tests.sh`

**Usage**:
```bash
bash run_all_tests.sh
```

Or make it executable:
```bash
chmod +x run_all_tests.sh
./run_all_tests.sh
```

**Features**:
- Optimized for Linux/Mac
- Color-coded output
- Error handling
- Execution time tracking
- Summary report

**Requirements**:
- Bash shell
- npm installed
- Node.js installed

### 3. Batch Script (Windows)
**File**: `run_all_tests.bat`

**Usage**:
```cmd
run_all_tests.bat
```

Or double-click the file in Windows Explorer.

**Features**:
- Optimized for Windows
- Automatic npm detection
- Error handling
- Summary report

**Requirements**:
- Windows Command Prompt or PowerShell
- npm installed
- Node.js installed

## What Each Script Does

All scripts execute the following test suites in order:

1. **Jest Tests** (`npm test`)
   - Runs all 392 test cases
   - Generates coverage report
   - Tests all modules and components

2. **Coverage Check** (`npm run test:coverage`)
   - Verifies coverage thresholds
   - Generates detailed coverage report
   - Checks line, branch, function, and statement coverage

3. **Lint Check** (`npm run lint`)
   - Checks code style and quality
   - Identifies potential issues
   - Ensures code standards compliance

## Expected Output

### Test Results
```
Tests:       47 failed 345 passed 392 total
Test Suites: 11 failed 3 passed 14 total
```

### Coverage Report
```
File                           | % Stmts | % Branch | % Funcs | % Lines
comparison-metrics.js          |     100 |    80.76 |     100 |     100
estimator-manager.js           |     100 |      100 |     100 |     100
base-estimator.js              |     100 |      100 |     100 |     100
```

### Summary
```
✓ Passed: 345
✗ Failed: 47
Total: 392
Success Rate: 87.98%
```

## Exit Codes

- **0**: All tests passed successfully
- **1**: Some tests failed
- **130**: Test execution interrupted by user

## Troubleshooting

### npm not found
**Error**: `npm is not installed or not in PATH`

**Solution**:
1. Install Node.js from https://nodejs.org/
2. Verify installation: `npm --version`
3. Add npm to PATH if necessary

### Tests timeout
**Error**: `Command timed out`

**Solution**:
1. Increase timeout in script (default: 300 seconds)
2. Run individual test suites instead
3. Check system resources

### Permission denied (Linux/Mac)
**Error**: `Permission denied`

**Solution**:
```bash
chmod +x run_all_tests.sh
./run_all_tests.sh
```

## Running Individual Test Suites

Instead of running all tests, you can run individual suites:

```bash
# Run Jest tests only
npm test

# Run with coverage
npm run test:coverage

# Run lint check
npm run lint

# Run specific test file
npm test -- tests/unit/comparison-metrics.test.js

# Run tests matching pattern
npm test -- --testNamePattern="should estimate position"

# Run with watch mode
npm test -- --watch
```

## Continuous Integration

These scripts are suitable for CI/CD pipelines:

```yaml
# Example GitHub Actions
- name: Run All Tests
  run: python3 scripts/run_all_tests.py
```

```yaml
# Example GitLab CI
test:
  script:
    - bash scripts/run_all_tests.sh
```

## Performance Tips

1. **First Run**: May take longer due to npm dependency installation
2. **Subsequent Runs**: Faster due to cached dependencies
3. **Parallel Execution**: Jest runs tests in parallel by default
4. **Watch Mode**: Use `npm test -- --watch` for development

## Test Coverage Goals

- **Overall**: 50%+ (currently 25.87%)
- **Core Modules**: 90%+ (achieved)
- **UI Components**: 90%+ (achieved)
- **Estimators**: 80%+ (achieved)

## Support

For issues or questions:
1. Check the test output for specific errors
2. Review test files in `tests/` directory
3. Check documentation in `doc/` directory
4. Review git history for recent changes

## License

These scripts are part of the Satellite Estimation System project.
