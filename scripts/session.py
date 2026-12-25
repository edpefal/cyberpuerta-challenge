#!/usr/bin/env python3
"""Local, shared challenge state for macOS/Linux."""
import sys, json, subprocess as sp, time, math, fcntl, re
from pathlib import Path
from urllib.parse import urlsplit

def git(*args):
    return sp.check_output(['git',*args],text=True).strip()
def check(ok,msg):
    if not ok: sys.exit(msg)
def save(file,data):
    tmp=file.with_suffix('.tmp')
    tmp.write_text(data)
    tmp.replace(file)

check(not git('rev-parse','--show-prefix'),'Usa la raíz Git')
root=Path(git('rev-parse','--git-common-dir')).resolve()/'.harness'
root.mkdir(exist_ok=True,mode=0o700)
lock=(root/'lock').open('a')
fcntl.flock(lock,fcntl.LOCK_EX)
file=root/'session.json'
cmd,*a=sys.argv[1:] or ['status']
if not file.exists() and cmd in ['sync','verification']: sys.exit(0)
now=time.time()
head=git('rev-parse','HEAD')
if cmd=='start':
    check(not file.exists(),'Sesión activa. Usa status. Para otro simulacro usa un repo nuevo.')
    mode='simulation'
    if '--mode' in a:
        i=a.index('--mode')
        check(i+1<len(a) and a[i+1] in ('simulation','assessment'),'Modo inválido')
        mode=a[i+1];del a[i:i+2]
    if a[:1]==['--minutes']: a=a[1:]
    check(not a or len(a)==1 and a[0].isdigit() and 0<int(a[0])<=120,'Indica 1 a 120 minutos')
    s=dict(mode=mode,start=now,deadline=now+60*int(a[0] if a else 120),tasks={},decisions=[],releases=[],next='G1 SPEC',checks=[])
else:
    check(file.exists(),'Inicia con challenge-start.sh')
    s=json.loads(file.read_text())
left=max(0,math.ceil((s['deadline']-now)/60))
phase=next(name for limit,name in [(0,'FIN'),(10,'Entrega'),(20,'Publicación'),(35,'Estabilización'),(60,'Solo P0'),(120,'Normal')] if left<=limit)
tasks=s['tasks']
if 'schema' not in s and file.exists() and not (root/'before-sync.json').exists():
    save(root/'before-sync.json',file.read_text())
s['schema']=2
if not left:
    phase='POST_DEADLINE' if s.get('mode','simulation')=='simulation' else 'EXPIRED'
    s.setdefault('first_observed_after_deadline',head)
    if phase=='EXPIRED' and cmd in ('begin','implemented','stable'):sys.exit('EXPIRED')
s['phase']=phase
links=s.setdefault('links',{})
def readlog(path):
    if not path.exists(): return []
    return [json.loads(line) for line in path.read_text().splitlines() if line.strip()]
def reqs(text): return sorted(set(re.findall(r'\bN?FR-\d+\b',text)))
spec=Path('docs/SPEC.md')
plan=Path('docs/PLAN.md')
if spec.exists() and cmd in ['start','reconcile','spec','plan','audit','report','sync']:
    s['requirements']=reqs(spec.read_text())
for t in tasks.values():
    t.setdefault('requirements',reqs(t['requirement']))
if cmd in ['plan','reconcile','sync'] and plan.exists():
    for row in plan.read_text().splitlines():
        cols=[x.strip() for x in row.strip('| ').split('|')]
        if len(cols)<2 or not re.fullmatch(r'S\d+|T-\d+',cols[0]): continue
        rr=reqs(cols[1])
        if rr and cols[0] not in tasks:
            tasks[cols[0]]=dict(priority=next((v for v in cols if v in ('P0','P1','P2')),'P0'),requirements=rr,requirement=', '.join(rr),status='TODO')
if cmd in ('plan','reconcile','sync') and plan.exists():
    for row in plan.read_text().splitlines():
        m=re.fullmatch(r'CHECKPOINT (\S+) = (.+)',row.strip())
        if m and all(k in tasks for k in m[2].split()):
            links.setdefault(m[1],m[2].split())
if cmd=='link':
    check(len(a)>1 and all(k in tasks for k in a[1:]),'link CHECKPOINT TAREA ...')
    links[a[0]]=list(dict.fromkeys(a[1:]))
if cmd=='map':
    check(len(a)>1 and a[0] in tasks and all(re.fullmatch('N?FR-[0-9]+',v) for v in a[1:]),'map TAREA FR-001 ...')
    tasks[a[0]].update(completed=False,requirements=a[1:],requirement=', '.join(a[1:]),status='TODO')
def related(k): return links.get(k,[k] if k in tasks else [])
records=readlog(root/'commits.jsonl')
common=root.parent
logs=[common/'human-review/events.jsonl',*common.glob('worktrees/*/human-review/events.jsonl')]
events=sorted([e for path in logs for e in readlog(path)],key=lambda e:e['time'])
for e in events:
    if e['event']=='commit' and not any(r['id']==e['id'] for r in records):
        records.append({k:e[k] for k in ['task','id','note']})
s['reviews']={**s.get('reviews',{}),**{e['id']:{k:e.get(k) for k in ['task','event','source','time','checks']} for e in events}}
s['checkpoints']=records
latest={}
for r in records:
    r['tasks']=related(r['task'])
    if not re.fullmatch('[a-f0-9]{40,64}',r['note']): continue
    for k in r['tasks']:
        latest[k]=r
for k,r in latest.items():
        t=tasks[k]
        if t.get('commit')!=r['note']:
            t.update(status='COMMITTED',completed=False,commit=r['note'],review=r['id'],checkpoint=r['task'])
pending=[]
for e in {v['task']:v for v in s['reviews'].values()}.values():
    if e['event'] in ('review','approved','request-changes','reject','invalid','commit-attempt'):
        pending.append(e['task'])
        for k in related(e['task']):
            tasks[k]['status']={'review':'IMPLEMENTED','approved':'HUMAN_APPROVED'}.get(e['event'],'IN_PROGRESS')
if cmd in ('begin','implemented','verified','deployed','production'):
    check(a and a[0] in tasks,'Indica tarea registrada')
    t=tasks[a[0]]
    if cmd in ('verified','deployed','production'):
        check(len(a)==2 and a[1].strip(),'Falta evidencia por tarea')
        if cmd in ('deployed','production'):
            check(t.get('commit') and any(r[0]==head for r in s['releases']) and sp.run(['git','merge-base','--is-ancestor',t['commit'],head]).returncode==0,'Falta release estable con la tarea')
        t.setdefault('observations',[]).append([cmd,head,a[1]])
    t['status']=dict(begin='IN_PROGRESS',implemented='IMPLEMENTED',verified='VERIFIED',deployed='DEPLOYED',production='PRODUCTION_VERIFIED')[cmd]
    s['next']=cmd+' '+a[0]
if cmd=='verification':
    s.setdefault('runs',[]).append([now,head,*a])
if cmd=='sync' and a and a[0]=='commit':
    print('Checkpoint registrado. Revisa la cobertura antes de continuar.')
if cmd=='spec': s['next']='G2 PLAN'
if cmd=='plan': s['next']='Implementación'
if cmd in ('sync','reconcile','link','done','stable'):
    todo=[k for k,t in tasks.items() if t['status']=='TODO']
    s['next']='G3 '+pending[-1] if pending else ('Iniciar '+todo[0] if todo else 'QA y revisión de cobertura')
if cmd not in ('status','audit','report'):
    s.setdefault('events',[]).append([now,cmd,a,head])
if cmd=='task':
    check(len(a)>=3 and reqs(' '.join(a[2:])) and a[1] in ['P0','P1','P2'] and a[0] not in tasks,'task ID PRIORIDAD REQUISITO')
    tasks[a[0]]=dict(priority=a[1],requirement=', '.join(a[2:]),requirements=reqs(' '.join(a[2:])),status='TODO')
elif cmd=='next':
    check(len(a)==1,'next "acción"')
    s['next']=a[0]
elif cmd=='decision':
    check(len(a)==4 and a[1] in 'accepted modified rejected challenged corrected'.split(),'decision ID categoría propuesta motivo')
    s['decisions'].append([int((now-s['start'])/60),*a])
elif cmd=='done':
    check(len(a)==3 and a[0] in tasks and all(x.strip() for x in a),'done ID "prueba y resultado" "aceptación y revisión visual"')
    match=[r for r in records if a[0] in related(r['task']) and sp.run(['git','merge-base','--is-ancestor',r['note'],head]).returncode==0]
    check(match,'Falta commit G3 integrado para esa tarea')
    r=match[-1]
    check(s['checks'] and s['checks'][-1]==[head,0],'Ejecuta harness-verify.sh con éxito sobre HEAD limpio')
    check(not git('status','--porcelain'),'Revisa HEAD limpio')
    tasks[a[0]].update(status='COMMITTED',completed=True,closed_commit=r['note'],commit=r['note'],review=r['id'],verified=head,evidence=a[1:])
elif cmd=='check':
    check(len(a)==2 and a[0]==head and not git('status','--porcelain'),'Estado modificado durante la verificación')
    s['checks'].append([head,int(a[1])])
elif cmd=='stable':
    check(len(a)==3 and re.fullmatch('stable-[a-zA-Z0-9-]+',a[0]) and urlsplit(a[1]).scheme=='https' and urlsplit(a[1]).hostname and a[2].strip(),'stable stable-v1 URL_HTTPS "evidencia de smoke test"')
    check(not git('status','--porcelain') and s['checks'] and s['checks'][-1]==[head,0],'Se necesita HEAD limpio y verificado')
    git('tag',a[0],head)
    s['releases'].append([head,*a])
elif cmd=='recover':
    check(len(a)==2 and any(r[1]==a[0] and git('rev-parse',a[0])==r[0] for r in s['releases']),'recover TAG RUTA_NUEVA')
    git('worktree','add','--detach','--',a[1],a[0])
elif cmd not in 'start status report audit sync spec plan reconcile map link begin implemented verified deployed production verification finish accept'.split(): sys.exit('Consulta docs/OPERACION.md')
if cmd=='reconcile':
    s['history']=git('log','-30','--format=%H %s').splitlines()
    print('Historial para confirmar asociaciones:',*s['history'][:5],sep='\n')
if cmd=='accept':
    check(len(a)==3 and a[0] in tasks and all(x.strip() for x in a),'accept ID prueba criterio')
    tasks[a[0]]['acceptance']=[git('write-tree'),*a[1:]]
if cmd in ('check','accept','sync') and s['checks'] and s['checks'][-1]==[head,0] and not git('status','--porcelain'):
    for t in tasks.values():
        proof=t.get('acceptance',[])
        if t.get('commit')==head and t['status']=='COMMITTED' and proof and proof[0]==git('rev-parse','HEAD^{tree}'):
            t.update(status='DONE',completed=True,closed_commit=head,verified=head,evidence=proof[1:])
if cmd=='finish': s['next']='Preparar G6'
save(file,json.dumps(s,ensure_ascii=False,indent=2))
missing=[k for k,t in tasks.items() if t['priority']=='P0' and (not (t.get('completed') or t['status']=='DONE') or t.get('closed_commit',t.get('commit'))!=t.get('commit') or t['status'] not in ['COMMITTED','DONE','DEPLOYED','PRODUCTION_VERIFIED'])]
ids=set(s.get('requirements',[]))
mapped={v for t in tasks.values() for v in t['requirements']}
orphans=[r['task'] for r in records if not r['tasks']]
summary=f"{left} min | {phase} | {git('branch','--show-current')} {head[:8]} | siguiente: {s['next']}\nP0 pendientes: {missing} | sin tarea: {sorted(ids-mapped)} | fuera de SPEC: {sorted(mapped-ids)}"
summary+=f"\nRequisitos {len(ids)} | vinculados {len(ids & mapped)} | checkpoints {len(records)} | sin vínculo {orphans} | revisiones pendientes {pending} | verificaciones limpias {len(s['checks'])} | releases {len(s['releases'])}"
print(summary,root,sep='\n')
lines=[f"- {k} · {t['requirement']} · {t['priority']} · {t['status']} · {t.get('commit','—')} · {t.get('review','—')} · {t.get('evidence',[])}" for k,t in tasks.items()]
save(root/'TRACEABILITY.md','# Tareas, commits, revisión y evidencia\n'+'\n'.join(lines))
save(root/'SESSION-STATE.md',summary+'\n'+json.dumps(s,ensure_ascii=False,indent=2))
if cmd=='audit':
    check(not orphans and not pending and tasks and ids and not missing and ids==mapped and s['checks'] and s['checks'][-1]==[head,0] and not git('status','--porcelain'),'Revisa cobertura, estado Git o verificación')
if cmd in ('report','finish'):
    sections=['# Borrador privado para revisión humana',summary,'## Cobertura',*lines,'## Decisiones de IA y criterio humano',*[' · '.join(map(str,d)) for d in s['decisions']],'## Verificaciones (SHA, código de salida)',str(s['checks']),'## Publicaciones registradas',str(s['releases']),'## Historial reciente',git('log','-10','--oneline')]
    for n in ['SPEC','PLAN','DEVLOG','REVIEW-LOG','QA-REPORT','FINAL-NOTES']:
        p=Path('docs',n+'.md')
        if p.is_file(): sections.extend(['## Fuente pendiente de depurar · '+n,p.read_text()])
    save(root/'EVIDENCE-DRAFT.md','\n\n'.join(sections))

if cmd in ('sync','finish','status') and Path('scripts/ops.py').exists():
    sp.run([sys.executable,'scripts/ops.py','audit'])
