#!/usr/bin/env python3
"""shader-audit.py's rules for H1, its stall and H4, on takes made up after real-perf run 51029247604 (Metal, macos-15).
Usage: python3 tools/perf/shader-audit-test.py"""
import importlib.util
import pathlib
import unittest

spec = importlib.util.spec_from_file_location("shader_audit", pathlib.Path(__file__).with_name("shader-audit.py"))
A = importlib.util.module_from_spec(spec)
spec.loader.exec_module(A)

COLS = ["c", "t", "v", "f", "o", "nm", "cp", "lk", "r", "rs", "b", "x"]
REP = {"browser": "webkit", "platform": "darwin", "renderer": "Apple GPU", "classes": {"bake": {"repeatNet": {"median": 15.25}}, "main": {"numerals": {"median": 225}}}}


def device(waits, night=0, baked=(), window="switch", **kw):
    """One take: a bake's program, `night` programs that stay in the queue to the end, then a window with a repeat of the bake's
    program per wait, and a new program per entry of `baked` that differs from another in a number only."""
    P = []

    def link(v, o, nm, ms, r=None, x=None):
        t = len(P) * 10
        P.append([1, t, v, "f", o, nm, 0, 0, r, None, ["getProgramParameter", t, ms] if ms is not None else None, x])
    link("bake", "bake", "MeshBasicMaterial", 80, x=5)
    for i in range(night):
        link(f"n{i}", "night", "MeshStandardMaterial", None, r=1e6)
    a = len(P)
    for ms in waits:
        link("bake", "bake", "MeshBasicMaterial", ms, x=len(P) * 10 + 5)
    for i, ms in enumerate(baked):
        link(f"b{i}", "warm", "MeshStandardMaterial", ms)
    dup = [{"n": len(waits), "cause": "impGeo bm.dispose", "origin": "bake", "pair": "bake+f"}] if waits else []
    near = [{"n": len(baked), "cause": "baked literal", "origin": "warm", "name": "MeshStandardMaterial", "at": "rgb*=1.000"}] if baked else []
    w = {"window": window, "scene": "cn", "range": [a, len(P)], "dupGroups": dup, "nearDup": near}
    t = {"order": "tour", "mode": "default", "cols": COLS, "programs": P, "windows": [w], "whole": w}
    return {"browser": "webkit", "platform": "darwin", "renderer": "Apple GPU", "parallelCompile": True, "takes": [t], **kw}


def both(*D):
    """The takes of several made-up devices as one device's."""
    return {**D[0], "takes": [t for d in D for t in d["takes"]]}


IDLE = [2] * 40 + [3] * 4 + [6, 15, 126]                # an idle queue: 2 ms each, a few long ones
STALL = [2656, 5, 5, 4] + [3] * 26                      # iPhone, tour, to cn: the first waits for the night pass, 2744 ms in all


class Rules(unittest.TestCase):
    def h1(self, d, rep=REP):
        return A.h1(d, d["takes"], rep)

    def stall(self, d):
        return A.h1_stall(d, d["takes"])

    def test_churn_on_an_idle_queue_is_no_go(self):
        d = device(IDLE)
        v, why = self.h1(d)
        self.assertEqual(v, A.NOGO)
        self.assertIn("waits 2.0 ms on one", why)
        self.assertIn("most 126", why)
        self.assertEqual(self.stall(d)[0], A.NOTSEEN)

    def test_a_stall_is_seen_and_not_counted_as_churn(self):
        d = both(device(IDLE), device(STALL, night=40))
        self.assertEqual(self.h1(d)[0], A.NOGO)
        v, why, most = self.stall(d)
        self.assertEqual((v, most), (A.SEEN, 2656))
        self.assertIn("30 of 77 repeats", why)
        self.assertIn("1 of them waited 200 ms or more: 2656 ms in the switch to cn (tour), 40 night ahead", why)
        self.assertIn("The other 29: median 3.0 ms", why)

    def test_a_stall_in_a_stay_is_seen(self):
        d = device([4277], night=39, window="dwell")
        self.assertEqual(self.h1(d)[0], A.NOGO)
        v, why, most = self.stall(d)
        self.assertEqual((v, most), (A.SEEN, 4277))
        self.assertIn("the stay in cn", why)

    def test_dear_churn_is_go(self):
        self.assertEqual(self.h1(device([15] * 47))[0], A.GO)

    def test_a_long_wait_on_an_idle_queue_is_no_stall(self):
        d = device(IDLE + [366])
        self.assertEqual(self.stall(d)[0], A.NOTSEEN)
        self.assertIn("most 366", self.h1(d)[1])

    def test_no_idle_repeat_or_no_replay_is_pending(self):
        self.assertEqual(self.h1(device(STALL, night=40))[0], A.PENDING)
        self.assertEqual(self.h1(device(IDLE), None)[0], A.PENDING)

    def test_a_driver_that_does_not_tell_is_pending(self):
        d = device(STALL, night=40, parallelCompile=False)
        self.assertEqual((self.h1(d)[0], self.stall(d)[0]), (A.PENDING, A.PENDING))

    def test_software_gl_is_pending(self):
        d = device(STALL, night=40, platform="linux")
        self.assertEqual((self.h1(d)[0], self.stall(d)[0]), (A.PENDING, A.PENDING))

    def h4(self, baked):
        d = device([], baked=baked)
        return A.h4(d, d["takes"], REP)

    def test_drivers_time_alone_is_no_go(self):
        v, why = self.h4([0, 1])
        self.assertEqual(v, A.NOGO)
        self.assertIn("450 ms", why)
        self.assertIn("the two do not agree", why)

    def test_drivers_time_and_a_wait_is_go(self):
        self.assertEqual(self.h4([150, 150])[0], A.GO)

    def test_a_wait_that_may_be_another_programs_is_pending(self):
        d = device([], baked=[0, 0, 300])
        d["takes"][0]["windows"][0]["nearDup"][0]["n"] = 1
        self.assertEqual(A.h4(d, d["takes"], REP)[0], A.PENDING)

    def test_the_summary_keeps_the_stall(self):
        d = both(device(IDLE), device(STALL, night=40))
        for t in d["takes"]:
            for w in t["windows"]:
                w.update(novel={"seenVsNovelFs": 0}, link={"pendingAtClick": 0})
            t["keyCheck"] = {"sameTextGroups": 0, "distinctKeys": 1}
        L = A.verdicts([d], [REP])
        self.assertTrue(any(x.startswith("| H1 |") and x.endswith("| **NO-GO** | **PENDING** |") for x in L))
        self.assertTrue(any(x.startswith("| H1 stall |") and "| **SEEN**, up to 2656 ms |" in x for x in L))


if __name__ == "__main__":
    unittest.main()
