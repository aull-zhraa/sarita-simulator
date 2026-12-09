import subprocess, time, json, sys, os, signal
from playwright.sync_api import sync_playwright
PROJ='/home/claude/work/SaritaV.1.11'
def start_vite():
    subprocess.run(['/home/claude/test/build.sh'],check=True,capture_output=True)
    p=subprocess.Popen(['python3','-m','http.server','5173','--bind','127.0.0.1'],cwd='/home/claude/test/www',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    time.sleep(1.5)
    return p
def launch(pw):
    b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl','--disable-dev-shm-usage','--no-sandbox'])
    ctx=b.new_context(viewport={'width':960,'height':540})
    ctx.add_init_script("""for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if(!C) continue; for (const f of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements','clear','blitFramebuffer','readPixels']) { if (C.prototype[f]) C.prototype[f]=function(){}; } }""")
    ctx.add_init_script("""Element.prototype.requestPointerLock=function(){};""")
    ctx.add_init_script("""localStorage.setItem('sarita_simulator_save_v1', JSON.stringify({learningCheckpoint:true,quizCompleted:true}));""")
    ctx.add_init_script("""document.addEventListener('DOMContentLoaded',()=>{const st=document.createElement('style');st.textContent='*{backdrop-filter:none !important;box-shadow:none !important;text-shadow:none !important;transition:none !important;animation:none !important}';document.head.appendChild(st)})""")
    page=ctx.new_page()
    logs=[]
    page.on('console',lambda m: logs.append((m.type,m.text)))
    page.on('pageerror',lambda e: logs.append(('pageerror',str(e))))
    return b,page,logs
def boot(page):
    page.goto('http://127.0.0.1:5173/')
    page.wait_for_function("window.__SARITA__ && window.__SARITA__.productionSimulation",timeout=120000)
    page.evaluate("window.__SARITA__.engine.renderer.render=()=>{};window.__SARITA__.engine.renderer.domElement.style.display='none'")
    page.wait_for_timeout(1500)
    page.evaluate("""()=>{const S=window.__SARITA__;window.__hud={prompt:null,notices:[]};
      S.uiManager.interactionPrompt.setPrompt=(t,a)=>{window.__hud.prompt=[t,a]};
      S.uiManager.showEnvironmentNotice=(m)=>{window.__hud.notices.push(m)};
      S.productionWorkflow._realRender=S.productionWorkflow.render.bind(S.productionWorkflow);S.productionWorkflow.render=()=>{};
      S.uiManager.interactionPrompt.setHeldObject=(h,hint)=>{window.__hud.held=h&&h.name}; }""")
    page.click('#btn-start-game')
    page.wait_for_timeout(500)
    page.evaluate("window.__SARITA__.gameState.setPhase('Exploration')")
    page.wait_for_timeout(800)

def shot(page,path):
    import base64
    d=page.evaluate("""()=>{const S=window.__SARITA__;const e=S.engine;e.renderer.render(e.scene,e.camera);return e.renderer.domElement.toDataURL('image/png')}""")
    open(path,'wb').write(base64.b64decode(d.split(',')[1]))

def inject(page):
    page.add_script_tag(path='/home/claude/test/lib.js')
def wait_step(page, cond_js, timeout=40000):
    page.wait_for_function(cond_js, timeout=timeout)
