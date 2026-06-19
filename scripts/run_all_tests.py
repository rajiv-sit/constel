#!/usr/bin/env python3
"""
Run All Tests Script
Executes the available project test suites.
"""

import shutil
import subprocess
import sys
from datetime import datetime
from pathlib import Path


class TestRunner:
    def __init__(self):
        self.project_root = Path(__file__).parent.parent
        self.start_time = None
        self.end_time = None

    def log(self, message, level='INFO'):
        """Log message with timestamp."""
        timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        self.safe_print(f"[{timestamp}] [{level}] {message}")

    def safe_print(self, message=''):
        """Print text safely on consoles with legacy encodings."""
        print(str(message).encode(sys.stdout.encoding or 'utf-8', errors='replace').decode(sys.stdout.encoding or 'utf-8'))

    def npm_command(self):
        """Return a platform-compatible npm executable."""
        return shutil.which('npm.cmd') or shutil.which('npm') or 'npm'

    def run_command(self, command, description):
        """Run a command and capture output."""
        self.log(f"Running: {description}")
        self.log(f"Command: {' '.join(command)}")

        try:
            result = subprocess.run(
                command,
                cwd=self.project_root,
                capture_output=True,
                text=True,
                encoding='utf-8',
                errors='replace',
                timeout=300
            )

            return {
                'success': result.returncode == 0,
                'stdout': result.stdout,
                'stderr': result.stderr,
                'returncode': result.returncode
            }
        except subprocess.TimeoutExpired:
            self.log(f"TIMEOUT: {description} took too long", 'ERROR')
            return {
                'success': False,
                'stdout': '',
                'stderr': 'Command timed out',
                'returncode': -1
            }
        except Exception as exc:
            self.log(f"ERROR: {str(exc)}", 'ERROR')
            return {
                'success': False,
                'stdout': '',
                'stderr': str(exc),
                'returncode': -1
            }

    def parse_test_results(self, output):
        """Parse Jest test output to extract results."""
        results = {
            'tests': 0,
            'passed': 0,
            'failed': 0,
            'suites': 0
        }

        for line in output.split('\n'):
            if 'Tests:' in line:
                parts = line.split()
                for index, part in enumerate(parts):
                    if 'failed' in part and index > 0:
                        try:
                            results['failed'] = int(parts[index - 1])
                        except ValueError:
                            pass
                    if 'passed' in part and index > 0:
                        try:
                            results['passed'] = int(parts[index - 1])
                        except ValueError:
                            pass
                    if 'total' in part and index > 0:
                        try:
                            results['tests'] = int(parts[index - 1])
                        except ValueError:
                            pass

            if 'Test Suites:' in line:
                parts = line.split()
                for index, part in enumerate(parts):
                    if 'total' in part and index > 0:
                        try:
                            results['suites'] = int(parts[index - 1])
                        except ValueError:
                            pass

        return results

    def run_jest_tests(self):
        """Run Jest tests."""
        self.log("=" * 80)
        self.log("RUNNING JEST TESTS")
        self.log("=" * 80)

        result = self.run_command(
            [self.npm_command(), 'test'],
            'Jest Test Suite'
        )

        test_results = self.parse_test_results(result['stdout'] + result['stderr'])

        self.log(f"Test Results: {test_results['passed']} passed, {test_results['failed']} failed out of {test_results['tests']} total")
        self.log(f"Test Suites: {test_results['suites']} total")

        if result['stdout']:
            self.safe_print("\n--- STDOUT ---")
            self.safe_print(result['stdout'][-2000:])

        if result['stderr']:
            self.safe_print("\n--- STDERR ---")
            self.safe_print(result['stderr'][-2000:])

        return {
            'success': result['success'],
            'results': test_results,
            'returncode': result['returncode']
        }

    def run_coverage_check(self):
        """Run coverage check."""
        self.log("=" * 80)
        self.log("RUNNING COVERAGE CHECK")
        self.log("=" * 80)

        result = self.run_command(
            [self.npm_command(), 'run', 'test:coverage'],
            'Coverage Check'
        )

        if result['stdout']:
            self.safe_print("\n--- Coverage Report ---")
            self.safe_print(result['stdout'][-1500:])

        return {
            'success': result['success'],
            'returncode': result['returncode']
        }

    def run_lint_check(self):
        """Run linting check."""
        self.log("=" * 80)
        self.log("RUNNING LINT CHECK")
        self.log("=" * 80)

        result = self.run_command(
            [self.npm_command(), 'run', 'lint'],
            'Lint Check'
        )

        if result['returncode'] != 0:
            self.log("Lint check failed", 'WARN')
            if result['stdout']:
                self.safe_print(result['stdout'][-1500:])
            if result['stderr']:
                self.safe_print(result['stderr'][-1500:])
        else:
            self.log("Lint check passed", 'INFO')

        return {
            'success': result['success'],
            'returncode': result['returncode']
        }

    def run_all_tests(self):
        """Run all test suites."""
        self.start_time = datetime.now()

        self.log("=" * 80)
        self.log("SATELLITE ESTIMATION SYSTEM - COMPREHENSIVE TEST SUITE")
        self.log("=" * 80)
        self.log(f"Project Root: {self.project_root}")
        self.log(f"Start Time: {self.start_time}")

        jest_results = self.run_jest_tests()
        coverage_results = self.run_coverage_check()
        lint_results = self.run_lint_check()

        self.end_time = datetime.now()
        duration = (self.end_time - self.start_time).total_seconds()

        self.print_summary(jest_results, coverage_results, lint_results, duration)

        return jest_results['success'] and coverage_results['success'] and lint_results['success']

    def print_summary(self, jest_results, coverage_results, lint_results, duration):
        """Print test summary."""
        self.log("=" * 80)
        self.log("TEST EXECUTION SUMMARY")
        self.log("=" * 80)

        self.safe_print("\nTest Results:")
        self.safe_print(f"  Passed: {jest_results['results']['passed']}")
        self.safe_print(f"  Failed: {jest_results['results']['failed']}")
        self.safe_print(f"  Total: {jest_results['results']['tests']}")
        if jest_results['results']['tests'] > 0:
            success_rate = jest_results['results']['passed'] / jest_results['results']['tests'] * 100
            self.safe_print(f"  Success Rate: {success_rate:.2f}%")
        else:
            self.safe_print("  Success Rate: N/A")

        self.safe_print("\nTest Suites:")
        self.safe_print(f"  Total: {jest_results['results']['suites']}")

        self.safe_print("\nExecution Time:")
        self.safe_print(f"  Duration: {duration:.2f} seconds ({duration / 60:.2f} minutes)")

        self.safe_print("\nStatus:")
        self.safe_print(f"  Jest Tests: {'PASSED' if jest_results['success'] else 'FAILED'}")
        self.safe_print(f"  Coverage Check: {'PASSED' if coverage_results['success'] else 'FAILED'}")
        self.safe_print(f"  Lint Check: {'PASSED' if lint_results['success'] else 'FAILED'}")

        overall_success = jest_results['success'] and coverage_results['success'] and lint_results['success']
        self.safe_print(f"\nOverall Result: {'ALL TESTS PASSED' if overall_success else 'SOME TESTS FAILED'}")

        self.log("=" * 80)
        self.log(f"End Time: {self.end_time}")
        self.log("=" * 80)


def main():
    """Main entry point."""
    runner = TestRunner()

    try:
        success = runner.run_all_tests()
        sys.exit(0 if success else 1)
    except KeyboardInterrupt:
        runner.safe_print("\n\nTest execution interrupted by user")
        sys.exit(130)
    except Exception as exc:
        runner.safe_print(f"\n\nUnexpected error: {str(exc)}")
        sys.exit(1)


if __name__ == '__main__':
    main()
