import sys; sys.path.insert(0,'/home/claude/test')
from harness import start_vite, inject
import flow
from playwright.sync_api import sync_playwright
v=start_vite()
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage','--no-sandbox'])
        ctx=b.new_context(viewport={'width':800,'height':450})
        ctx.add_init_script("Element.prototype.requestPointerLock=function(){};")
        page=ctx.new_page(); page.set_default_timeout(120000)
        errs=[]; page.on('pageerror',lambda e: errs.append(str(e)))
        page.goto('http://127.0.0.1:5173/')
        page.wait_for_function("window.__SARITA__&&window.__SARITA__.productionSimulation"); page.wait_for_timeout(1500)
        page.click('#btn-start-game'); page.wait_for_timeout(300)
        page.evaluate("__SARITA__.gameState.setPhase('Exploration')"); page.wait_for_timeout(300)
        inject(page)
        page.evaluate("__SARITA__.productionWorkflow.open()"); page.wait_for_timeout(300)
        # lewati ke tahap produksi 1 (step 1 = Stasiun 2) bila perlu
        print('step',page.evaluate("__SARITA__.productionWorkflow.step"))
        btn=page.locator('[data-action="enter-simulation"]')
        print('tombol mulai ada:',btn.count())
        if btn.count()==0:
            page.evaluate("(()=>{const w=__SARITA__.productionWorkflow;w.step=1;w.render()})()"); page.wait_for_timeout(200)
            btn=page.locator('[data-action="enter-simulation"]'); print('setelah step=1:',btn.count())
        btn.first.click(); page.wait_for_timeout(500)
        print(page.evaluate("({sim:__SARITA__.productionSimulation.active,st:__SARITA__.productionSimulation.station,fp:__SARITA__.fpControls.enabled,mod:__SARITA__.uiManager.isModalActivityOpen})"))
        flow_station = flow.station2
        # jalankan alur stasiun 2 lewat jalur E (callback FP)
        # (flow.enter melakukan open+enter; di sini sudah aktif, jadi panggil langkah inti)
        for ing in ['obj-sandalwood-bark','obj-gambir','obj-slaked-lime','obj-bangle','obj-betel-leaf','obj-bilante-leaf']:
            flow.act(page,ing); flow.act(page,'obj-pot')
        for k in range(3): flow.act(page,'obj-wooden-spoon')
        flow.act(page,'obj-pot'); flow.wait_step(page,'strain')
        flow.act(page,'obj-strainer'); flow.act(page,'obj-pot'); flow.act(page,'obj-bucket'); flow.wait_step(page,'pound')
        flow.act(page,'obj-turmeric')
        for k in range(5): flow.act(page,'obj-pestle')
        flow.act(page,'obj-plate'); flow.act(page,'obj-bucket')
        page.wait_for_function("!__SARITA__.productionSimulation.active",timeout=15000); page.wait_for_timeout(400)
        txt=page.evaluate("document.querySelector('#sarita-production-workflow').innerText.replace(/\\n+/g,' | ')")
        print('PANEL setelah selesai:',txt[:400])
        print('modal:',page.evaluate("__SARITA__.uiManager.isModalActivityOpen"), 'tombol lanjut:',page.locator('#sarita-production-workflow button').all_inner_texts())
        print('errs',errs)
        b.close()
finally:
    v.terminate()
