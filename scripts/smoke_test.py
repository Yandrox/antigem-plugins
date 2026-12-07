#!/usr/bin/env python3
"""Lightweight smoke tests for repo maintenance scripts.

These tests only exercise pure/local helper logic and subprocess checks.
They do NOT execute plugin runtime code.
"""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS = ROOT / 'scripts'
sys.path.insert(0, str(SCRIPTS))

import generate_plugin_readmes as gpr  # noqa: E402


def fail(msg):
    print(f'ERROR: {msg}')
    return False


def test_split_desc():
    es, en = gpr.split_desc('ES: Hola / EN: Hello')
    ok = True
    if es != 'Hola' or en != 'Hello':
        ok = fail(f'split_desc bilingual failed: {es!r} {en!r}')
    es2, en2 = gpr.split_desc('Solo texto')
    if es2 != 'Solo texto' or en2 != 'Solo texto':
        ok = fail(f'split_desc plain failed: {es2!r} {en2!r}')
    return ok


def test_perm_notes():
    notes, sensitive = gpr.perm_notes({'permissions': ['storage', 'antigemFiles']})
    ok = True
    if sensitive:
        ok = fail('perm_notes marked limited permissions as sensitive')
    if not any('storage' in n for n in notes):
        ok = fail('perm_notes missing permissions')
    notes2, sensitive2 = gpr.perm_notes({'permissions': ['debugger', 'antigemFiles'], 'host_permissions': ['<all_urls>']})
    if not sensitive2:
        ok = fail('perm_notes did not flag sensitive permissions')
    if not any('Sensitive' in n for n in notes2):
        ok = fail('perm_notes missing sensitive note')
    return ok


def test_index_and_manifests_parse():
    ok = True
    idx = json.loads((ROOT / 'antigem-plugins.json').read_text(encoding='utf-8'))
    plugins = idx.get('plugins')
    if not isinstance(plugins, list) or not plugins:
        return fail('index plugins missing/empty')
    for p in plugins:
        mpath = ROOT / p['path'] / 'manifest.json'
        if not mpath.exists():
            ok = fail(f'missing manifest: {mpath}')
            continue
        m = json.loads(mpath.read_text(encoding='utf-8'))
        if m.get('id') != p.get('id'):
            ok = fail(f'id mismatch for {p.get("id")}')
    return ok


def run(cmd):
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
    out = ((r.stdout or '') + (r.stderr or '')).strip()
    return r.returncode, out


def test_commands():
    ok = True
    for cmd in (
        [sys.executable, '-m', 'py_compile', 'scripts/validate_repo.py', 'scripts/generate_plugin_readmes.py', 'scripts/smoke_test.py'],
        [sys.executable, 'scripts/generate_plugin_readmes.py', '--check'],
        [sys.executable, 'scripts/validate_repo.py'],
    ):
        code, out = run(cmd)
        if code != 0:
            ok = fail(f'command failed: {" ".join(cmd)}\n{out[-500:]}')
    return ok


def main():
    tests = [
        ('split_desc', test_split_desc),
        ('perm_notes', test_perm_notes),
        ('index/manifests parse', test_index_and_manifests_parse),
        ('script commands', test_commands),
    ]
    passed = 0
    failed = 0
    for name, fn in tests:
        try:
            if fn():
                print(f'OK: {name}')
                passed += 1
            else:
                print(f'FAIL: {name}')
                failed += 1
        except Exception as e:
            print(f'ERROR: {name}: {e}')
            failed += 1
    print('---')
    print(f'Smoke tests: {passed} passed, {failed} failed')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
