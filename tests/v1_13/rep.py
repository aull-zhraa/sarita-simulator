import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from h import *
p=start()
COLLECT="['obj-blacu','obj-sandalwood-bark','obj-gambir','obj-slaked-lime','obj-bangle','obj-turmeric','obj-betel-leaf','obj-bilante-leaf','obj-pot','obj-wooden-spoon','obj-strainer','obj-bucket','obj-pestle','obj-scissors','obj-pan','obj-metal-spoon','obj-plate','obj-bamboo','obj-pencil'].forEach(i=>W.collectMaterial(i));"
CRAFT="""async (motif)=>{const W=D.W(); W.open(); for(let k=0;k<7 && !W.completed;k++){ if(W.step===4&&!W.motifChosen) D.click('motif',motif); D.click('start'); await D.runSim(); T.tick(2.5);} return W.completed;}"""
try:
  with sync_playwright() as pw:
    b,page,logs=launch(pw,render=False,save={'learningCheckpoint':True,'quizCompleted':True,'tutorialCompleted':True}); boot(page)
    page.add_script_tag(path=''+os.path.dirname(os.path.abspath(__file__))+'/drive.js')
    print('scene checks:',page.evaluate("""()=>{const sc=window.__SARITA__.engine.scene;const f=n=>!!sc.getObjectByName(n);let lamps=0;sc.traverse(o=>{if(/Tongkonan_Lampu_Interior/.test(o.name))lamps++;});
       return {fabric02:f('Fabric_Sample_02'),fabricCloth02:f('Fabric_Cloth_02'),threshold:f('Entrance_Threshold_Sill'),railMid:f('Wall_Front_Ochre_Rail_Mid'),railL:f('Wall_Front_Ochre_Rail_Mid_Potongan_L'),railR:f('Wall_Front_Ochre_Rail_Mid_Potongan_R'),lamps}}"""))
    print('walk:',page.evaluate("""()=>{const P=window.__SARITA__.player;P.setPosition(0,2.6+P.eyeHeight,-15.2);P.setYaw(0);for(let i=0;i<120;i++){P.setMoveInput(1,0,false);P.update(1/60);}return [+P.position.z.toFixed(2),+P.position.y.toFixed(2)]}"""))
    page.evaluate("()=>{const W=D.W();"+COLLECT+"}")
    S="window.__SARITA__"
    def display(slot):
        return page.evaluate("""(slot)=>{const S=window.__SARITA__,im=S.interactionManager;const c=im.interactables.get('obj-finished-sarita-cloth'); if(!c) return 'NO CLOTH'; im.pickUpObject(c);
          const d=im.interactables.get('station-tongkonan-display-'+slot); d.onInteract(im.pickupSystem.getHeldObject());
          const W=S.productionWorkflow, sim=S.productionSimulation;
          return {gallery:S.finishingSystem.galleryItems.map(g=>[g.slotIndex,g.number,g.craftResult.motif.id,!!g.mesh.parent]), wstep:W.step, completed:W.completed, n:W.clothNumber, simSt:sim.station, simStep:sim.step, dips:sim.dipCount, cov:sim.motifCoverage, held:im.pickupSystem.getHeldObject()?.id||null,
            prepVisible:S.preparationSystem.items.filter(i=>i.mesh.visible).length, saved:(JSON.parse(localStorage.getItem('sarita_simulator_save_v1')).galleryCloths||[]).length}}""",slot)
    slots=page.evaluate("()=>window.__SARITA__.environmentManager.galleryDisplays.map(d=>d.index)")
    print('slots',slots)
    print('craft1',page.evaluate(CRAFT,'pa-tedong')); print('display1',display(slots[0]))
    print('craft2',page.evaluate(CRAFT,'tau-tau'))
    # coba pajang di slot terisi
    print('filled slot:',page.evaluate("""(slot)=>{const S=window.__SARITA__,im=S.interactionManager;const c=im.interactables.get('obj-finished-sarita-cloth');im.pickUpObject(c);const d=im.interactables.get('station-tongkonan-display-'+slot);const pr=d.promptText(im.pickupSystem.getHeldObject());d.onInteract(im.pickupSystem.getHeldObject());return {prompt:pr,stillHeld:im.pickupSystem.getHeldObject()?.id, count:S.finishingSystem.galleryItems.length}}""",slots[0]))
    print('display2',page.evaluate("""(slot)=>{const S=window.__SARITA__,im=S.interactionManager;const d=im.interactables.get('station-tongkonan-display-'+slot);d.onInteract(im.pickupSystem.getHeldObject());return S.finishingSystem.galleryItems.map(g=>[g.slotIndex,g.number,g.craftResult.motif.id,!!g.mesh.parent])}""",slots[1]))
    print('stage',page.evaluate("()=>window.__SARITA__.uiManager.stageProgress"))
    print('npc',page.evaluate("""()=>{const S=window.__SARITA__;S.interactionManager.interactables.get('npc-toraja-elder').onInteract();const p=S.uiManager.npcDialogPanel;const r=p.pages.map(x=>x.text.slice(0,60));p.close();return r}"""))
    page.reload(); page.wait_for_function("window.__SARITA__ && window.__SARITA__.productionWorkflow",timeout=240000)
    print('reload',page.evaluate("""()=>{const S=window.__SARITA__;return {gallery:S.finishingSystem.galleryItems.map(g=>[g.slotIndex,g.number,g.craftResult.motif.id,!!g.mesh.parent]), wstep:S.productionWorkflow.step, n:S.productionWorkflow.clothNumber, completed:S.productionWorkflow.completed, size:localStorage.getItem('sarita_simulator_save_v1').length}}"""))
    print('ERR',[l for l in logs if l[0] in('error','pageerror')][:6])
    b.close()
finally: p.terminate()
