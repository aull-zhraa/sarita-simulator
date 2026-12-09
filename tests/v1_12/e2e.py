import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from h import *
p=start()
COLLECT="['obj-blacu','obj-sandalwood-bark','obj-gambir','obj-slaked-lime','obj-bangle','obj-turmeric','obj-betel-leaf','obj-bilante-leaf','obj-pot','obj-wooden-spoon','obj-strainer','obj-bucket','obj-pestle','obj-scissors','obj-pan','obj-metal-spoon','obj-plate','obj-bamboo','obj-pencil'].forEach(i=>W.collectMaterial(i));"
try:
  with sync_playwright() as pw:
    # ---------- A: simpan di tengah Stasiun 3, muat ulang ----------
    b,page,logs=launch(pw,render=False,save={'learningCheckpoint':True,'quizCompleted':True,'tutorialCompleted':True}); boot(page)
    page.add_script_tag(path=HERE+'/drive.js')
    r=page.evaluate("""async ()=>{const W=D.W();"""+COLLECT+"""W.open();
      for(let k=0;k<2;k++){D.click('start'); await D.runSim(); T.tick(2.5);}
      D.click('start'); const sim=D.S(); T.act('obj-blacu'); sim.seq.flush(); sim.lastActionAt=0; T.act('obj-bucket'); T.tick(1.0);
      const before={wstep:W.step, st:sim.station, step:sim.step, dips:sim.dipCount};
      // keluar dengan Q di tengah animasi
      window.__SARITA__.fpControls.callbacks.onExitStation();
      return {before, after:{active:sim.active, step:sim.step, dips:sim.dipCount, mode:W.mode, modal:window.__SARITA__.uiManager.isModalActivityOpen}};}""")
    print('A1 exit mid-anim:',r)
    page.reload(); page.wait_for_function("window.__SARITA__ && window.__SARITA__.productionWorkflow",timeout=240000)
    page.click('#btn-start-game'); page.wait_for_timeout(300); page.evaluate("window.__SARITA__.gameState.setPhase('Exploration')")
    page.add_script_tag(path=HERE+'/lib.js'); page.add_script_tag(path=HERE+'/drive.js')
    r=page.evaluate("""async ()=>{const W=D.W(),sim=D.S(); const st={wstep:W.step, simSt:sim.station, step:sim.step, dips:sim.dipCount, dye:sim.clothState.dyeLevel};
       W.open(); const chips=[...W.panel.querySelectorAll('.sp-chip')].map(c=>c.textContent); D.click('start'); const log=await D.runSim(); T.tick(2.5);
       return {restored:st, chips, log:log.slice(-3), wstepAfter:W.step, mode:W.mode};}""")
    print('A2 reload:',json.dumps(r))
    print('A errors',[l for l in logs if l[0] in('error','pageerror')][:5])
    b.close()
    # ---------- B: alur penuh + pajang di Tongkonan + reload ----------
    b,page,logs=launch(pw,render=False,save={'learningCheckpoint':True,'quizCompleted':True,'tutorialCompleted':True}); boot(page)
    page.add_script_tag(path=HERE+'/drive.js')
    r=page.evaluate("""async ()=>{const W=D.W();"""+COLLECT+"""W.open();
      for(let k=0;k<6 && !W.completed;k++){ if(W.step===4&&!W.motifChosen) D.click('motif','pa-barre-allo'); D.click('start'); await D.runSim(); T.tick(2.5);}
      const S=window.__SARITA__, im=S.interactionManager;
      const cloth=im.interactables.get('obj-finished-sarita-cloth');
      const out={completed:W.completed, clothRegistered:!!cloth, hasTex: !!(S.finishingSystem.lastCraftResult&&S.finishingSystem.lastCraftResult.paintDataUrl)};
      im.pickUpObject(cloth); out.held=im.pickupSystem.getHeldObject()?.id;
      const disp=[...im.interactables.values()].find(e=>e.id.startsWith('station-tongkonan-display-'));
      disp.onInteract(im.pickupSystem.getHeldObject());
      const save=JSON.parse(localStorage.getItem('sarita_simulator_save_v1'));
      out.gallery=save.galleryCheckpoint; out.crafting=save.craftingCheckpoint; out.stage=S.uiManager.stageProgress;
      out.endingVisible=false; await new Promise(r=>setTimeout(r,1500)); out.endingVisible=!S.uiManager.endingModal.overlay.classList.contains('hidden');
      return out;}""")
    print('B full+gallery:',json.dumps(r))
    page.reload(); page.wait_for_function("window.__SARITA__ && window.__SARITA__.productionWorkflow",timeout=240000)
    r=page.evaluate("""()=>{const S=window.__SARITA__;return {wCompleted:S.productionWorkflow.completed, galleryMesh:!!S.finishingSystem.galleryClothMesh, stage:S.uiManager.stageProgress}}""")
    print('B reload:',json.dumps(r))
    print('B errors',[l for l in logs if l[0] in('error','pageerror')][:5])
    b.close()
finally: p.terminate()
