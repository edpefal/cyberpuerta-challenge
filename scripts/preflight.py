"""Read-only local readiness checks for the attached harness."""
import sys,os,ast,json,re,subprocess as sp,shutil,hashlib,time,argparse
from pathlib import Path as P
from concurrent.futures import ThreadPoolExecutor
parser=argparse.ArgumentParser()
parser.add_argument('--offline',action='store_true',help='Omitir consultas de cuenta y catálogos CLI')
args=parser.parse_args()
errors=[];warnings=[]
def report(test,name,hint='',critical=False):
    flag='OK' if test else 'FALTA' if critical else 'REVISAR'
    if not test:(errors if critical else warnings).append(name)
    print(f'[{flag}] {name}'+(' — '+hint if hint and not test else ''))
def run(*cmd):
    try:
        p=sp.run(cmd,capture_output=True,text=True,timeout=9,stdin=sp.DEVNULL,env=dict(os.environ,GIT_OPTIONAL_LOCKS='0',NO_COLOR='1',VERCEL_TELEMETRY_DISABLED='1'))
        return p.returncode==0,p.stdout
    except (OSError,sp.TimeoutExpired,UnicodeError):return False,''
def read(path):
    try:return P(path).read_text()
    except (OSError,UnicodeError):return ''
def obj(path):
    try:
        data=json.loads(read(path))
        return data if isinstance(data,dict) else {}
    except ValueError:return {}
def git(*cmd):return run('git',*cmd)[1].strip()
print('PREFLIGHT · solo diagnóstico')
report(sys.version_info>=(3,9),'Python 3.9+','Actualiza Python',True)
for c in ['git','node','npm','claude','codex','vercel']:
    report(bool(shutil.which(c)),c,'Comprueba instalación y PATH',True)
base=P(__file__).resolve().parent.parent
manifest=obj(base/'scripts/preflight-manifest.json')
report(bool(manifest),'Manifiesto del harness','Copia los tres archivos de preflight',True)
for name,digest in manifest.items():
    data=read(name)
    if not data:report(False,name,'Falta o está vacío. Revisa el attach',True);continue
    if name.endswith('.py'):
        try:ast.parse(data)
        except SyntaxError:report(False,name,'Error de sintaxis Python',True)
    if name.endswith('.sh'):report(run('bash','-n',name)[0],name,'Error de sintaxis Bash',True)
    if name.startswith('.claude/agents/'):
        report(data.startswith('---\n') and bool(re.search('^name: '+re.escape(P(name).stem)+'$',data,re.M)) and '\ndescription:' in data,name,'Revisa el frontmatter',True)
    if digest and hashlib.sha256(data.encode()).hexdigest()!=digest:report(False,name,'Difiere de la versión distribuida. Confirma personalización')
for n,marker in [('CLAUDE.md','@AGENTS.md'),('AGENTS.md','docs/CONTROL.md')]:
    report(marker in read(n),n+' integrado con Expo','Fusiona las instrucciones existentes y las del harness',True)
for n in ['AGENTS.md','CLAUDE.md','.gitignore','package.json','app.json']:
    report(not re.search(r'^(<<<<<<< |>>>>>>> )',read(n),re.M),n+' sin marcadores de conflicto','Resuelve el conflicto',True)
repo=git('rev-parse','--show-toplevel')
report(repo and P(repo).resolve()==P.cwd().resolve(),'Raíz Git de la app','Ejecuta desde la raíz tras git-init.sh',True)
if repo:
    report(git('branch','--show-current')=='challenge/implementation','Rama de integración','Revisa git branch --show-current')
    report(bool(git('rev-parse','--verify','HEAD')),'HEAD inicial','Revisa git-init.sh',True)
    report(all(git('config',k) for k in ['user.name','user.email']),'Identidad Git','Configura nombre y correo')
    hook=P(git('rev-parse','--git-path','hooks/pre-commit'))
    report(os.access(hook,os.X_OK) and 'human-review.py guard' in read(hook),'Hook Git ejecutable','Revisa tu gestor o install-review-hook.sh')
    for n in ['docs/BRIEF.md','docs/DEVLOG.md','docs/QA-REPORT.md','docs/REVIEW-LOG.md','.env','.harness/evidence/test.png','.claude/settings.local.json','delivery/DELIVERY-CHECKLIST.md']:
        report(not git('ls-files','--',n) and run('git','check-ignore','-q','--',n)[0],'Exclusión '+n,'Revisa git ls-files y fusiona .gitignore',True)
    state=obj(P(git('rev-parse','--git-common-dir'))/'.harness/session.json')
    if state:
        print('Sesión existente. No reiniciar.')
        if isinstance(state.get('deadline'),(int,float)):print('Segundos restantes',max(0,int(state['deadline']-time.time())))
    else:print('Sin sesión detectada. El reloj sigue sin iniciar.')
config=obj('.claude/settings.local.json')
hooks=config.get('hooks',{})
for event in ['SubagentStart','SubagentStop','PreToolUse','PostToolUse']:
    rows=hooks.get(event,[]) if isinstance(hooks,dict) else []
    report(isinstance(rows,list) and any(isinstance(r,dict) and isinstance(r.get('hooks'),list) and any(isinstance(h,dict) and h.get('type')=='command' and 'scripts/ops.py' in str(h.get('command')) for h in r['hooks']) for r in rows),event+' configurado','Revisa install-agent-hooks.sh y /hooks')
report(not any(obj(f).get('disableAllHooks') for f in ['.claude/settings.json','.claude/settings.local.json',P.home()/'.claude/settings.json']),'Sin desactivación explícita de hooks','Revisa disableAllHooks')
pkg=obj('package.json')
report(bool(pkg),'package.json de la app','Usa la raíz Expo',True)
for n in ['expo','react','react-native','react-dom','react-native-web','typescript','playwright','@playwright/test']:
    v=obj('node_modules/'+n+'/package.json').get('version')
    report(v,n+(' '+str(v) if v else ''),'Comprueba dependencias instaladas',n not in ['playwright','@playwright/test'])
ok,_=run('node','-e',"""const fs=require('fs');const p=process.env.CHROMIUM_PATH||require('playwright').chromium.executablePath();fs.accessSync(p,fs.constants.X_OK)""")
report(ok,'Binario Chromium accesible','Revisa npx playwright install chromium o CHROMIUM_PATH')
report(bool(obj('.vercel/project.json').get('projectId')),'Proyecto Vercel vinculado','Requerido antes de G5')
report('docs/' in read('.vercelignore'),'Exclusiones de despliegue','Revisa config/vercelignore.example antes de publicar')
catalog=''
if not args.offline:
    queries=['claude auth status','codex login status','vercel whoami','claude agents','claude plugin list --json','codex mcp list --json']
    with ThreadPoolExecutor(6) as pool:
        for q,(ok,out) in zip(queries,pool.map(lambda x:run(*x.split()),queries)):
            if q=='claude auth status' and re.search(r'"loggedIn"\s*:\s*false',out):ok=False
            report(ok,q,'No confirmado. Revisa sesión, red o versión CLI',q in queries[:3])
            if ok and q in queries[3:]:catalog+=out.lower()
            if ok and q=='claude agents':
                for f in P('.claude/agents').glob('*.md'):report(f.stem in out,f.stem+' visible en CLI','Comprueba /agents')
else:report(False,'Modo offline','Cuentas y catálogos CLI omitidos')
sources=[P('.claude'),P('.agents'),P.home()/'.claude',P.home()/'.agents']
skills=[str(f.parent).lower() for d in sources for f in (d/'skills').glob('*/SKILL.md')]
for key in ['mobile-web-challenge','expo','react-native-best-practices','react-native-testing','impeccable']:
    report(any(key in x for x in skills) or key in catalog,'Indicios de skill/plugin '+key,'Confirma en el agente')
for n in ['expo','context7','playwright']:
    report(n in catalog or n in obj('.mcp.json').get('mcpServers',{}),'Indicios de integración '+n,'Confirma conexión con /mcp')
print('Bloqueos:',len(errors),'| Avisos:',len(warnings))
print('Comprueba en Claude /hooks, /agents y /mcp. Quedan fuera cuotas, invocaciones reales, arranque web y publicación.')
print('BLOQUEOS' if errors else 'REVISAR AVISOS' if warnings else 'CONTROLES LOCALES CORRECTOS')
sys.exit(1 if errors else 0)
