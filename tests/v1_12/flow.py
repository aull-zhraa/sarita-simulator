import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from h import *
render = len(sys.argv)>1 and sys.argv[1]=='render'
p=start()
try:
  with sync_playwright() as pw:
    b,page,logs=launch(pw,render=render); boot(page)
    page.add_script_tag(path=HERE+'/drive.js')
    r=page.evaluate("""async ()=>{const W=D.W();const out=[];
      ['obj-blacu','obj-sandalwood-bark','obj-gambir','obj-slaked-lime','obj-bangle','obj-turmeric','obj-betel-leaf','obj-bilante-leaf','obj-pot','obj-wooden-spoon','obj-strainer','obj-bucket','obj-pestle','obj-scissors','obj-pan','obj-metal-spoon','obj-plate','obj-bamboo','obj-pencil'].forEach(i=>W.collectMaterial(i));
      W.open(); out.push(['s0',W.step,W.mode,D.btns()]);
      for(let k=0;k<8 && !W.completed;k++){
        if(W.step===4 && !W.motifChosen){ D.click('motif','pa-tedong'); out.push(['motif',W.motifId]); }
        const ok=D.click('start'); const st=D.S().station; const log=await D.runSim();
        out.push(['step',W.step,'sim',st,'clicked',ok,'log',log.slice(-5), 'after', D.S().active, D.S().step, W.mode, D.btns(), W.panel.querySelector('.sp-chip.aktif')?.textContent]);
        T.tick(2.5); await new Promise(r=>setTimeout(r,50));
        out.push(['post', W.step, W.mode, W.completed, D.btns(), [...W.panel.querySelectorAll('.sp-chip')].map(c=>c.textContent)]);
      }
      const S=window.__SARITA__; out.push(['finished', W.completed, !!S.interactionManager, localStorage.getItem('sarita_simulator_save_v1').length]);
      return out;}""")
    for x in r: print(x)
    print('ERRORS',[l for l in logs if l[0] in('error','pageerror')][:8])
    b.close()
finally: p.terminate()
