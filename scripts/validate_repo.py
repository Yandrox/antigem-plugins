#!/usr/bin/env python3
import json
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / 'antigem-plugins.json'
READMES = [ROOT / 'README.md', ROOT / 'docs' / 'README.es.md']
BADGE = ROOT / 'assets' / 'badges' / 'plugins.svg'
REQUIRED_INDEX_FIELDS = ['id', 'name', 'path', 'description', 'tags']


def err(errors, msg):
    errors.append(msg)
    print(f'ERROR: {msg}')


def warn(warnings, msg):
    warnings.append(msg)
    print(f'WARN: {msg}')


def load_json(path, errors):
    try:
        return json.loads(path.read_text(encoding='utf-8'))
    except Exception as e:
        err(errors, f'{path.relative_to(ROOT)}: invalid JSON ({e})')
        return None


def main():
    errors = []
    warnings = []

    if not INDEX.exists():
        err(errors, 'antigem-plugins.json not found')
        print_result(errors, warnings)
        return 1

    index = load_json(INDEX, errors)
    if index is None:
        print_result(errors, warnings)
        return 1

    plugins = index.get('plugins')
    if not isinstance(plugins, list):
        err(errors, 'antigem-plugins.json: "plugins" must be an array')
        print_result(errors, warnings)
        return 1

    seen_ids = set()
    seen_paths = set()
    ids = []
    for i, p in enumerate(plugins):
        ctx = f'index.plugins[{i}]'
        if not isinstance(p, dict):
            err(errors, f'{ctx}: must be an object')
            continue
        for f in ['id','name','path','description']:
            if not p.get(f):
                err(errors, f'{ctx}: missing field "{f}"')
        if not p.get('tags'):
            warn(warnings, f'{ctx}: missing "tags" (recommended)')
        pid = p.get('id')
        ppath = p.get('path')
        if isinstance(pid, str):
            if pid in seen_ids:
                err(errors, f'{ctx}: duplicate id "{pid}"')
            seen_ids.add(pid)
            ids.append(pid)
            if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', pid):
                warn(warnings, f'{ctx}: id "{pid}" is not kebab-case')
        if isinstance(ppath, str):
            if ppath in seen_paths:
                err(errors, f'{ctx}: duplicate path "{ppath}"')
            seen_paths.add(ppath)

    # badge count
    if BADGE.exists():
        badge = BADGE.read_text(encoding='utf-8', errors='ignore')
        # badge may contain multiple <text> nodes; prefer the last integer text.
        nums = re.findall(r'>(\d+)<\/text>', badge)
        if nums:
            n = int(nums[-1])
            if n != len(plugins):
                err(errors, f'assets/badges/plugins.svg: count {n} != index count {len(plugins)}')
        else:
            warn(warnings, 'assets/badges/plugins.svg: could not detect count')
    else:
        err(errors, 'assets/badges/plugins.svg: missing')

    # readmes
    index_id_set = set(ids)
    for readme in READMES:
        if not readme.exists():
            err(errors, f'{readme.relative_to(ROOT)}: missing')
            continue
        text = readme.read_text(encoding='utf-8')
        found = re.findall(r'\|\s*`([^`]+)`\s*\|', text)
        found_set = set(found)
        missing = [pid for pid in ids if pid not in found_set]
        extra = [f for f in found if f not in index_id_set]
        if missing:
            err(errors, f'{readme.relative_to(ROOT)}: missing IDs in table: {missing}')
        if extra:
            err(errors, f'{readme.relative_to(ROOT)}: extra IDs in table: {extra}')
        if len(found) != len(ids):
            err(errors, f'{readme.relative_to(ROOT)}: table row count {len(found)} != index count {len(ids)}')
        # link check for plugin paths
        for p in plugins:
            ppath = p.get('path')
            if not isinstance(ppath, str):
                continue
            if readme.name == 'README.md':
                link = f'](./{ppath}/)'
            else:
                link = f'](../{ppath}/)'
            if link not in text:
                err(errors, f'{readme.relative_to(ROOT)}: missing link {link} for {p.get("id")}')

        # badge label in header
        mcount = re.search(r'PLUGINS:\s*(\d+)', text)
        if mcount and int(mcount.group(1)) != len(plugins):
            err(errors, f'{readme.relative_to(ROOT)}: header badge PLUGINS count {mcount.group(1)} != index count {len(plugins)}')

    # per plugin
    for p in plugins:
        if not isinstance(p, dict):
            continue
        pid = p.get('id', '<unknown>')
        ppath = p.get('path')
        if not isinstance(ppath, str):
            continue
        pdir = ROOT / ppath
        if not pdir.exists():
            err(errors, f'{pid}: path "{ppath}" does not exist')
            continue
        manifest_path = pdir / 'manifest.json'
        if not manifest_path.exists():
            err(errors, f'{pid}: missing manifest.json')
            continue
        m = load_json(manifest_path, errors)
        if m is None:
            continue

        # manifest checks
        mid = m.get('id')
        if mid != pid:
            err(errors, f'{pid}: manifest.id "{mid}" != index id "{pid}"')
        for field in ['name', 'version', 'description', 'manifest_version']:
            if not m.get(field):
                err(errors, f'{pid}: manifest missing "{field}"')
        if m.get('manifest_version') != 3:
            warn(warnings, f'{pid}: manifest_version is {m.get("manifest_version")!r} (expected 3)')
        # name/desc consistency with index (soft for name)
        if p.get('name') and m.get('name') and p['name'] != m['name']:
            err(errors, f'{pid}: name mismatch index="{p["name"]}" manifest="{m["name"]}"')
        if p.get('description') and m.get('description') and p['description'] != m['description']:
            warn(warnings, f'{pid}: description differs between index and manifest (keep them in sync)')

        icon = m.get('icon', 'icon.svg')
        if icon:
            icon_path = pdir / icon
            if not icon_path.exists():
                err(errors, f'{pid}: icon file missing ({icon})')

        tools = m.get('mcp_tools') or []
        bg = m.get('background') or {}
        worker = bg.get('service_worker') if isinstance(bg, dict) else None
        worker_path = pdir / 'worker.js'
        has_worker_file = worker_path.exists()

        if tools:
            if not isinstance(tools, list):
                err(errors, f'{pid}: mcp_tools must be an array')
                tools = []
            if not worker:
                err(errors, f'{pid}: has mcp_tools but missing background.service_worker')
            else:
                sw = pdir / str(worker)
                if not sw.exists():
                    err(errors, f'{pid}: background.service_worker file missing ({worker})')
            seen_tools = set()
            for t in tools:
                if not isinstance(t, dict):
                    err(errors, f'{pid}: tool entry must be object')
                    continue
                tname = t.get('name')
                if not tname:
                    err(errors, f'{pid}: tool missing name')
                    continue
                if tname in seen_tools:
                    err(errors, f'{pid}: duplicate tool name "{tname}"')
                seen_tools.add(tname)
                if not t.get('description'):
                    err(errors, f'{pid}: tool "{tname}" missing description')
                schema = t.get('inputSchema')
                if not isinstance(schema, dict):
                    err(errors, f'{pid}: tool "{tname}" missing/invalid inputSchema')
                elif schema.get('type') != 'object':
                    warn(warnings, f'{pid}: tool "{tname}" inputSchema.type is not "object"')

        if has_worker_file and not worker:
            err(errors, f'{pid}: worker.js exists but background.service_worker not declared')
        if worker and not (pdir / str(worker)).exists():
            # already reported above when tools exist; report also when no tools
            if not tools:
                err(errors, f'{pid}: declared service_worker missing ({worker})')

        # node --check for js files
        js_files = []
        if has_worker_file:
            js_files.append(worker_path)
        lib = pdir / 'lib'
        if lib.exists():
            js_files.extend(sorted(lib.rglob('*.js')))
        for js in js_files:
            try:
                r = subprocess.run(['node', '--check', str(js)], capture_output=True, text=True)
            except FileNotFoundError:
                warn(warnings, 'node not found; skipping JS syntax checks')
                js_files = []
                break
            if r.returncode != 0:
                msg = (r.stderr or r.stdout or '').strip().splitlines()
                msg = msg[-1] if msg else 'syntax error'
                err(errors, f'{pid}: node --check failed for {js.relative_to(ROOT)}: {msg}')

        # per-plugin README exists (freshness checked globally below)
        readme_path = pdir / 'README.md'
        if not readme_path.exists():
            err(errors, f'{pid}: missing README.md (run python3 scripts/generate_plugin_readmes.py)')

    # per-plugin README freshness
    try:
        r = subprocess.run([sys.executable, str(ROOT / 'scripts' / 'generate_plugin_readmes.py'), '--check'], capture_output=True, text=True)
        if r.returncode != 0:
            msg = (r.stdout or r.stderr or '').strip().splitlines()
            msg = msg[-1] if msg else 'plugin READMEs out of date'
            err(errors, f'per-plugin READMEs not up to date (run: python3 scripts/generate_plugin_readmes.py): {msg}')
    except Exception as e:
        err(errors, f'could not check per-plugin READMEs: {e}')

    # per-plugin READMEs must be up to date
    try:
        r = subprocess.run([sys.executable, str(ROOT / 'scripts' / 'generate_plugin_readmes.py'), '--check'], capture_output=True, text=True)
        if r.returncode != 0:
            out = (r.stdout or r.stderr or '').strip().splitlines()
            tail = out[-1] if out else 'plugin READMEs out of date'
            err(errors, f'per-plugin READMEs out of date (run: python3 scripts/generate_plugin_readmes.py) [{tail}]')
        else:
            out = (r.stdout or '').strip().splitlines()
            if out:
                print(out[-1])
    except Exception as e:
        err(errors, f'failed to check per-plugin READMEs: {e}')

    # global check: per-plugin READMEs up to date
    try:
        r = subprocess.run([sys.executable, str(ROOT / 'scripts' / 'generate_plugin_readmes.py'), '--check'], capture_output=True, text=True)
        if r.returncode != 0:
            out = (r.stdout or r.stderr or '').strip().splitlines()
            for line in out[-20:]:
                if line.startswith(' - '):
                    err(errors, f'per-plugin README out of date: {line[3:].strip()}')
            if not any('per-plugin README out of date' in e for e in errors):
                err(errors, 'per-plugin READMEs are out of date (run python3 scripts/generate_plugin_readmes.py)')
    except Exception as e:
        warn(warnings, f'Could not run generate_plugin_readmes.py --check: {e}')

    print_result(errors, warnings)
    return 1 if errors else 0


def print_result(errors, warnings):
    print('---')
    print(f'Validation result: {len(errors)} error(s), {len(warnings)} warning(s)')
    if errors:
        print('FAILED')
    else:
        print('OK')


if __name__ == '__main__':
    sys.exit(main())
