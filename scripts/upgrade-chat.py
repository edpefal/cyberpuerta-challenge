"""Execute from the extracted distribution, not the attached app."""
from pathlib import Path
import hashlib,sys
previous={'scripts/human-review.py': '8817081dc7b5f1af747aaae74636ed4b537a6a0f885348e72a856600b8e655e1', 'CLAUDE.md': '92743d332dcf03b652339d7afc4a47aec94b168fe3f7942df8736c90f60b2f42', 'AGENTS.md': '95c52e11fedb19e2049a59c2628c3f39e6ca33fd7d71a339dfe5d11c1f7ab08d', 'README.md': 'ac981da00fc96375d4dee0dff6a844b972f7ef1971048094b1b015c993dc6a42', 'docs/GIT-WORKFLOW.md': '7e659c6b33fe5354c53df2a488e3c2524f3ccf247eb70a63ebc40bddd8b1968a', 'docs/HUMAN-REVIEW.md': '7585b3bdac4aa5f3126288bee0c20bc82c4cf899beb23e7440ff7fd233b13f28', 'prompts/PARALLEL-IMPLEMENTATION.md': 'f3b6c1a970fc2a7301a4fe04442dc74203c88bc517169b7da91e9e581afc3cb3', 'prompts/ORCHESTRATOR.md': 'c82b8b262deac91b5c897239bdc45f53f460fc9ff767021cc46cefb1f9850adb', 'prompts/HUMAN-APPROVAL.md': '521c43ad8e8e557a5f1a28ecaa7be05762301fc0ed1450102432aa83e84b01ec', '.claude/agents/ui-designer.md': '4a095ed953568b7fdde744dfe79e7d4eb17f33ec6889a0a05f56459668af214a', '.claude/agents/spec-architect.md': 'd592e05c2acc8c9c9bef60a48b7ccf2d5865451f6bf8606a5f1775ad2b631bde', '.claude/agents/qa-engineer.md': '6ae40ac8b021106fa36143a96e64761237be92002f63437502a12935e653367a', '.claude/agents/release-engineer.md': '6f63d41166be25331b262b1de7f244fdfa8edab6a6655b36bf89d12e87fe6dc5', '.claude/agents/react-native-developer.md': 'ae8ba67f2a55be636f9542372af66855010abe0c1bcade8232495bc0b890ae98', '.claude/skills/mobile-web-challenge/SKILL.md': '183ef3d35aad46571e5c2d6a9589a879b07cc4aa2902a00cf6bab4f42296979c'}
src=Path(__file__).resolve().parents[1]
dst=Path(sys.argv[1]).resolve()
if dst==src or not (dst/'package.json').is_file(): sys.exit('Indica la raíz de la app Expo')
conflicts=[]
for name,digest in previous.items():
    p=dst/('README.harness.md' if name=='README.md' else name)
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
if conflicts: sys.exit('Conservados para revisión manual: '+', '.join(conflicts))
