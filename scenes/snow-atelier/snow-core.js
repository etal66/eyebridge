/* Shared numerical model. No renderer dependency; also exercised by node:test. */
(function(root){
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const FORM_MAX=.43, GROWTH_PER_METRE=.0045*1.2;
  function growRadius(radius,metres){return Math.min(2.5,Math.sqrt(radius*radius+GROWTH_PER_METRE*Math.max(0,metres)));}
  function formRadius(radius,arcDistance){return Math.min(FORM_MAX,radius+Math.max(0,arcDistance)*.042);}
  class SnowField{
    constructor(size=56,n=512,depthScale=3){this.size=size;this.n=n;this.step=size/n;this.depthScale=depthScale;this.snowDepth=.6*depthScale;this.heights=new Float32Array((n+1)**2);this.base=new Float32Array(this.heights.length);this.revision=0;this.dirty=new Set();
      for(let z=0;z<=n;z++)for(let x=0;x<=n;x++){let wx=x*this.step-size/2,wz=z*this.step-size/2,f=clamp((size/2-2-Math.max(Math.abs(wx),Math.abs(wz)))/5,0,1);this.base[z*(n+1)+x]=0;}}
    index(x,z){return clamp(Math.round((z+this.size/2)/this.step),0,this.n)*(this.n+1)+clamp(Math.round((x+this.size/2)/this.step),0,this.n);}
    smoothHeight(ix,iz){const w=[1,4,6,4,1];let value=0;for(let z=-2;z<=2;z++)for(let x=-2;x<=2;x++)value+=this.heights[clamp(iz+z,0,this.n)*(this.n+1)+clamp(ix+x,0,this.n)]*w[x+2]*w[z+2];return value/256;}
    sample(x,z){if(Math.abs(x)>=this.size/2||Math.abs(z)>=this.size/2)return 0;const fx=(x+this.size/2)/this.step,fz=(z+this.size/2)/this.step,ix=Math.floor(fx),iz=Math.floor(fz),tx=fx-ix,tz=fz-iz;const get=(xx,zz)=>{const i=zz*(this.n+1)+xx;return this.base[i]+this.smoothHeight(xx,zz);};return (get(ix,iz)*(1-tx)+get(ix+1,iz)*tx)*(1-tz)+(get(ix,iz+1)*(1-tx)+get(ix+1,iz+1)*tx)*tz;}
    stamp(x,z,r,pressure=.2,aspect=1,angle=0){r=Math.max(.12,r);pressure=Math.min(this.snowDepth,pressure*this.depthScale);const bankWidth=Math.max(.42,r*.65)*Math.sqrt(this.depthScale),range=r+bankWidth,half=this.size/2,n=this.n,step=this.step;const x0=clamp(Math.floor((x-range+half)/step),0,n),x1=clamp(Math.ceil((x+range+half)/step),0,n),z0=clamp(Math.floor((z-range+half)/step),0,n),z1=clamp(Math.ceil((z+range+half)/step),0,n);let changed=false;const c=Math.cos(angle),s=Math.sin(angle);
      for(let iz=z0;iz<=z1;iz++)for(let ix=x0;ix<=x1;ix++){const dx=ix*step-half-x,dz=iz*step-half-z,a=(dx*c+dz*s)/aspect,b=-dx*s+dz*c,distance=Math.hypot(a,b),d=distance/r;const i=iz*(n+1)+ix,old=this.heights[i];let h=old;
        if(d<1)h=Math.min(old,-pressure*Math.pow(1-d*d,2));else if(distance<range&&old>-.025)h=Math.max(old,pressure*.42*Math.pow(Math.sin((distance-r)/bankWidth*Math.PI),2));
        if(Math.abs(h-old)>.0002){this.heights[i]=h;this.dirty.add(i);changed=true;}}
      if(changed)this.revision++;return changed;}
    recover(seconds){if(!(seconds>0))return;const amount=seconds*.0025;let changed=false;for(let i=0;i<this.heights.length;i++){const h=this.heights[i];if(!h)continue;this.heights[i]=Math.sign(h)*Math.max(0,Math.abs(h)-amount);this.dirty.add(i);changed=true;}if(changed)this.revision++;}
    reset(){this.heights.fill(0);for(let i=0;i<this.heights.length;i++)this.dirty.add(i);this.revision++;}
  }
  function impactStrength(radius,speed){return Math.max(0,speed-.2)*Math.max(.08,radius*radius)*.65;}
  function resistance(radius){return .12+1.4*radius**3;}
  function bodyMass(radius,type='snow'){return Math.max(.001,radius**3)*({stone:3,button:1.5,branch:.15,carrot:.6}[type]??1);}
  function impactResponse(targetRadius,strikerRadius,speed,strikerType='snow',thrown=false){
    const targetMass=bodyMass(targetRadius),strikerMass=bodyMass(strikerRadius,strikerType),reducedMass=targetMass*strikerMass/(targetMass+strikerMass),energy=.5*reducedMass*Math.max(0,speed-.35)**2;
    const ratio=Math.min(1,strikerRadius/targetRadius),coupling=ratio**3;
    const softContact=strikerType==='snow'&&!thrown;
    return {indent:Math.min(.65,.025+Math.sqrt(energy)*.15)*(softContact?.65:1),damage:energy*.16*coupling*(softContact?.025:1),contactAngle:clamp(strikerRadius/targetRadius*.9,.2,1.15),velocityTransfer:speed*1.08*strikerMass/(targetMass+strikerMass)};
  }
  const api={SnowField,growRadius,formRadius,impactStrength,resistance,bodyMass,impactResponse,FORM_MAX,GROWTH_PER_METRE};
  if(typeof module!=='undefined')module.exports=api;root.SnowCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);
