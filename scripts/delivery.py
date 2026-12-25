"""Validate submission files and bind review and approval to a document snapshot."""
import sys, re, hashlib, json, subprocess as sp, datetime
from pathlib import Path

def git(*args):
    return sp.check_output(['git',*args],text=True).strip()
def require(ok,msg):
    if not ok: sys.exit(msg)
require(not git('rev-parse','--show-prefix'),'Usa la raíz Git')
root=Path(git('rev-parse','--git-common-dir'))/'.harness'
root.mkdir(exist_ok=True)
cmd,*args=sys.argv[1:] or ['verify']
require(cmd in ('verify','reviewed','approve'),'Operación desconocida')
state=root/'session.json'
s=json.loads(state.read_text()) if state.exists() else {}
issues=[]
release=(s.get('releases') or [['','','','']])[-1]
sha,tag,url,smoke=release
if not url.startswith('https://') or not smoke.strip() or not sha: issues.append('Falta release estable con smoke test')
if [sha,0] not in s.get('checks',[]): issues.append('Falta verificación de la versión publicada')
head=git('rev-parse','HEAD')
if sha:
    if not re.fullmatch('[a-f0-9]{40,64}',sha) or sp.run(['git','merge-base','--is-ancestor',sha,head]).returncode:
        issues.append('SHA publicado fuera del historial')
    else:
        for name in git('diff','--name-only',sha,head).splitlines():
            if name!='README.md' and not name.startswith(('docs/','delivery/')):
                issues.append('Diferencia con producción '+name)
notes=['objetivo|objective','estrategia|strategy','arquitectura|architecture','ia|ai','intervenciones|interventions','validación|validation','publicación|deployment','limitaciones|limitations','mejoras|improvements']
rules={'README.md':['setup|instalación',notes[2],notes[5],notes[7]],'delivery/FINAL-NOTES.md':notes,'delivery/SHORT-NOTES.md':notes,'delivery/PRODUCTION.md':[notes[6],notes[5]],'docs/DEVLOG.md':['release history|publicación','remaining limitations|limitaciones','incidents and interventions|intervenciones'],'docs/QA-REPORT.md':[notes[5]]}
snapshot=[head,release]
for name,sections in rules.items():
    p=Path(name)
    if not p.is_file():
        issues.append('Falta '+name)
        continue
    text=p.read_text()
    snapshot.append([name,text])
    if re.search(r'welcome to your expo app|this is an [?expo]?.{0,100}created with|reset-project.*fresh',text,re.I): issues.append('README inicial de Expo en '+name)
    if re.search(r'^\[[^]]+\]$|\bTODO\b|\bTBD\b|\[\s*(pending|fill in|pendiente|\.\.\.)?\s*\]|\{\{.+?\}\}',text,re.I|re.M): issues.append('Marcadores en '+name)
    if re.findall(r'^Production URL:\s*(\S+)',text,re.M)!=[url]: issues.append('URL ausente o distinta en '+name)
    if name.endswith('PRODUCTION.md') and sha not in text: issues.append('SHA incorrecto en '+name)
    for section in sections:
        m=re.search(r'^## +(?:'+section+r')[ \t]*\n(.*?)(?=^## |\Z)',text,re.I|re.M|re.S)
        if not m or len(m[1].strip())<8: issues.append(name+' sección vacía o ausente '+section)
digest=hashlib.sha256(json.dumps(snapshot).encode()).hexdigest()
record=root/'delivery-review.json'
r=json.loads(record.read_text()) if record.exists() else {}
if r.get('digest')!=digest:r={'digest':digest}
if cmd!='verify':
    require(not issues,'Corrige la validación antes de G6')
    require(not git('status','--porcelain'),'Revisa cambios pendientes')
    sp.run([sys.executable,'scripts/session.py','audit'],check=True)
    require(len(args)==1 and args[0].strip(),'Indica dictamen o respuesta')
    if cmd=='reviewed':r={'digest':digest,'review':args[0]}
    else:
        require(r.get('review') and not r.get('approved') and args[0].strip().casefold() in ('aprobado','approved'),'Falta revisión vigente o aprobación explícita')
        r['approved']=datetime.datetime.now(datetime.timezone.utc).isoformat()
    record.write_text(json.dumps(r,ensure_ascii=False))
if cmd=="verify" and r.get("approved") and sp.run([sys.executable,"scripts/session.py","audit"],stdout=sp.DEVNULL).returncode: issues.append("Auditoría pendiente")
ready=r.get('approved') and not issues and not git('status','--porcelain')
status='G6 APROBADO' if ready else ('CORREGIR' if issues else 'PENDIENTE G6')
report='\n'.join(['# '+status,'SHA '+head,'Revisión '+r.get('review','pendiente'),*['- '+i for i in issues]])
Path('delivery').mkdir(exist_ok=True)
Path('delivery/DELIVERY-CHECKLIST.md').write_text(report+'\n')
print(report)
sys.exit(1 if issues else 0)
