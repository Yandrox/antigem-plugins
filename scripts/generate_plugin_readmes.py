#!/usr/bin/env python3
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / 'antigem-plugins.json'

SENSITIVE = {'debugger', 'tabs', 'scripting', 'activeTab'}


def load_json(p):
    return json.loads(Path(p).read_text(encoding='utf-8'))


def esc(s):
    return str(s or '').replace('\n', ' ').strip()


def split_desc(desc):
    desc = esc(desc)
    es = desc
    en = desc
    if desc.startswith('ES: '):
        rest = desc[4:]
        if ' / EN: ' in rest:
            es, en = rest.split(' / EN: ', 1)
        elif ' / ' in rest:
            es, en = rest.split(' / ', 1)
        else:
            es = rest
    elif ' / EN: ' in desc:
        es, en = desc.split(' / EN: ', 1)
    elif ' / ' in desc:
        es, en = desc.split(' / ', 1)
    return es.strip(), en.strip()


def perm_notes(manifest):
    perms = manifest.get('permissions') or []
    host = manifest.get('host_permissions') or []
    content = manifest.get('content_scripts') or []
    notes = []
    sens = [p for p in perms if p in SENSITIVE]
    if host:
        sens = sens + [f"host_permissions:{','.join(host)}"]
    if content:
        sens = sens + ['content_scripts']
    if sens:
        notes.append('Sensitive / Sensible: ' + ', '.join(sens))
    if perms:
        notes.append('Permissions / Permisos: ' + ', '.join(perms))
    else:
        notes.append('Permissions / Permisos: none / ninguno')
    return notes, bool(sens)


def skill_files(plugin_dir):
    skills_dir = plugin_dir / 'skills'
    out = []
    if not skills_dir.exists():
        return out
    for dp, ds, fs in os.walk(skills_dir):
        for f in sorted(fs):
            if f.endswith('.md'):
                out.append(Path(dp, f).relative_to(plugin_dir).as_posix())
    return sorted(out)


def render_readme(p, manifest):
    pid = manifest.get('id', p['id'])
    name = manifest.get('name', p['name'])
    version = manifest.get('version', '')
    es, en = split_desc(manifest.get('description', p.get('description', '')))
    tools = manifest.get('mcp_tools') or []
    pnotes, sensitive = perm_notes(manifest)
    skills = skill_files(ROOT / p['path'])

    lines = []
    lines.append(f"# {name}")
    lines.append("")
    lines.append(f"- **ID / ID:** `{pid}`")
    lines.append(f"- **Version / Versión:** `{version}`")
    lines.append(f"- **Type / Tipo:** {'MCP (' + str(len(tools)) + ' tools)' if tools else 'Skills-only / Solo skills'}")
    lines.append(f"- **Path / Ruta:** `{p['path']}/`")
    lines.append("")
    lines.append("## Description / Descripción")
    lines.append("")
    lines.append(f"- **ES:** {es}")
    lines.append(f"- **EN:** {en}")
    lines.append("")
    lines.append("## Permissions / Permisos")
    lines.append("")
    for n in pnotes:
        lines.append(f"- {n}")
    if sensitive:
        lines.append("- Use only when needed; review inputs/outputs and follow least-privilege. / Úsalo solo cuando haga falta; revisa entradas/salidas y aplica mínimo privilegio.")
    lines.append("")

    if tools:
        lines.append("## MCP Tools / Tools MCP")
        lines.append("")
        lines.append("| Tool | Description |")
        lines.append("|------|-------------|")
        for t in tools:
            lines.append(f"| `{t.get('name','')}` | {esc(t.get('description',''))} |")
        lines.append("")

    if skills:
        lines.append("## Skills")
        lines.append("")
        for sk in skills:
            lines.append(f"- `{sk}`")
        lines.append("")

    lines.append("## Usage / Uso")
    lines.append("")
    if tools:
        lines.append("- Install/enable the plugin in AntiGem, then call its MCP tools from an agent that has this plugin available. / Instala/habilita el plugin en AntiGem y llama sus tools MCP desde un agente que lo tenga disponible.")
        lines.append("- Validate inputs and review results before applying destructive or remote actions. / Valida entradas y revisa resultados antes de aplicar acciones destructivas o remotas.")
    else:
        lines.append("- Install/enable the plugin in AntiGem and load/use its skills when relevant. / Instala/habilita el plugin en AntiGem y carga/usa sus skills cuando aplique.")
        lines.append("- This plugin is guidance-only (no MCP tools). / Este plugin es solo de guía (sin tools MCP).")
    lines.append("")
    lines.append("## Notes / Notas")
    lines.append("")
    lines.append("- Offline-first; no secrets/credentials should be committed. / Offline-first; no se deben commitear secretos/credenciales.")
    lines.append("- Catalog source of truth: `antigem-plugins.json` + this plugin's `manifest.json`. / Fuente de verdad del catálogo: `antigem-plugins.json` + el `manifest.json` del plugin.")
    lines.append("")
    lines.append("## Validation / Validación")
    lines.append("")
    lines.append("```bash")
    lines.append("python3 scripts/validate_repo.py")
    lines.append("```")
    lines.append("")
    return '\n'.join(lines)


def main():
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true', help='Fail if generated READMEs differ (do not write)')
    args = ap.parse_args()

    idx = load_json(INDEX)
    changed = []
    for p in idx['plugins']:
        plugin_dir = ROOT / p['path']
        manifest = load_json(plugin_dir / 'manifest.json')
        content = render_readme(p, manifest)
        out = plugin_dir / 'README.md'
        old = out.read_text(encoding='utf-8') if out.exists() else None
        if old != content:
            changed.append(out.relative_to(ROOT).as_posix())
            if not args.check:
                out.write_text(content, encoding='utf-8')
                print('wrote', out.relative_to(ROOT).as_posix())
        elif not args.check:
            print('ok', out.relative_to(ROOT).as_posix())

    if args.check:
        if changed:
            print('Out of date plugin READMEs:')
            for c in changed:
                print(' -', c)
            print(f'FAILED ({len(changed)} file(s) out of date)')
            raise SystemExit(1)
        print(f'OK ({len(idx["plugins"])} plugin READMEs up to date)')
        return

    print(f'done {len(idx["plugins"])} plugins, updated {len(changed)}')


if __name__ == '__main__':
    main()
