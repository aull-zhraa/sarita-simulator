import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from h import *
p=start()
ALL=['obj-blacu','obj-sandalwood-bark','obj-gambir','obj-slaked-lime','obj-bangle','obj-turmeric','obj-betel-leaf','obj-bilante-leaf','obj-pot','obj-wooden-spoon','obj-strainer','obj-bucket','obj-pestle','obj-scissors','obj-pan','obj-metal-spoon','obj-plate','obj-bamboo','obj-pencil']
try:
  with sync_playwright() as pw:
    # C: migrasi simpanan lama yang macet di Stasiun 3
    old={'learningCheckpoint':True,'quizCompleted':True,'productionWorkflow':{'step':3,'collected':ALL,'baseDips':3,'flags':{'mix':True},'simulation':{'station':3,'step':'complete','added':ALL[1:3],'dipCount':3,'driedCount':3}}}
    b,page,logs=launch(pw,render=False,save=old); boot(page)
    page.add_script_tag(path=HERE+'/drive.js')
    r=page.evaluate("""()=>{const W=D.W();W.open();return {step:W.step, chips:[...W.panel.querySelectorAll('.sp-chip')].map(c=>c.textContent), banner:W.panel.querySelector('.sp-banner')?.textContent, start:D.btns()}}""")
    print('C migration:',json.dumps(r,ensure_ascii=False))
    print('C errors',[l for l in logs if l[0] in('error','pageerror')][:5]); b.close()
    # D: Stasiun 1 lewat interaksi dunia nyata + keyboard
    b,page,logs=launch(pw,render=False,save={'learningCheckpoint':True,'quizCompleted':True,'tutorialCompleted':True}); boot(page)
    page.add_script_tag(path=HERE+'/drive.js')
    r=page.evaluate("""()=>{const S=window.__SARITA__, im=S.interactionManager, W=D.W(); const prep=im.interactables.get('station-preparation-table'); const out=[];
      for(const id of %s){ const e=im.interactables.get(id); im.pickUpObject(e); const h=im.pickupSystem.getHeldObject(); prep.onInteract(h); im.clearHeldObject?.(); }
      out.push({step:W.step, collected:W.collected.size, placed:S.preparationSystem.items.filter(i=>i.placed).length});
      return out;}"""%json.dumps(ALL))
    print('D station1:',r)
    # buka panel lewat Meja Kerja Produksi, mulai, tekan E/Q via keyboard
    r=page.evaluate("""()=>{const S=window.__SARITA__, im=S.interactionManager, W=D.W(); im.interactables.get('station-production-bench').onInteract(); const m1=W.mode; D.click('start'); const a=D.S().active; return {m1,a,mode:W.mode, fp:S.fpControls.enabled}}""")
    print('D bench->start:',r)
    page.evaluate("()=>{T.aim('obj-gambir')}"); page.keyboard.press('KeyE'); page.wait_for_timeout(100)
    r1=page.evaluate("()=>({held:D.S().held})")
    page.keyboard.press('KeyR'); page.wait_for_timeout(100)
    r2=page.evaluate("()=>({held:D.S().held})")
    page.keyboard.press('KeyQ'); page.wait_for_timeout(200)
    r3=page.evaluate("()=>({active:D.S().active, mode:D.W().mode, modal:window.__SARITA__.uiManager.isModalActivityOpen, inter:window.__SARITA__.interactionManager.enabled})")
    print('D keys E/R/Q:',r1,r2,r3)
    page.evaluate("()=>D.W().open()"); page.keyboard.press('Escape'); page.wait_for_timeout(200)
    print('D Esc closes modal:',page.evaluate("()=>({mode:D.W().mode, modal:window.__SARITA__.uiManager.isModalActivityOpen})"))
    # NPC dialog per tahap
    print('D npc pages:',page.evaluate("""()=>{const im=window.__SARITA__.interactionManager;im.interactables.get('npc-toraja-elder').onInteract();const p=window.__SARITA__.uiManager.npcDialogPanel;const r={n:p.pages.length,first:p.pages[0].stageLabel,last:p.pages[p.pages.length-1].actionType};p.close();return r}"""))
    # listener tidak bertambah: masuk/keluar 5x
    r=page.evaluate("""()=>{const sim=D.S(),W=D.W(); let ok=true; for(let i=0;i<5;i++){W.open(); D.click('start'); if(!sim.active) ok=false; sim.exit('user');} return {ok, targets:sim.targets.length, props:sim.props.children.length, updates:window.__SARITA__.engine.updateCallbacks.length}}""")
    print('D enter/exit x5:',r)
    print('D errors',[l for l in logs if l[0] in('error','pageerror')][:5]); b.close()
finally: p.terminate()
