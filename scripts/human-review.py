"""Local review workflow. State and event history belong to each Git worktree."""
import os,time,math
import sys, subprocess as sp, json, datetime, secrets
from pathlib import Path

def git(*args):
    return sp.check_output(['git',*args]).decode().strip()
def require(ok,msg):
    if not ok: sys.exit(msg)
def snapshot():
    branch=git('branch','--show-current')
    require(branch=='challenge/implementation' or branch.startswith('feature/'),'Rama no autorizada')
    require(not git('ls-files','--others','--exclude-standard'),'Hay archivos nuevos. Revisa git status y selecciona o excluye cada archivo.')
    sp.run(['git','diff','--quiet','--exit-code'],check=True)
    sp.run(['git','diff','--cached','--check'],check=True)
    tree=git('write-tree')
    merge=Path(git('rev-parse','--git-path','MERGE_HEAD'))
    target=merge.read_text().strip() if merge.exists() else ''
    require(target or tree!=git('rev-parse','HEAD^{tree}'),'Sin cambios preparados')
    for name in git('diff','--cached','--name-only','-z').split('\0'):
        p=Path(name)
        require(not (p.name.startswith('.env') or p.name in ['.mcp.json','BRIEF.md'] or p.suffix in ['.key','.pem'] or set(p.parts)&{'.vercel','evidence'}),'Revisa archivo privado '+name)
    return [branch,git('rev-parse','HEAD'),tree,target]

def event(action,note=''):
    record={**state,'event':action,'time':datetime.datetime.now(datetime.timezone.utc).isoformat(),'note':note}
    with (folder/'events.jsonl').open('a') as log: print(json.dumps(record,ensure_ascii=False),file=log)
    path.write_text(json.dumps(state))
    if action!='commit':
        sync()

def sync():
    if sp.run([sys.executable,'scripts/session.py','sync']).returncode:
        print('Reconciliación pendiente. Ejecuta session-reconcile.sh',file=sys.stderr)

def run():
    global state,folder,path
    require(not git('rev-parse','--show-prefix'),'Usa la raíz del proyecto')
    folder=Path(git('rev-parse','--git-path','human-review'))
    folder.mkdir(exist_ok=True)
    path=folder/'current.json'
    cmd,*args=sys.argv[1:]
    session=Path(git('rev-parse','--git-common-dir'))/'.harness/session.json'
    data=json.loads(session.read_text()) if session.exists() else {}
    left=max(0,math.ceil((data.get('deadline',time.time()+7200)-time.time())/60))
    if not left:
        print('POST_DEADLINE',file=sys.stderr)
        if cmd in ('review','approve','checkpoint','guard'):require(data.get('mode')!='assessment','EXPIRED')
    if cmd=='review':
        if path.exists():
            old=json.loads(path.read_text())
            require(old['status'] not in ('pending','approved'),'Resuelve G3 antes de abrir otra revisión')
        require(len(args)==3 and all(a.strip() for a in args),'Uso: git-review.sh T-001 MINUTOS_RESTANTES "pruebas y riesgos"')
        require(args[1].isdigit() and 0<=int(args[1])<=120,'Indica entre 0 y 120 minutos restantes')
        if data:args[1]=str(left)
        linked=data.get('links',{}).get(args[0],[])
        require(len(linked)<=1 or os.getenv('HUMAN_BATCH_APPROVED')==args[0],'Se requiere autorización explícita del lote')
        snap=snapshot()
        state=dict(late=not left,batch=linked,task=args[0],minutes=args[1],checks=args[2],snapshot=snap,status='pending',id=secrets.token_hex(6))
        print('MERGE' if snap[3] else 'SLICE',*args,' | Rama, HEAD, árbol y merge:',snap,flush=True)
        sp.run(['git','--no-pager','diff','--cached','--stat','HEAD'],check=True)
        sp.run(['git','--no-pager','diff','--cached','--no-ext-diff','HEAD'],check=True)
        require(snapshot()==snap,'Cambios durante la revisión')
        event('review')
        print('Revisión pendiente:',state['id'])
        return
    require(path.exists(),'Falta revisión. Ejecuta git-review.sh')
    state=json.loads(path.read_text())
    if cmd in ('request-changes','reject'):
        require(len(args)==1 and args[0].strip(),'Indica el motivo')
        state['status']=cmd
        event(cmd,args[0])
        return
    try: require(snapshot()==state['snapshot'],'Cambios detectados. Repite pruebas y revisión.')
    except (SystemExit,sp.CalledProcessError):
        state['status']='invalid'
        event('invalid')
        raise
    if cmd=='guard':
        require(state['status']=='consumed' and os.getenv('HARNESS_REVIEW')==state['id'],'Usa el checkpoint aprobado')
        return
    if cmd=='approve':
        require(state['status']=='pending','Se requiere nueva revisión')
        if args:
            import argparse
            parser=argparse.ArgumentParser(allow_abbrev=False)
            parser.add_argument('--source',choices=['conversation'],required=True)
            parser.add_argument('--review-id',required=True)
            parser.add_argument('--reply',required=True)
            opts=parser.parse_args(args)
            require(opts.review_id==state['id'],'ID distinto. Presenta la revisión actual.')
            reply=opts.reply.strip().casefold()
            require(reply in ('aprobado','approved'),'Respuesta ambigua o sin aprobación')
            state.update(source='conversation',reply=reply)
        else:
            require(sys.stdin.isatty(),'Usa la conversación o una terminal interactiva')
            require(input('Escribe APPROVE seguido del ID de revisión: ').strip()=='APPROVE '+state['id'],'Sin aprobación')
            state.update(source='terminal')
        current=json.loads(path.read_text())
        require(current['id']==state['id'] and current['status']=='pending','Revisión reemplazada')
        require(snapshot()==state['snapshot'],'Cambios durante aprobación')
        state['status']='approved'
        event('approved')
    elif cmd=='checkpoint':
        require(state['status']=='approved' and len(args)==1 and args[0].strip(),'Falta aprobación o mensaje')
        state['status']='consumed'
        event('commit-attempt',args[0])
        sp.run(['git','commit','-m',args[0]],check=True,env=dict(os.environ,HARNESS_REVIEW=state['id']))
        head=git('rev-parse','HEAD')
        require(git('rev-parse','HEAD^{tree}')==state['snapshot'][2],'ALERTA: el commit difiere del árbol aprobado. Inspecciona hooks y no publiques.')
        event('commit',head)
        shared=Path(git('rev-parse','--git-common-dir'))/'.harness'
        shared.mkdir(exist_ok=True,mode=0o700)
        with (shared/'commits.jsonl').open('a') as out:
            print(json.dumps(dict(task=state['task'],note=head,id=state['id'])),file=out)
        sync()
    else: sys.exit('Acción desconocida')
try: run()
except sp.CalledProcessError: sys.exit('Git bloqueó la operación. Revisa git status, archivos sin preparar y conflictos.')
