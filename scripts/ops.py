import os,sys,json,time,fcntl,subprocess as sp,secrets,shutil,re
from pathlib import Path
from urllib.parse import urlsplit
def git(*a):return sp.check_output(['git',*a],text=True).strip()
def load(p):return json.loads(p.read_text()) if p.exists() else {}
def need(v,m):
    if not v:sys.exit(m)
def write(p,d):
    t=p.with_suffix('.tmp');t.write_text(json.dumps(d,indent=2));t.replace(p)
cmd,*a=sys.argv[1:]
if cmd=='hook':
    data=json.load(sys.stdin)
    os.chdir(data['cwd'])
os.chdir(git('rev-parse','--show-toplevel'))
root=Path(git('rev-parse','--git-common-dir')).resolve()/'.harness'
root.mkdir(exist_ok=True,mode=0o700)
log=root/'operations.jsonl'
review=Path(git('rev-parse','--git-path','human-review/current.json'))
s=load(root/'session.json')
def frozen():return load(review).get('status') in ('pending','approved')
def expired():return time.time()>=s.get('deadline',float('inf'))
def event(kind,**d):
    with log.open('a+') as f:
        fcntl.flock(f,fcntl.LOCK_EX)
        if 'key' in d:
            f.seek(0)
            if any(json.loads(l).get('key')==d['key'] for l in f):return
        print(json.dumps(dict(kind=kind,time=time.time(),worktree=os.getcwd(),late=expired(),**d)),file=f)
def history():return [json.loads(l) for l in log.read_text().splitlines()] if log.exists() else []
def gate():
    need(not frozen(),'G3 activo')
    if expired():
        print('POST_DEADLINE',file=sys.stderr)
        need(s.get('mode')!='assessment','Evaluación cerrada')
if cmd=='install':
    p=Path('.claude/settings.local.json')
    p.parent.mkdir(exist_ok=True)
    need(not p.is_symlink(),'Revisa enlace simbólico')
    d=load(p)
    for name in ['SubagentStart','SubagentStop','PreToolUse','PostToolUse']:
        row={'hooks':[{'type':'command','command':'python3 "$CLAUDE_PROJECT_DIR/scripts/ops.py" hook'}]}
        if name=='PreToolUse':row['matcher']='^(Write|Edit|NotebookEdit|Bash|Agent|Task)$'
        if name=='PostToolUse':row['matcher']='^(Skill|mcp__.*)$'
        rows=d.setdefault('hooks',{}).setdefault(name,[])
        if row not in rows:rows.append(row)
    write(p,d)
elif cmd=='hook':
    kind=data['hook_event_name']
    if kind=='PreToolUse':
        tool=data['tool_name']
        if frozen() or (expired() and s.get('mode')=='assessment'):
            if tool=='Bash':
                import shlex
                raw=data['tool_input']['command']
                try:args=shlex.split(raw)
                except ValueError:args=[]
                if not re.search(r'[;&|<>$\x60\n()]',raw) and (args[:2]==['bash','scripts/challenge-status.sh'] or args in [['git','status'],['git','status','--short'],['git','diff','--cached','HEAD']] or (len(args)>=2 and args[0]=='bash' and args[1] in ['scripts/git-request-changes.sh','scripts/git-reject.sh','scripts/harness-audit.sh']) or (not (expired() and s.get('mode')=='assessment') and len(args)>=2 and args[0]=='bash' and args[1] in ['scripts/git-approve.sh','scripts/git-checkpoint.sh'])):sys.exit()
            print('Bloqueado por G3 o plazo. Consulta la revisión.',file=sys.stderr);sys.exit(2)
    elif kind=='PostToolUse':
        event(kind,tool=data['tool_name'],skill=data.get('tool_input',{}).get('skill') if data['tool_name']=='Skill' else None)
    else:
        uid=data['session_id']+'/'+data['agent_id']
        event(kind,key=uid+'/'+kind,uid=uid,agent=data.get('agent_type','unknown'))
elif cmd=='codex':
    sha=git('rev-parse','HEAD')
    prompt=Path('prompts/ASSESSMENT.md' if '--assessment' in a else 'prompts/CODEX-REVIEW.md')
    event('CODEX_START',sha=sha,mode=prompt.name)
    code=130
    try:
        with prompt.open() as f:code=sp.call(['codex','exec','--sandbox','read-only','-c','approval_policy="never"','-'],stdin=f)
    finally:event('CODEX_END',sha=sha,mode=prompt.name,code=code)
    sys.exit(code)
elif cmd=='record':
    need(len(a)>=2 and a[0] in ('FALLBACK','SKIPPED','QA','G1','G2','G4','SKILLS','CANCEL_CONFIRMED','POLISH'),'Tipo y evidencia')
    event(a[0],reported=a[1:],sha=git('rev-parse','HEAD'))
elif cmd=='deploy':
    gate()
    path=Path(git('rev-parse','--git-path','deployment-request.json'))
    sha=git('rev-parse','HEAD')
    project=load(Path('.vercel/project.json'))
    if a and a[0]=='cancel':
        d=load(path)
        need(d.get('status')=='requested','Solo cancela solicitudes pendientes')
        d['status']='cancelled';write(path,d);event('G5_CANCELLED',**d);sys.exit()
    need(project.get('projectId') and project.get('orgId'),'Vincula el proyecto de Vercel')
    need(not git('status','--porcelain') and s.get('checks',[]) and s['checks'][-1]==[sha,0],'Verifica HEAD limpio')
    if len(a)==2 and a[0]=='request':
        need(re.fullmatch('[a-zA-Z0-9.-]+',a[1]),'Indica dominio sin https')
        d=dict(id=secrets.token_hex(6),sha=sha,target=project['projectId'],org=project['orgId'],alias=a[1],status='requested')
        write(path,d);event('G5_REQUESTED',**d);print(d)
    else:
        d=load(path)
        need(len(a)==3 and a[0]=='approve' and a[1]==d.get('id') and a[2].casefold() in ('aprobado','approved') and d['status']=='requested' and [sha,project['projectId'],project['orgId']]==[d['sha'],d['target'],d['org']],'Falta G5 vigente')
        d['status']='consumed';write(path,d);event('G5_APPROVED',**d)
        event('DEPLOYMENT_STARTED',**d)
        try:r=sp.run(['vercel','--prod'],stdout=sp.PIPE,text=True)
        except (KeyboardInterrupt,OSError):
            event('DEPLOYMENT_INTERRUPTED',**d);raise
        url=r.stdout.strip()
        if r.returncode or not url.startswith('https://') or len(url.split())!=1:
            event('DEPLOYMENT_FAILED_OR_UNKNOWN',**d);sys.exit(1)
        event('DEPLOYMENT_SUCCEEDED',url=url,**d);print(url)
elif cmd=='audit':
    rows=history()
    sha=git('rev-parse','HEAD')
    out=['# Auditoría '+sha, 'G3 '+('LOCKED' if frozen() else 'OPEN')]
    for p in sorted(Path('.claude/agents').glob('*.md')):
        starts={r['uid'] for r in rows if r['kind']=='SubagentStart' and r['agent']==p.stem}
        ends={r['uid'] for r in rows if r['kind']=='SubagentStop'}
        out.append(f"{p.stem} | inicio {len(starts)} | fin {len(starts&ends)}")
    reviews=[r for r in rows if r['kind']=='CODEX_END' and not r['code']]
    out.append('Codex '+('CURRENT' if reviews and reviews[-1]['sha']==sha else 'STALE' if reviews else 'SIN EVIDENCIA'))
    out.append('CLI disponibles '+str([x for x in ['vercel','codex','claude'] if shutil.which(x)]))
    out.append('Skills y MCP observados '+str(sorted({r.get('skill') or r['tool'] for r in rows if 'tool' in r})))
    out.append('Tareas cerradas '+str([k for k,t in s.get('tasks',{}).items() if t.get('completed')]))
    out.append('Releases verificadas '+str(s.get('releases',[])))
    out.append('Eventos fuera de tiempo '+str(sum(r['late'] for r in rows)))
    out.extend(json.dumps(r,ensure_ascii=False) for r in rows if 'uid' not in r and 'tool' not in r)
    report='\n'.join(out)
    (root/'RETROSPECTIVE.md').write_text(report)
    print('\n'.join(out[:13]))
