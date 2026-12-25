"""Execute from the extracted distribution, not the attached app."""
from pathlib import Path
import hashlib,sys
previous={'CLAUDE.md': '5741441dbcb5c3dd970cdf85db995a15d4a91a97e71e61a78e147d11621dfebb', 'AGENTS.md': '5b95bf315bb27d0d9acaa21190830da9b43a803d5b57398efc8963642235ab93', 'README.md': '37ba83f7fadb7b67262c376075332587de3e0cf05849a9a76705f932daa3a0f3', 'docs/PLAN.md': '9c15c917fdf052aa3277059f4f637e09a77c0b299c68b5f101d935e56593bbb5', 'docs/SYNC.md': None, 'docs/OPERACION.md': 'c36f28e5e6acfe9646db68d7b1a7b93ca156b5777f28a66c9c45c3a5dbd8be2e', 'prompts/ORCHESTRATOR.md': '8063d59a431f087e0a3d43ad7d62d726b0cd88bad1c13895d76967cefd5a2635', 'prompts/HUMAN-APPROVAL.md': 'ae52f50b6e428411c72e9c3a548ecdbbbc75746d8ce0fcd4156fbf8e15766e28', 'scripts/session-reconcile.sh': None, 'scripts/human-review.py': 'c339ea73926f93932a26388c5b8983444c100cc2f4adcf863add4a7182d12638', 'scripts/session.py': '513bd1bdb1b38ad515ccbda098d2f2dff592d37c1ce13d2d870c2ba7e68c3a5a', 'scripts/harness-verify.sh': 'a8ee8e2e5b9a2d6622c6f864784e324a953acb60ada2ba53ca6b989ea1589dd2', '.claude/agents/spec-architect.md': 'a560c0dc606704d93fb6922f25db3d3212a7c3d1fc5acc09a9f6018612f569c9', '.claude/skills/mobile-web-challenge/SKILL.md': '31472eea2b65c1e33fbb8caafcc57d27be5edfb9641b287a84ddb5192973a760'}
src=Path(__file__).resolve().parents[1]
dst=Path(sys.argv[1]).resolve()
if dst==src or not (dst/'package.json').is_file(): sys.exit('Indica la raíz de la app Expo')
conflicts=[]
for name,digest in previous.items():
    if name=="docs/PLAN.md": continue
    p=dst/('README.harness.md' if name=='README.md' else name)
    if digest is None and p.resolve()==p and not p.exists():
        import shutil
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
subprocess.run(["bash","scripts/session-reconcile.sh"],cwd=dst,check=True)
