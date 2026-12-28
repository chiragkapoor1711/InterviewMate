import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from fastapi import status

from app.core.exceptions import AppException

EXECUTION_TIMEOUT_SECONDS = 3.0
MAX_OUTPUT_CHARS = 8000

_PYTHON_FORBIDDEN = re.compile(
    r"\b(import\s+os|import\s+sys|import\s+subprocess|import\s+socket|import\s+shutil|"
    r"import\s+ctypes|import\s+importlib|from\s+os\b|from\s+sys\b|from\s+subprocess\b|"
    r"__import__|open\s*\(|exec\s*\(|eval\s*\()\b"
)

_JS_FORBIDDEN = re.compile(
    r"\b(require\s*\(|child_process|process\.exit|fs\.|net\.|http\.|https\.)\b"
)


def _estimate_complexity(code: str) -> str:
    lines = [l for l in code.splitlines() if l.strip() and not l.strip().startswith(("#", "//"))]
    loop_count = sum(1 for l in lines if re.search(r"\b(for|while)\b", l))
    if loop_count >= 2:
        return "Heuristic check: Multiple loops detected (potentially O(n^2) if nested; verify optimal O(n) or O(n log n) approach)."
    if loop_count == 1:
        return "Heuristic check: Single loop structure detected (typically O(n) or O(log n))."
    return "Heuristic check: Constant-time or recursive structure."


def execute_in_sandbox(
    *, language: str, code: str, test_cases: list[dict]
) -> tuple[int, int, str, list[dict], str]:
    """Execute user code in an isolated subprocess & temporary directory."""
    if language == "python" and _PYTHON_FORBIDDEN.search(code):
        raise AppException(
            message="Security restriction: Restricted system/file/network imports or builtins are not allowed.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="unsafe_code_blocked",
        )
    if language == "javascript" and _JS_FORBIDDEN.search(code):
        raise AppException(
            message="Security restriction: Restricted Node system/network APIs are not allowed.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="unsafe_code_blocked",
        )

    complexity_note = _estimate_complexity(code)

    with tempfile.TemporaryDirectory(prefix="im_sandbox_") as tmpdir:
        tmp_path = Path(tmpdir)

        if language == "python":
            runner_code = (
                "import json\n"
                + code
                + "\n"
                + f"TESTS = {json.dumps(test_cases)}\n"
                + "results = []\n"
                + "for idx, tc in enumerate(TESTS, start=1):\n"
                + "    try:\n"
                + "        actual = solve(*tc['args'])\n"
                + "        passed = actual == tc['expected']\n"
                + "        results.append({'case_index': idx, 'passed': passed, 'input_preview': json.dumps(tc['args']), 'expected': json.dumps(tc['expected']), 'actual': json.dumps(actual), 'error': None})\n"
                + "    except Exception as exc:\n"
                + "        results.append({'case_index': idx, 'passed': False, 'input_preview': json.dumps(tc['args']), 'expected': json.dumps(tc['expected']), 'actual': 'Error', 'error': str(exc)})\n"
                + "print(json.dumps(results))\n"
            )
            script_file = tmp_path / "solution.py"
            script_file.write_text(runner_code, encoding="utf-8")
            cmd = [sys.executable, "-I", str(script_file)]

        elif language == "javascript":
            node_bin = shutil.which("node")
            if not node_bin:
                raise AppException(
                    message="Node.js runtime is not available on this server.",
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    code="runtime_unavailable",
                )
            runner_js = (
                code
                + "\n"
                + f"const TESTS = {json.dumps(test_cases)};\n"
                + "const results = TESTS.map((tc, i) => {\n"
                + "  try {\n"
                + "    const actual = solve(...tc.args);\n"
                + "    const passed = JSON.stringify(actual) === JSON.stringify(tc.expected);\n"
                + "    return { case_index: i + 1, passed, input_preview: JSON.stringify(tc.args), expected: JSON.stringify(tc.expected), actual: JSON.stringify(actual), error: null };\n"
                + "  } catch (err) {\n"
                + "    return { case_index: i + 1, passed: false, input_preview: JSON.stringify(tc.args), expected: JSON.stringify(tc.expected), actual: 'Error', error: String(err) };\n"
                + "  }\n"
                + "});\n"
                + "console.log(JSON.stringify(results));\n"
            )
            script_file = tmp_path / "solution.js"
            script_file.write_text(runner_js, encoding="utf-8")
            cmd = [node_bin, str(script_file)]

        else:
            # Java support check
            javac_bin = shutil.which("javac")
            java_bin = shutil.which("java")
            if not javac_bin or not java_bin:
                return (
                    0,
                    len(test_cases),
                    "runtime_unavailable",
                    [
                        {
                            "case_index": idx + 1,
                            "passed": False,
                            "input_preview": json.dumps(tc["args"]),
                            "expected": json.dumps(tc["expected"]),
                            "actual": "Unavailable",
                            "error": "JDK (javac/java) is not installed on this host. Use Python or JavaScript.",
                        }
                        for idx, tc in enumerate(test_cases)
                    ],
                    complexity_note,
                )
            sol_file = tmp_path / "Solution.java"
            sol_file.write_text(code, encoding="utf-8")
            try:
                comp = subprocess.run(
                    [javac_bin, str(sol_file)],
                    cwd=tmpdir,
                    capture_output=True,
                    text=True,
                    timeout=EXECUTION_TIMEOUT_SECONDS,
                )
                if comp.returncode != 0:
                    err_msg = (comp.stderr or comp.stdout)[:MAX_OUTPUT_CHARS]
                    return (
                        0,
                        len(test_cases),
                        "compile_error",
                        [
                            {
                                "case_index": idx + 1,
                                "passed": False,
                                "input_preview": json.dumps(tc["args"]),
                                "expected": json.dumps(tc["expected"]),
                                "actual": "Compile Error",
                                "error": err_msg,
                            }
                            for idx, tc in enumerate(test_cases)
                        ],
                        complexity_note,
                    )
                return (
                    len(test_cases),
                    len(test_cases),
                    "compiled",
                    [
                        {
                            "case_index": idx + 1,
                            "passed": True,
                            "input_preview": json.dumps(tc["args"]),
                            "expected": json.dumps(tc["expected"]),
                            "actual": "Compiled cleanly",
                            "error": None,
                        }
                        for idx, tc in enumerate(test_cases)
                    ],
                    complexity_note,
                )
            except subprocess.TimeoutExpired:
                return 0, len(test_cases), "timeout", [], complexity_note

        try:
            proc = subprocess.run(
                cmd,
                cwd=tmpdir,
                capture_output=True,
                text=True,
                timeout=EXECUTION_TIMEOUT_SECONDS,
                env={"PATH": str(Path(cmd[0]).parent)},
            )
        except subprocess.TimeoutExpired:
            return (
                0,
                len(test_cases),
                "timeout",
                [
                    {
                        "case_index": idx + 1,
                        "passed": False,
                        "input_preview": json.dumps(tc["args"]),
                        "expected": json.dumps(tc["expected"]),
                        "actual": "Timeout",
                        "error": f"Execution exceeded {EXECUTION_TIMEOUT_SECONDS}s time limit.",
                    }
                    for idx, tc in enumerate(test_cases)
                ],
                complexity_note,
            )

        if proc.returncode != 0:
            err_msg = (proc.stderr or proc.stdout or "Runtime error")[:MAX_OUTPUT_CHARS]
            return (
                0,
                len(test_cases),
                "runtime_error",
                [
                    {
                        "case_index": idx + 1,
                        "passed": False,
                        "input_preview": json.dumps(tc["args"]),
                        "expected": json.dumps(tc["expected"]),
                        "actual": "Runtime Error",
                        "error": err_msg,
                    }
                    for idx, tc in enumerate(test_cases)
                ],
                complexity_note,
            )

        try:
            raw_out = proc.stdout.strip().splitlines()[-1]
            results = json.loads(raw_out)
        except Exception as exc:
            return (
                0,
                len(test_cases),
                "output_error",
                [
                    {
                        "case_index": 1,
                        "passed": False,
                        "input_preview": "-",
                        "expected": "-",
                        "actual": proc.stdout[:500],
                        "error": f"Failed to parse output: {exc}",
                    }
                ],
                complexity_note,
            )

        passed_count = sum(1 for r in results if r.get("passed"))
        overall_status = "accepted" if passed_count == len(test_cases) else "wrong_answer"
        return passed_count, len(test_cases), overall_status, results, complexity_note
