import sys,json; sys.path.insert(0,'/home/claude/test')
from harness import *
R=[]
def ck(n,c,d=''):
    R.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n+('' if c else ' | '+str(d)))
v=start_vite()
try:
    with sync_playwright() as pw:
        b,page,logs=launch(pw); page.set_default_timeout(60000)
        boot(page); inject(page)
        # sebelum: posisi pemain di luar
        pre=page.evaluate("__SARITA__.player.position.toArray()")
        for cycle in range(3):
            page.evaluate("(()=>{const w=__SARITA__.productionWorkflow; if(!w.isOpen)w.open(); __SARITA__.productionSimulation.enter(%d)})()"%[2,3,4][cycle])
            page.wait_for_timeout(300)
            s=page.evaluate("""()=>{const S=__SARITA__,c=S.engine.camera;return {cam:c.position.toArray(),pl:S.player.position.toArray(),eye:S.player.eyeHeight,
               coll:S.environmentManager.collisionSystem.colliders.has('sarita-sim-bench'),fp:S.fpControls.enabled,mod:S.uiManager.isModalActivityOpen,
               up:c.up.toArray(), roll:c.rotation.z, sim:S.productionSimulation.station}}""")
            ck(f'siklus{cycle} kamera = posisi mata pemain',all(abs(a-b)<1e-6 for a,b in zip(s['cam'],s['pl'])),s)
            ck(f'siklus{cycle} tinggi mata konsisten (lantai 2.05+eye)',abs(s['pl'][1]-(2.05+s['eye']))<0.01,s['pl'])
            ck(f'siklus{cycle} FP aktif, non-modal',s['fp'] and not s['mod'],s)
            ck(f'siklus{cycle} collider meja ada',s['coll'])
            ck(f'siklus{cycle} tanpa roll kamera',abs(s['roll'])<1e-6,s['roll'])
            pre_exit=page.evaluate("(()=>{const S=__SARITA__;return {p:S.player.position.toArray(),yaw:S.player.yaw,pitch:S.player.pitch}})()")
            page.evaluate("__SARITA__.fpControls.callbacks.onExitStation()")
            page.wait_for_timeout(300)
            e=page.evaluate("""()=>{const S=__SARITA__,c=S.engine.camera;return {cam:c.position.toArray(),p:S.player.position.toArray(),yaw:S.player.yaw,pitch:S.player.pitch,
               coll:S.environmentManager.collisionSystem.colliders.has('sarita-sim-bench'),act:S.productionSimulation.active,im:S.interactionManager.enabled,mod:S.uiManager.isModalActivityOpen,held:S.productionSimulation.held}}""")
            ck(f'siklus{cycle} keluar: posisi/arah tidak berubah',all(abs(a-b)<1e-6 for a,b in zip(e['p'],pre_exit['p'])) and abs(e['yaw']-pre_exit['yaw'])<1e-6 and abs(e['pitch']-pre_exit['pitch'])<1e-6,(e,pre_exit))
            ck(f'siklus{cycle} keluar: kamera = pemain',all(abs(a-b)<1e-6 for a,b in zip(e['cam'],e['p'])))
            ck(f'siklus{cycle} keluar: collider dilepas, sim nonaktif, interaksi dunia aktif',(not e['coll']) and (not e['act']) and e['im'],e)
        # tutup panel -> FP aktif
        page.evaluate("__SARITA__.productionWorkflow.close()"); page.wait_for_timeout(300)
        ck('tutup panel: FP aktif',page.evaluate("__SARITA__.fpControls.enabled && !__SARITA__.uiManager.isModalActivityOpen"))
        # tabrakan meja: berjalan maju ke meja selama 2 detik
        page.evaluate("(()=>{const w=__SARITA__.productionWorkflow;w.open();__SARITA__.productionSimulation.enter(2)})()"); page.wait_for_timeout(300)
        page.evaluate("(()=>{const S=__SARITA__;S.player.pitch=0;S.player.syncCamera();S.fpControls.keys&&0})()")
        print(page.evaluate("Object.keys(__SARITA__.fpControls).join(',')"))
        page.keyboard.down('KeyW'); page.wait_for_timeout(2500); page.keyboard.up('KeyW')
        r=page.evaluate("""()=>{const S=__SARITA__;const sim=S.productionSimulation;return {x:S.player.position.x,z:S.player.position.z,front:sim.benchBox.max.x,y:S.player.position.y}}""")
        ck('tidak menembus meja (x pemain > tepi depan meja)',r['x']>r['front']+0.2,r)
        ck('tinggi tetap di lantai saat berjalan',abs(r['y']-(2.05+1.65))<0.05,r)
        # held dikembalikan saat keluar
        page.evaluate("T.act('obj-gambir')"); page.wait_for_timeout(300)
        h=page.evaluate("__SARITA__.productionSimulation.held"); ck('memegang bahan',h=='obj-gambir',h)
        page.evaluate("__SARITA__.productionSimulation.exit()"); page.wait_for_timeout(200)
        r=page.evaluate("""()=>{const s=__SARITA__.productionSimulation;const v=s.findVisualById('obj-gambir');return {held:s.held,d:v.position.distanceTo(v.userData.basePosition)}}""")
        ck('keluar saat memegang: objek kembali ke meja',r['held'] is None and r['d']<1e-6,r)
        errs=[(t,m) for t,m in logs if t in('error','pageerror') and '404' not in m]
        ck('tidak ada error console (selain aset opsional 404)',not errs,errs)
        print('SUMMARY',sum(R),'/',len(R))
        b.close()
finally:
    v.terminate()
