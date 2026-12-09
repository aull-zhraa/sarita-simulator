window.D = {
  W(){return window.__SARITA__.productionWorkflow}, S(){return window.__SARITA__.productionSimulation},
  btns(){return [...this.W().panel.querySelectorAll('[data-action]')].map(b=>b.dataset.action+(b.disabled?'(x)':''))},
  click(a,extra){const sel=extra?`[data-action="${a}"][data-motif="${extra}"]`:`[data-action="${a}"]`; const b=this.W().panel.querySelector(sel); if(!b) return false; b.click(); return true;},
  aimPoint(p){const S=window.__SARITA__;const eye=S.player.position;const dx=p.x-eye.x,dy=p.y-eye.y,dz=p.z-eye.z;S.player.yaw=Math.atan2(-dx,-dz);S.player.pitch=Math.atan2(dy,Math.hypot(dx,dz));S.player.syncCamera();S.engine.camera.updateMatrixWorld(true);},
  clothPointUV(u,v){const sim=this.S();const g=sim.cloth.geometry;const pos=g.attributes.position;let best=0,bd=9;for(let i=0;i<pos.count;i++){const [uu,vv]=sim.cloth.uvs[i];const d=(uu-u)**2+(vv-v)**2;if(d<bd){bd=d;best=i;}}const V=sim.group.position.constructor;const p=new V(pos.getX(best),pos.getY(best),pos.getZ(best));sim.cloth.mesh.localToWorld(p);return p;},
  paintZone(zone){const sim=this.S();let n=0;const pts=[];
    for(let v=0.03;v<1;v+=0.04)for(let u=0.02;u<1;u+=0.025){const cs=sim.cloth;const gx=Math.floor(u*cs.gridW),gy=Math.floor(v*cs.gridH);if(cs.zone[gy*cs.gridW+gx]===zone)pts.push([u,v]);}
    for(const [u,v] of pts){ if(sim.step!==(zone===1?'paint-border':'paint-motif')) break;
      if(sim.ink<0.05){ this.refill(); }
      this.aimPoint(this.clothPointUV(u,v)); const h=sim.getCenterHit(); if(h&&h.id==='kain-sim'){sim.paintFromHit(h,0.03); n++;} }
    return n;},
  refill(){const sim=this.S(); T.aim('obj-plate'); sim.lastActionAt=0; sim.interactCenter(); sim.seq.flush(); },
  async runSim(maxIter=600){
    const sl=ms=>new Promise(r=>setTimeout(r,ms)); const sim=this.S(); const log=[];
    for(let i=0;i<maxIter;i++){
      if(!sim.active) break;
      if(sim.seq.busy){T.tick(0.25); await sl(5); continue;}
      if(sim.step==='paint-border'||sim.step==='paint-motif'){ if(sim.ink<0.05) this.refill(); const n=this.paintZone(sim.step==='paint-border'?1:2); log.push('paint '+n+' '+sim.borderCoverage.toFixed(2)+'/'+sim.motifCoverage.toFixed(2)+' >'+sim.step); continue;}
      const ids=sim.getAllowedIds();
      if(!ids.length){T.tick(0.3);await sl(5);continue;}
      const id=ids[0]; const r=T.act(id); log.push(id+':'+r.before+'>'+sim.step+(r.allowed?'':' (NOT ALLOWED hit='+r.hit+')'));
      sim.lastActionAt=0; T.tick(0.2); await sl(5);
    }
    return log;
  }
};
