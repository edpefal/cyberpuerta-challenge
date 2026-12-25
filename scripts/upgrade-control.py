"""Execute from the extracted distribution, not the attached app."""
from pathlib import Path
import hashlib,sys
previous={'.gitignore': '37ac3a16d56b86a8d1000ceed54c1975da55c0cf262ea2d87fff37b24631f19d', 'CLAUDE.md': '9d9c342ed43d7e8c8f01238e0affdb07307ba3b75e3760b4ab83df58b82f21dd', 'AGENTS.md': '71ddcc2711ff99348dc68abb98ab3972c44f5da50113b41384267851db7ec362', 'README.md': 'f6a4177a9ba676c8abb74e3d93ac596979eb255eac07c768d5962e1d9b08a4c7', 'docs/DEPLOYMENT.md': '9be6903060d15c8fc25d693ba8e2aba92db79028953465ee0c7f8b87b0d08696', 'docs/SYNC.md': '0ef10df7ebd62adb4b573564a82ad08c12f4e5723730f1a43df0d2dfd71bfc48', 'docs/CONTROL.md': None, 'docs/HUMAN-REVIEW.md': '6a84633c1b77c95975b73acc8bb364ae48a463540e7041c84f107e0158f9f3ae', 'docs/OPERACION.md': 'fc5d178dd9bd3d89333a82393a2058d637c8991e90fdf2596e96b6d10f9fd61e', 'prompts/ORCHESTRATOR.md': 'a0749ee706353f30761046cf314a8e2becc180a1fdf8aece9e0fce9f2d70f1e2', 'prompts/HUMAN-APPROVAL.md': 'ecd3bd5bddbdeeef6e6ca20f75ae68006af513a594764f3cae72f8b6fb0eb397', 'scripts/ops.py': None, 'scripts/harness-review.sh': '1551ae6f9b3c53bad2c79d256bf77ed95d873f347bb42c2a1f0a7e1a19c54f2b', 'scripts/human-review.py': '38318733121ae3abede5009d3a0ab896a5c0ed579bf4cfbfb70845429949413f', 'scripts/install-agent-hooks.sh': None, 'scripts/deploy.sh': None, 'scripts/session.py': 'e83cdc8cf59d648c4c24cdeab83de00c715565c67e2845ce0dc700167c338cfd', 'scripts/harness-audit.sh': None, 'scripts/harness-verify.sh': 'c405e04db432a4c823517508c5995e033705a5dfbb7bb3b0a6f6100e2ca83e5b', '.claude/agents/ui-designer.md': 'd6f21ebd662d0467475e64e325168688899f90c2c6b0bf45de77c3c8901e44d7', '.claude/agents/spec-architect.md': 'ed35b25d1ba55a7b7180d7698922c9f1d49682e8e1a41c35eec6df67ddd44b01', '.claude/agents/qa-engineer.md': '642618923bba9a4e0176e98a3f5a73f06eba4b155d3f544a2725e76ed0781f7e', '.claude/agents/delivery-specialist.md': 'bd8127330ce8888df507a505f19005b88632a67a7fa05c429d7fe668524febe9', '.claude/agents/release-engineer.md': '07cee324400be413c7b1d15bdb2d481197328b08103519d151d054e408640571', '.claude/agents/react-native-developer.md': '0e96ad5add1efb4952f8586f2ec7a05875db804973fc58f102cc123d6bafe4ce', '.claude/skills/mobile-web-challenge/SKILL.md': '99360910566f282d89f73f97dcf00cc6c0a6fa8217e675b286320fd025e3ef53'}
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
    if not exclude.exists() or '/.claude/settings.local.json' not in exclude.read_text():
        with exclude.open('a') as f: f.write('\n/.claude/settings.local.json\n')
print('Relee docs/CONTROL.md. Conserva notas anteriores y revisa los conflictos.')
