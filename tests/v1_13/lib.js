window.T = {
  V3(){ return new (window.__SARITA__.player.position.constructor)(); },
  aim(id){
    const S=window.__SARITA__, sim=S.productionSimulation;
    const objs=sim.targetById.get(id)||[];
    const hb=objs.find(o=>o.userData.isInteractionHitbox)||objs[0];
    if(!hb) return null;
    sim.group.updateMatrixWorld(true);
    const p=hb.getWorldPosition(this.V3());
    const eye=S.player.position; const dx=p.x-eye.x, dy=p.y-eye.y, dz=p.z-eye.z;
    S.player.yaw=Math.atan2(-dx,-dz); S.player.pitch=Math.atan2(dy,Math.hypot(dx,dz)); S.player.syncCamera();
    S.engine.camera.updateMatrixWorld(true);
    return {d:Math.hypot(dx,dy,dz)};
  },
  act(id){
    const S=window.__SARITA__, sim=S.productionSimulation;
    const a=this.aim(id); const hit=sim.getCenterHit();
    const before=sim.step;
    const ok=S.fpControls.callbacks.onInteractPrimary();
    return {aim:a, hit:hit&&hit.id, allowed:hit&&hit.allowed, before, after:sim.step};
  },
  st(){ const S=window.__SARITA__, sim=S.productionSimulation; return {active:sim.active,station:sim.station,step:sim.step,held:sim.held,busy:sim.busy,added:sim.added.size,stir:sim.stirCount,pound:sim.poundCount,dips:sim.dipCount,dried:sim.driedCount}; }
};
T.tick=function(seconds,dt=1/30){const e=window.__SARITA__.engine;const n=Math.round(seconds/dt);for(let i=0;i<n;i++){e.updateCallbacks.forEach(cb=>cb(dt,0));}};
