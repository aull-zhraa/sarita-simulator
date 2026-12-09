import sys,base64,subprocess,time; sys.path.insert(0,'/home/claude/test')
from harness import start_vite, inject
from playwright.sync_api import sync_playwright
v=start_vite()
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage','--no-sandbox'])
        ctx=b.new_context(viewport={'width':800,'height':450})
        ctx.add_init_script("Element.prototype.requestPointerLock=function(){};")
        page=ctx.new_page(); page.set_default_timeout(120000)
        bad=[]
        page.on('response',lambda r: bad.append(r.url) if r.status>=400 else None)
        errs=[]; page.on('pageerror',lambda e: errs.append(str(e)))
        page.goto('http://127.0.0.1:5173/')
        page.wait_for_function("window.__SARITA__&&window.__SARITA__.productionSimulation")
        page.wait_for_timeout(1500)
        page.click('#btn-start-game'); page.wait_for_timeout(300)
        page.evaluate("__SARITA__.gameState.setPhase('Exploration')"); page.wait_for_timeout(500)
        inject(page)
        page.evaluate("__SARITA__.productionWorkflow.open(); __SARITA__.productionSimulation.enter(2)")
        page.wait_for_timeout(1500)
        def shot(name):
            d=page.evaluate("()=>{const e=__SARITA__.engine;e.renderer.render(e.scene,e.camera);return e.renderer.domElement.toDataURL('image/png')}")
            open(f'/home/claude/test/{name}.png','wb').write(base64.b64decode(d.split(',')[1])); print('shot',name)
        page.evaluate("T.aim('obj-sandalwood-bark')"); page.wait_for_timeout(600)
        print('PANEL:',page.evaluate("document.querySelector('#sarita-production-workflow').innerText.replace(/\\n+/g,' | ')"))
        print('PROMPT:',page.evaluate("(()=>{const e=document.querySelector('[class*=prompt],#interaction-prompt');return e?e.innerText.replace(/\\n+/g,' | '):'?'})()"))
        page.screenshot(path='/home/claude/test/page_aim.png')
        page.evaluate("T.act('obj-sandalwood-bark')"); page.wait_for_timeout(500)
        page.evaluate("T.aim('obj-pot')"); page.wait_for_timeout(500)
        page.screenshot(path='/home/claude/test/page_hold.png')
        print('404s',bad, 'errs',errs)
        b.close()
finally:
    v.terminate()
