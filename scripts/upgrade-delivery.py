"""Execute from the extracted distribution, not the attached app."""
from pathlib import Path
import hashlib,sys
previous={'.gitignore': '3c5c417b2da943625f34215e9b959c4a3395dd9098ec87a9dabc5047776a3d0e', 'CLAUDE.md': '507c2fe6ca182cd556c0ae1ccb0297613f2c00e486395fdca7ee363179335d98', 'AGENTS.md': '6603464bfde5c07b0d394329d480846b7b9916113013ce31079d1570ea96488b', 'README.md': '64859ee26d1165ed978ba257278ba189c9541a3a760b0ca359160764625a845c', 'docs/DELIVERY.md': None, 'docs/OPERACION.md': '54fd7d84d12d18ce36ee0ba9f36be063c5db50adbbd881046b5d9529eeaa3bd3', 'prompts/ORCHESTRATOR.md': '06e2dbb90d14add4a44acb596170de921b9abdc7aa635a213ab3774701fbfec7', 'prompts/ASSESSMENT.md': 'ba705c2bac034fae332022a5df083c0090e9bebc680ad19b1f5e6c604c21c4a1', 'prompts/HUMAN-APPROVAL.md': 'd3eda169f5ffa08781a349897c3bf4f8a55072224e4bb48c572e6f8ad0a4dfb1', 'scripts/delivery.py': None, 'scripts/delivery-verify.sh': None, 'scripts/session.py': 'cadace9a9b9ac4e5ed4d7f51cf967d680323ecd825e6f2e100f525a3ce62822e', 'scripts/harness-attach.py': '4133245a92920d0c5d6aae7e3ff24a6c6dd903a47df3c4d56e86bc26e5267c49', 'templates/README.template.md': None, 'templates/FINAL-NOTES.template.md': None, 'config/vercelignore.example': 'da5629660d321f2c8051b96483a4e9ca1febbc325f03cef7aba3bd0419cae4d2', '.claude/agents/delivery-specialist.md': None, '.claude/skills/mobile-web-challenge/SKILL.md': '16bf70137dd98c63291e0ddc543890509f31a86e9f5d9290632959986075073e'}
src=Path(__file__).resolve().parents[1]
dst=Path(sys.argv[1]).resolve()
if dst==src or not (dst/'package.json').is_file(): sys.exit('Indica la raíz de la app Expo')
conflicts=[]
for name,digest in previous.items():
    if name=="docs/PLAN.md": continue
    p=dst/('README.harness.md' if name=='README.md' else name)
    if digest is None and p.resolve()==p and not p.exists():
        import shutil
        p.parent.mkdir(parents=True,exist_ok=True)
        shutil.copy2(src/name,p)
        continue
    if p.resolve()!=p or not p.is_file():
        conflicts.append(name)
        continue
    new=(src/name).read_bytes()
    if p.read_bytes()==new: continue
    if hashlib.sha256(p.read_bytes()).hexdigest()!=digest:
        conflicts.append(name)
        continue
    p.write_bytes(new)
    print('Actualizado',name)
if conflicts: print('Conservados para revisión manual: '+', '.join(conflicts))


import subprocess
if (dst/'.git').exists():
    exclude=Path(subprocess.check_output(['git','rev-parse','--git-path','info/exclude'],cwd=dst,text=True).strip())
    if not exclude.is_absolute(): exclude=dst/exclude
    exclude.parent.mkdir(parents=True,exist_ok=True)
    if not exclude.exists() or '/delivery/DELIVERY-CHECKLIST.md' not in exclude.read_text():
        with exclude.open('a') as f: f.write('\n/delivery/DELIVERY-CHECKLIST.md\n')
print('Relee docs/DELIVERY.md. Conserva notas anteriores y revisa los conflictos.')
