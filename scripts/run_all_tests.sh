#!/bin/bash

# Run All Tests Script for Linux/Mac
# Executes all test suites in the constel project

set -e

# Get the script directory and project root
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$( cd "$SCRIPT_DIR/.." && pwd )"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Print header
echo ""
echo "================================================================================"
echo "SATELLITE ESTIMATION SYSTEM - COMPREHENSIVE TEST SUITE"
echo "================================================================================"
echo "Project Root: $PROJECT_ROOT"
echo "Start Time: $(date)"
echo ""

# Change to project directory
cd "$PROJECT_ROOT"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo -e "${RED}ERROR: npm is not installed or not in PATH${NC}"
    echo "Please install Node.js and npm first"
    exit 1
fi

# Initialize exit codes
JEST_EXIT_CODE=0
COVERAGE_EXIT_CODE=0
LINT_EXIT_CODE=0

# Run Jest tests
echo -e "${BLUE}[INFO] Running Jest Tests...${NC}"
echo "================================================================================"
if npm test; then
    JEST_EXIT_CODE=0
    echo -e "${GREEN}✓ Jest tests completed${NC}"
else
    JEST_EXIT_CODE=$?
    echo -e "${RED}✗ Jest tests failed with exit code $JEST_EXIT_CODE${NC}"
fi

echo ""

# Run coverage check
echo -e "${BLUE}[INFO] Running Coverage Check...${NC}"
echo "================================================================================"
if npm run test:coverage 2>/dev/null; then
    COVERAGE_EXIT_CODE=0
    echo -e "${GREEN}✓ Coverage check completed${NC}"
else
    COVERAGE_EXIT_CODE=$?
    echo -e "${YELLOW}⚠ Coverage check failed or not configured${NC}"
fi

echo ""

# Run lint check
echo -e "${BLUE}[INFO] Running Lint Check...${NC}"
echo "================================================================================"
if npm run lint 2>/dev/null; then
    LINT_EXIT_CODE=0
    echo -e "${GREEN}✓ Lint check passed${NC}"
else
    LINT_EXIT_CODE=$?
    echo -e "${YELLOW}⚠ Lint check failed or not configured${NC}"
fi

echo ""

# Print summary
echo "================================================================================"
echo "TEST EXECUTION SUMMARY"
echo "================================================================================"
echo ""
echo "Test Results:"

if [ $JEST_EXIT_CODE -eq 0 ]; then
    echo -e "  ${GREEN}✓ Jest Tests: PASSED${NC}"
else
    echo -e "  ${RED}✗ Jest Tests: FAILED${NC}"
fi

if [ $COVERAGE_EXIT_CODE -eq 0 ]; then
    echo -e "  ${GREEN}✓ Coverage Check: PASSED${NC}"
else
    echo -e "  ${YELLOW}⚠ Coverage Check: FAILED or NOT CONFIGURED${NC}"
fi

if [ $LINT_EXIT_CODE -eq 0 ]; then
    echo -e "  ${GREEN}✓ Lint Check: PASSED${NC}"
else
    echo -e "  ${YELLOW}⚠ Lint Check: FAILED or NOT CONFIGURED${NC}"
fi

echo ""
echo "End Time: $(date)"
echo "================================================================================"
echo ""

# Exit with appropriate code
if [ $JEST_EXIT_CODE -eq 0 ]; then
    echo -e "${GREEN}[SUCCESS] All tests completed successfully!${NC}"
    exit 0
else
    echo -e "${RED}[ERROR] Some tests failed. Please review the output above.${NC}"
    exit 1
fi
