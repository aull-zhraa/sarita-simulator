import subprocess, time, base64, json, sys, os
HERE=os.path.dirname(os.path.abspath(__file__))
from playwright.sync_api import sync_playwright
PROJ=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
def start():
    p=subprocess.Popen(['npx','vite','--port','5173','--strictPort','--host','127.0.0.1'],cwd=PROJ,stdout=open(os.path.join(HERE,'vite.log'),'w'),stderr=subprocess.STDOUT)
    for _ in range(60):
        try:
            import urllib.request; urllib.request.urlopen('http://127.0.0.1:5173/',timeout=1); return p
        except Exception: time.sleep(0.5)
    return p
def launch(pw, render=True, save=None, w=960,h=540):
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--disable-dev-shm-usage'])
    ctx=b.new_context(viewport={'width':w,'height':h})
    if not render:
        ctx.add_init_script("""for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if(!C) continue; for (const f of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']) { if (C.prototype[f]) C.prototype[f]=function(){}; } }""")
    ctx.add_init_script("Element.prototype.requestPointerLock=function(){};")
    s=save or {'learningCheckpoint':True,'quizCompleted':True}
    ctx.add_init_script("if(!sessionStorage.getItem('__init')){localStorage.setItem('sarita_simulator_save_v1', %s);sessionStorage.setItem('__init','1');}"%json.dumps(json.dumps(s)))
    page=ctx.new_page(); logs=[]
    page.on('console',lambda m: logs.append((m.type,m.text)))
    page.on('pageerror',lambda e: logs.append(('pageerror',str(e))))
    return b,page,logs
def boot(page):
    page.goto('http://127.0.0.1:5173/')
    page.wait_for_function("window.__SARITA__ && window.__SARITA__.productionSimulation",timeout=240000)
    page.wait_for_timeout(1000)
    page.click('#btn-start-game')
    page.wait_for_timeout(500)
    page.evaluate("window.__SARITA__.gameState.setPhase('Exploration')")
    page.wait_for_timeout(800)
    page.add_script_tag(path=os.path.join(HERE,'lib.js'))
def shot(page,path):
    page.screenshot(path=path)
