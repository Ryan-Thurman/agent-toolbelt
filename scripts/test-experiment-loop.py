#!/usr/bin/env python3
"""Exercise the experiment-loop helper against real temporary Git repos."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

HELPER = Path(__file__).resolve().parents[1] / "skills/experiment-loop/scripts/experiment_loop.py"


class ExperimentLoopTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="experiment-loop-")
        self.addCleanup(self.temp.cleanup)
        self.repo = Path(self.temp.name) / "repo"
        self.repo.mkdir()
        for args in (["init", "-q", "-b", "main"], ["config", "user.email", "f@example.invalid"], ["config", "user.name", "F"]):
            self.git(*args)
        self.write(".gitignore", ".atb-work/\n")
        self.write("value.txt", "10\n")
        self.git("add", ".")
        self.git("commit", "-qm", "base")
        self.log = ".atb-work/experiments/t/log.jsonl"

    def git(self, *args):
        return subprocess.run(["git", "-C", str(self.repo), *args], capture_output=True, text=True, check=True).stdout.strip()

    def write(self, name, text):
        (self.repo / name).write_text(text)

    def run_helper(self, *args, ok=True):
        result = subprocess.run([sys.executable, str(HELPER), *args], cwd=self.repo, capture_output=True, text=True, check=False)
        if ok:
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        else:
            self.assertNotEqual(result.returncode, 0, result.stdout)
        return result

    def start(self, direction="lower"):
        self.git("checkout", "-q", "-b", "experiment/t")
        self.run_helper("init", "--log", self.log, "--name", "t", "--metric-name", "m", "--direction", direction)

    def test_refuses_main_and_other_protected_branches(self):
        self.assertIn("protected", self.run_helper("preflight", ok=False).stderr)
        self.git("checkout", "-q", "-b", "release/1.0")
        self.assertIn("protected", self.run_helper("preflight", ok=False).stderr)
        self.git("checkout", "-q", "-b", "feature/x")
        self.assertIn("experiment/", self.run_helper("preflight", ok=False).stderr)

    def test_refuses_dirty_tree_and_allows_clean_experiment_branch(self):
        self.git("checkout", "-q", "-b", "experiment/t")
        self.run_helper("preflight")
        self.write("value.txt", "11\n")
        self.assertIn("uncommitted", self.run_helper("preflight", ok=False).stderr)

    def test_refuses_an_untracked_file_that_git_hides(self):
        self.git("checkout", "-q", "-b", "experiment/t")
        self.git("config", "status.showUntrackedFiles", "no")
        self.write("new.txt", "x\n")
        self.assertIn("uncommitted", self.run_helper("preflight", ok=False).stderr)

    def test_revert_resets_to_a_session_commit_and_keeps_the_log(self):
        self.start()
        self.write("value.txt", "9\n")
        self.git("commit", "-qam", "try 9")
        kept = self.git("rev-parse", "HEAD")
        self.write("value.txt", "99\n")
        self.write("stray.txt", "x\n")
        self.run_helper("revert", "--log", self.log, "--to", kept)
        self.assertEqual((self.repo / "value.txt").read_text(), "9\n")
        self.assertFalse((self.repo / "stray.txt").exists())
        self.assertTrue((self.repo / self.log).exists())

    def test_revert_refuses_commits_before_the_session_and_other_branches(self):
        base = self.git("rev-parse", "HEAD")
        self.start()
        self.write("value.txt", "9\n")
        self.git("commit", "-qam", "try 9")
        self.run_helper("revert", "--log", self.log, "--to", "HEAD~1")  # the start commit itself is allowed
        self.write("value.txt", "8\n")
        self.git("commit", "-qam", "try 8")
        self.write("other.txt", "1\n")
        self.git("add", "other.txt")
        self.git("commit", "-qm", "other")
        self.git("checkout", "-q", "main")
        self.assertIn("protected", self.run_helper("revert", "--log", self.log, "--to", base, ok=False).stderr)
        self.assertEqual(self.git("rev-parse", "HEAD"), base)

    def test_measure_takes_the_median_and_reports_crashes(self):
        script = self.repo / "bench.py"
        script.write_text("import sys\nprint('METRIC m=7')\nprint('METRIC other=1')\n")
        result = self.run_helper("measure", "--metric-name", "m", "--runs", "3", "--", sys.executable, str(script))
        self.assertEqual(result.stdout.strip(), "7")
        self.assertIn("no 'METRIC n=", self.run_helper("measure", "--metric-name", "n", "--", sys.executable, str(script), ok=False).stderr)
        script.write_text("raise SystemExit(3)\n")
        self.assertIn("crash", self.run_helper("measure", "--metric-name", "m", "--", sys.executable, str(script), ok=False).stderr)

    def test_evaluate_and_log_follow_the_direction(self):
        self.start("lower")
        self.assertIn("baseline", self.run_helper("evaluate", "--log", self.log, "--metric", "10").stdout)
        self.run_helper("log", "--log", self.log, "--metric", "10", "--status", "keep", "--description", "baseline")
        self.assertIn("DECISION: keep", self.run_helper("evaluate", "--log", self.log, "--metric", "9").stdout)
        self.assertIn("DECISION: discard", self.run_helper("evaluate", "--log", self.log, "--metric", "10").stdout)
        self.assertIn("DECISION: discard", self.run_helper("evaluate", "--log", self.log, "--metric", "11").stdout)
        for value, status in ((9, "keep"), (10.5, "discard"), (9.5, "discard")):
            self.run_helper("log", "--log", self.log, "--metric", str(value), "--status", status, "--description", "t")
        status = json.loads(self.run_helper("status", "--log", self.log).stdout)
        self.assertEqual((status["runs"], status["kept"], status["baseline"], status["bestKept"]), (4, 2, 10.0, 9.0))
        self.assertIsNotNone(status["confidence"])

    def test_higher_is_better(self):
        self.start("higher")
        self.run_helper("log", "--log", self.log, "--metric", "10", "--status", "keep", "--description", "baseline")
        self.assertIn("DECISION: keep", self.run_helper("evaluate", "--log", self.log, "--metric", "11").stdout)
        self.assertIn("DECISION: discard", self.run_helper("evaluate", "--log", self.log, "--metric", "9").stdout)

    def test_init_refuses_to_overwrite_a_session(self):
        self.start()
        self.assertIn("exists", self.run_helper("init", "--log", self.log, "--name", "t", "--metric-name", "m", ok=False).stderr)

    def metric_script(self, *runs, crash_on=None):
        """Each call prints the next dict of metrics. The files stay outside the repo."""
        folder = Path(self.temp.name)
        (folder / "count").write_text("0")
        script = folder / "metric.py"
        script.write_text(
            "from pathlib import Path\n"
            "count = Path(__file__).with_name('count')\n"
            "n = int(count.read_text())\n"
            "count.write_text(str(n + 1))\n"
            f"if n == {crash_on!r}:\n"
            "    raise SystemExit(3)\n"
            f"runs = {list(runs)!r}\n"
            "for name, value in runs[n % len(runs)].items():\n"
            "    print(f'METRIC {name}={value}')\n"
        )
        return ["--", sys.executable, str(script)]

    def session(self, *runs, direction="lower", extra=()):
        self.git("checkout", "-q", "-b", "experiment/t")
        self.run_helper("init", "--log", self.log, "--name", "t", "--metric-name", "m", "--direction", direction, *extra)
        self.run_helper("baseline", "--log", self.log, "--runs", str(len(runs)), *self.metric_script(*runs))

    def evaluate(self, metric, *guards, ok=True):
        args = [arg for guard in guards for arg in ("--guard", guard)]
        return self.run_helper("evaluate", "--log", self.log, "--metric", str(metric), *args, ok=ok)

    def decision(self, metric, *guards):
        lines = self.evaluate(metric, *guards).stdout.splitlines()
        return next(line.removeprefix("DECISION: ") for line in lines if line.startswith("DECISION: "))

    def record(self, status, metric=10):
        return self.run_helper("log", "--log", self.log, "--metric", str(metric), "--status", status, "--description", "t").stdout

    def state(self):
        return json.loads(self.run_helper("status", "--log", self.log).stdout)

    def test_baseline_writes_the_band_and_the_baseline_row(self):
        self.session({"m": 10}, {"m": 10.4}, {"m": 9.9})
        _, band, row = [json.loads(line) for line in (self.repo / self.log).read_text().splitlines()]
        self.assertEqual((band["type"], band["values"], band["median"], band["band"]), ("band", [10.0, 10.4, 9.9], 10.0, 0.5))
        self.assertEqual((row["run"], row["status"], row["description"], row["metric"]), (1, "keep", "baseline", 10.0))
        self.assertEqual(self.state()["runs"], 1)

    def test_a_gain_must_be_larger_than_the_band(self):
        self.session({"m": 9.8}, {"m": 10}, {"m": 10.1})
        self.assertEqual(self.decision(9.8), "discard (inside the noise band)")
        self.assertEqual(self.decision(9.7), "discard (inside the noise band)")  # equal to the band
        self.assertEqual(self.decision(9.6), "keep")
        self.assertEqual(self.decision(10), "discard")

    def test_the_band_applies_when_higher_is_better(self):
        self.session({"m": 9}, {"m": 10}, {"m": 11}, direction="higher")
        self.assertEqual(self.decision(12), "discard (inside the noise band)")
        self.assertEqual(self.decision(13), "keep")

    def check_precision_across_kept_rounds(self, direction, sign):
        self.session(*[{"m": sign * v} for v in (1000005.1, 1000005.2, 1000025.1)],
                     direction=direction)
        _, band, row = [json.loads(line) for line in (self.repo / self.log).read_text().splitlines()]
        self.assertEqual(band["median"], sign * 1000005.2)
        self.assertEqual(row["metric"], band["median"])
        self.assertEqual(band["band"], 20)
        for base in (1000005.2, 999985.1):
            # The second group compares against the previously kept candidate.
            candidates = (999985.3, 999985.2, 999985.1) if base == 1000005.2 else (999965.2, 999965.1, 999965.0)
            for candidate, expected in zip(candidates, ("discard (inside the noise band)",
                                                       "discard (inside the noise band)", "keep")):
                with self.subTest(direction=direction, base=base, candidate=candidate):
                    measured = self.run_helper("measure", "--metric-name", "m", "--runs", "3",
                                               *self.metric_script({"m": sign * candidate})).stdout.strip()
                    self.assertEqual(float(measured), sign * candidate)
                    self.assertEqual(self.decision(measured), expected)
                    if expected == "keep":
                        self.record("keep", measured)
                        self.assertEqual(self.state()["bestKept"], sign * candidate)

    def test_precise_lower_metrics_across_kept_rounds(self):
        self.check_precision_across_kept_rounds("lower", 1)

    def test_precise_higher_metrics_across_kept_rounds(self):
        self.check_precision_across_kept_rounds("higher", -1)

    def check_nonrepresentable_band(self, direction, sign):
        low, high = 0.12345678901234566, 1.2345678901234567
        self.session(*[{"m": sign * v} for v in (low, high, high)], direction=direction)
        self.assertIn('"band": 1.11111110111111104,', (self.repo / self.log).read_text())
        self.assertEqual(self.decision(sign * low), "discard (inside the noise band)")
        self.assertEqual(self.decision(sign * 0.1234567890123457), "discard (inside the noise band)")
        self.assertEqual(self.decision(sign * 0.1234567890123456), "keep")
        # Move the best kept value to the opposite end of the same interval.
        self.assertEqual(self.decision(sign * -low), "keep")
        self.record("keep", sign * -low)
        self.assertEqual(self.decision(sign * -high), "discard (inside the noise band)")
        self.assertEqual(self.decision(sign * -1.234567890123457), "keep")

    def test_nonrepresentable_lower_band_across_kept_rounds(self):
        self.check_nonrepresentable_band("lower", 1)

    def test_nonrepresentable_higher_band_across_kept_rounds(self):
        self.check_nonrepresentable_band("higher", -1)

    def test_nonrepresentable_guard_bands_in_both_directions(self):
        low, high = 0.12345678901234566, 1.2345678901234567
        self.session(*[{"m": 10, "size": v, "score": -v} for v in (low, low, high)],
                     extra=("--guard", "size:lower", "--guard", "score:higher"))
        self.assertEqual(self.decision(9, f"size={high}", f"score={-high}"), "keep")
        self.record("keep", 9)
        self.assertIn("guard size got worse", self.decision(8, "size=1.234567890123457", f"score={-high}"))
        self.assertIn("guard score got worse", self.decision(8, f"size={high}", "score=-1.234567890123457"))

    def measured(self, *values, sign=1):
        return self.run_helper("measure", "--metric-name", "m", "--runs", str(len(values)),
                               *self.metric_script(*[{"m": sign * v} for v in values])).stdout.strip()

    def test_the_median_of_an_even_number_of_runs_is_exact(self):
        for direction, sign in (("lower", 1), ("higher", -1)):
            with self.subTest(direction=direction):
                self.session(*[{"m": sign * v} for v in (0.5, 1.0000000000000007, 1.0000000000000009, 1.5)],
                             direction=direction)
                self.assertEqual(self.decision(sign * 8.5e-16), "discard (inside the noise band)")
                self.assertEqual(self.decision(sign * 8e-16), "discard (inside the noise band)")
                self.assertEqual(self.decision(sign * 7.9e-16), "keep")
                (self.repo / self.log).unlink()
                self.git("branch", "-q", "-m", direction)

    def test_a_measured_median_is_exact_in_each_later_round(self):
        for direction, sign in (("lower", 1), ("higher", -1)):
            with self.subTest(direction=direction):
                self.session(*[{"m": sign * v} for v in (1.2, 1.4000000000000001, 1.6)], direction=direction)
                equal = self.measured(1.0, 1.0000000000000002, sign=sign)
                self.assertEqual(equal.lstrip("-"), "1.0000000000000001")
                self.assertEqual(self.decision(equal), "discard (inside the noise band)")
                kept = self.measured(0.9999999999999998, 1.0000000000000002, sign=sign)
                self.assertEqual(self.decision(kept), "keep")
                kept = self.measured(0.9999999999999999, 1.0, sign=sign)
                self.assertEqual(self.decision(kept), "keep")
                self.record("keep", kept)
                self.assertIn(kept, (self.repo / self.log).read_text())
                self.assertEqual(self.decision(self.measured(0.5999999999999999, 0.6, sign=sign)),
                                 "discard (inside the noise band)")
                self.assertEqual(self.decision(self.measured(0.5999999999999998, 0.6, sign=sign)), "keep")
                (self.repo / self.log).unlink()
                self.git("branch", "-q", "-m", direction)

    def test_the_median_of_a_guard_is_exact(self):
        sizes = (1.0, 1.0, 1.0000000000000002, 1.4)
        self.session(*[{"m": 10, "size": -v, "score": v} for v in sizes],
                     extra=("--guard", "size:lower", "--guard", "score:higher"))
        self.assertIn("guard score got worse", self.decision(9, "size=-1", "score=0.6"))
        self.assertIn("guard size got worse", self.decision(9, "size=-0.6", "score=1"))
        self.assertEqual(self.decision(9, "size=-0.6000000000000001", "score=0.6000000000000001"), "keep")

    def test_numbers_that_need_rounding_are_refused(self):
        self.git("checkout", "-q", "-b", "experiment/t")
        self.run_helper("init", "--log", self.log, "--name", "t", "--metric-name", "m")
        before = (self.repo / self.log).read_bytes()
        runs = ({"m": "1e-1500"}, {"m": "1e1500"}, {"m": 1})
        result = self.run_helper("baseline", "--log", self.log, "--runs", "3", *self.metric_script(*runs), ok=False)
        self.assertIn("cannot be compared exactly", result.stderr)
        self.assertEqual((self.repo / self.log).read_bytes(), before)

    def test_a_small_negative_metric_has_no_exponent(self):
        self.session(*[{"m": -1e-07}] * 3)
        self.assertEqual(self.measured(-2e-07), "-0.0000002")
        self.assertEqual(self.decision(self.measured(-2e-07)), "keep")

    def test_text_in_the_log_stays_as_it_was(self):
        self.session(*[{"m": 10}] * 3)
        self.run_helper("log", "--log", self.log, "--metric", "9.10", "--status", "keep", "--description", '1.50 "x"',
                        "--note", '{"a": 0.10, "b": "2.50"}')
        row = json.loads((self.repo / self.log).read_text().splitlines()[-1])
        self.assertEqual((row["metric"], row["description"], row["note"]), (9.1, '1.50 "x"', {"a": 0.1, "b": "2.50"}))

    def test_measure_preserves_precision_and_numeric_first_line_before_guards(self):
        result = self.run_helper("measure", "--metric-name", "m", "--guard", "size", "--runs", "2",
                                 *self.metric_script({"m": 999985.2, "size": 1000005.1},
                                                     {"m": 999985.4, "size": 1000005.3}))
        self.assertEqual(result.stdout.splitlines(), ["999985.3", "size=1000005.2"])

    def test_a_zero_band_keeps_any_gain_and_not_an_unchanged_long_metric(self):
        self.session(*[{"m": 1234565}] * 3)
        printed = self.run_helper("measure", "--metric-name", "m", *self.metric_script({"m": 1234565})).stdout.strip()
        self.assertEqual(self.decision(printed), "discard")
        self.assertEqual(self.decision(1234550), "keep")

    def test_guards_compare_with_the_baseline_and_their_own_band(self):
        runs = [{"m": 10, "size": size, "score": score} for size, score in ((100, 50), (102, 50), (101, 50))]
        self.session(*runs, extra=("--guard", "size:lower", "--guard", "score:higher"))
        self.assertEqual(self.decision(5, "size=103", "score=50"), "keep")
        self.assertIn("guard size got worse", self.decision(5, "size=104", "score=50"))
        self.assertIn("guard score got worse", self.decision(5, "size=101", "score=49"))
        self.assertIn("size", self.evaluate(5, "score=50", ok=False).stderr)
        for bad in ("other=1", "score=50", "size=nan", "size=x"):
            self.assertIn("error:", self.evaluate(5, "size=101", "score=50", bad, ok=False).stderr)

    def test_guards_need_a_baseline(self):
        self.git("checkout", "-q", "-b", "experiment/t")
        self.run_helper("init", "--log", self.log, "--name", "t", "--metric-name", "m", "--guard", "size:lower")
        self.assertIn("baseline", self.evaluate(5, "size=1", ok=False).stderr)

    def test_init_refuses_bad_guards_and_limits(self):
        self.git("checkout", "-q", "-b", "experiment/t")
        for extra in (["--guard", "size"], ["--guard", ":lower"], ["--guard", "m:lower"],
                      ["--guard", "a:lower", "--guard", "a:higher"], ["--max-failures", "0"]):
            self.run_helper("init", "--log", self.log, "--name", "t", "--metric-name", "m", *extra, ok=False)
            self.assertFalse((self.repo / self.log).exists())

    def test_measure_prints_each_guard_after_the_metric(self):
        runs = [{"m": 7, "size": 1234565}] * 3
        self.session(*runs, extra=("--guard", "size:lower"))
        result = self.run_helper("measure", "--metric-name", "m", "--guard", "size", *self.metric_script(*runs))
        self.assertEqual(result.stdout.splitlines(), ["7", "size=1234565"])
        self.assertEqual(self.decision(6, result.stdout.splitlines()[1]), "keep")

    def test_baseline_refuses_changed_code_a_used_log_and_few_runs(self):
        self.start()
        command = self.metric_script({"m": 10})
        baseline = ("baseline", "--log", self.log)
        self.assertIn("at least 3", self.run_helper(*baseline, "--runs", "2", *command, ok=False).stderr)
        self.write("value.txt", "9\n")
        self.assertIn("uncommitted", self.run_helper(*baseline, *command, ok=False).stderr)
        self.git("commit", "-qam", "try 9")
        self.assertIn("start commit", self.run_helper(*baseline, *command, ok=False).stderr)
        self.git("checkout", "-q", "-B", "experiment/t", "HEAD~1")
        self.run_helper(*baseline, *command)
        self.assertIn("already has", self.run_helper(*baseline, *command, ok=False).stderr)

    def test_a_crash_in_baseline_leaves_the_log_as_it_was(self):
        self.start()
        before = (self.repo / self.log).read_bytes()
        result = self.run_helper("baseline", "--log", self.log, *self.metric_script({"m": 10}, crash_on=2), ok=False)
        self.assertEqual(result.returncode, 2)
        self.assertEqual((self.repo / self.log).read_bytes(), before)

    def test_failures_in_a_row_stop_the_loop_until_a_kept_round(self):
        self.session(*[{"m": 10}] * 3)
        for status in ("discard", "crash", "checks_failed", "discard"):
            self.assertNotIn("STOP", self.record(status))
        self.assertIn("STOP: 5 failures in a row", self.record("crash"))
        self.assertEqual((self.state()["failuresInARow"], self.state()["stop"]), (5, True))
        self.assertNotIn("STOP", self.record("keep", 9))
        self.assertEqual((self.state()["failuresInARow"], self.state()["stop"]), (0, False))

    def test_max_failures_sets_the_limit(self):
        self.session(*[{"m": 10}] * 3, extra=("--max-failures", "2"))
        self.assertNotIn("STOP", self.record("discard"))
        self.assertIn("STOP: 2 failures in a row", self.record("discard"))

    def test_an_older_log_has_no_band_and_no_limit(self):
        self.start()
        path = self.repo / self.log
        config = json.loads(path.read_text())
        del config["guards"], config["maxFailures"]
        path.write_text(json.dumps(config) + "\n")
        self.record("keep")
        result = self.evaluate(9.999).stdout
        self.assertIn("no noise band", result)
        self.assertIn("DECISION: keep", result)
        for _ in range(6):
            self.assertNotIn("STOP", self.record("discard"))
        self.assertFalse(self.state()["stop"])


if __name__ == "__main__":
    unittest.main()
