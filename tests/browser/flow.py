import sys,json; sys.path.insert(0,'/home/claude/test')
from harness import *
RESULTS=[]
def check(name,cond,detail=''):
    RESULTS.append((name,bool(cond),detail)); print(('PASS ' if cond else 'FAIL ')+name+(' | '+str(detail) if (detail and not cond) else ''))
def act(page,id):
    r=page.evaluate(f"T.act('{id}')")
    page.wait_for_function("!__SARITA__.productionSimulation.busy",timeout=20000)
    page.wait_for_timeout(260)  # cooldown
    return r
def st(page): return page.evaluate("T.st()")
def enter(page,n):
    page.evaluate(f"__SARITA__.productionWorkflow.isOpen||__SARITA__.productionWorkflow.open(); __SARITA__.productionSimulation.enter({n})")
    page.wait_for_timeout(300)
def wait_step(page,step,timeout=60000):
    page.wait_for_function(f"__SARITA__.productionSimulation.step==='{step}'",timeout=timeout)

def station2(page):
    enter(page,2)
    s=st(page); check('S2 aktif',s['active'] and s['station']==2 and s['step']=='ingredients',s)
    # tolak aksi salah: pot sebelum memegang bahan
    r=act(page,'obj-pot'); check('S2 pot ditolak saat tangan kosong',not r['allowed'] and st(page)['added']==0,r)
    for i,ing in enumerate(['obj-sandalwood-bark','obj-gambir','obj-slaked-lime','obj-bangle','obj-betel-leaf','obj-bilante-leaf']):
        r=act(page,ing); s=st(page)
        check(f'S2 ambil {ing}',r['allowed'] and s['held']==ing,(r,s))
        # inventory: tidak bisa mengambil bahan lain saat memegang
        if i==0:
            r2=act(page,'obj-gambir'); check('S2 tidak bisa ambil ganda',not r2['allowed'] and st(page)['held']==ing,r2)
        r=act(page,'obj-pot'); s=st(page)
        check(f'S2 masuk panci {ing}',s['held'] is None and s['added']==i+1,(r,s))
    s=st(page); check('S2 -> stir',s['step']=='stir',s)
    r=act(page,'obj-pot'); check('S2 pot salah saat stir ditolak',not r['allowed'] and st(page)['step']=='stir',r)
    for k in range(3): act(page,'obj-wooden-spoon')
    check('S2 aduk 3x -> cook',st(page)['step']=='cook',st(page))
    act(page,'obj-pot'); check('S2 cooking',st(page)['step']=='cooking',st(page))
    wait_step(page,'strain')
    check('S2 strain',True)
    act(page,'obj-strainer'); act(page,'obj-pot'); act(page,'obj-bucket')
    check('S2 pouring',st(page)['step']=='pouring',st(page))
    wait_step(page,'pound')
    r=act(page,'obj-pestle'); check('S2 pestle sebelum temulawak ditolak',not r['allowed'] and st(page)['pound']==0,r)
    r=act(page,'obj-turmeric'); check('S2 temulawak diletakkan',r['allowed'] and st(page)['step']=='pound',r)
    for k in range(5): act(page,'obj-pestle')
    check('S2 tumbuk 5x -> plate',st(page)['step']=='plate-mixture',st(page))
    act(page,'obj-plate'); check('S2 combine',st(page)['step']=='combine',st(page))
    act(page,'obj-bucket'); check('S2 done',st(page)['step']=='done',st(page))
    page.wait_for_function("!__SARITA__.productionSimulation.active",timeout=15000)
    check('S2 auto keluar -> panel modal',page.evaluate("__SARITA__.uiManager.isModalActivityOpen")==True)

def station4(page):
    enter(page,4)
    s=st(page); check('S4 aktif',s['station']==4 and s['step']=='dye-ingredients',s)
    r=act(page,'obj-sandalwood-dye'); check('S4 ambil kulit kayu',st(page)['held']=='obj-sandalwood-dye',(r,st(page)))
    r=act(page,'obj-pot'); check('S4 masuk panci',st(page)['step']=='dye-stir' and st(page)['held'] is None,(r,st(page)))
    for k in range(3): act(page,'obj-metal-spoon')
    check('S4 aduk -> cook',st(page)['step']=='dye-cook',st(page))
    act(page,'obj-pot'); wait_step(page,'dye-ready')
    act(page,'obj-bamboo'); check('S4 bambu',st(page)['step']=='dye-tool-ready',st(page))
    act(page,'obj-plate'); check('S4 done',st(page)['step']=='done',st(page))
    page.wait_for_function("!__SARITA__.productionSimulation.active",timeout=15000)

def station3(page):
    enter(page,3)
    s=st(page); check('S3 aktif',s['station']==3,s)
    act(page,'obj-blacu'); check('S3 kain diambil',st(page)['step']=='dip',st(page))
    for n in range(3):
        r=act(page,'obj-bucket'); check(f'S3 celup {n+1}',st(page)['dips']==n+1 and st(page)['step']=='dry',(r,st(page)))
        act(page,'obj-rack' if False else 'Rak penjemuran')
        check(f'S3 jemur {n+1}',st(page)['step']=='drying',st(page))
        page.wait_for_function("__SARITA__.productionSimulation.step!=='drying'",timeout=30000)
    check('S3 complete',st(page)['step']=='complete',st(page))
    page.wait_for_function("!__SARITA__.productionSimulation.active",timeout=15000)

def station5(page):
    enter(page,5)
    act(page,'obj-pencil'); check('S5 pensil sebelum gunting ditolak',st(page)['step']=='cut-cloth',st(page))
    act(page,'obj-scissors'); check('S5 potong',st(page)['step']=='draw-pattern',st(page))
    act(page,'obj-pencil'); check('S5 ready',st(page)['step']=='ready',st(page))
    page.wait_for_function("!__SARITA__.productionSimulation.active",timeout=15000)

def station6(page):
    enter(page,6)
    act(page,'obj-bamboo'); check('S6 bambu mulai',st(page)['step']=='color-motif',st(page))
    for k in range(8): act(page,'obj-bamboo')
    check('S6 hang',st(page)['step']=='hang-cloth',st(page))
    act(page,'Rak penjemuran'); check('S6 drying',st(page)['step']=='finishing-drying',st(page))
    wait_step(page,'complete',30000)
    page.wait_for_function("!__SARITA__.productionSimulation.active",timeout=15000)

if __name__=='__main__':
    v=start_vite()
    try:
        with sync_playwright() as pw:
            b,page,logs=launch(pw); page.set_default_timeout(150000)
            boot(page); inject(page)
            page.evaluate("__SARITA__.productionWorkflow.open()")
            which=sys.argv[1:] or ['2','4','3','5','6']
            for w in which:
                {'2':station2,'4':station4,'3':station3,'5':station5,'6':station6}[w](page)
            errs=[(t,m) for t,m in logs if t in('error','pageerror')]
            print('console errors:',errs)
            print('SUMMARY',sum(1 for r in RESULTS if r[1]),'/',len(RESULTS))
            b.close()
    finally:
        v.terminate()
