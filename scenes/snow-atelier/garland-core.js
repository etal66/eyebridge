/* Geometry helpers shared by the placement tool and its regression tests. */
(function(root){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function sagSpan(a,b,sag,steps=36){return Array.from({length:steps+1},(_,i)=>{const t=i/steps;return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t-4*sag*t*(1-t),z:a.z+(b.z-a.z)*t};});}
 function winding(a,b,center,radiusAt,turns=1,steps=100){const start=Math.atan2(a.z-center.z,a.x-center.x),end=Math.atan2(b.z-center.z,b.x-center.x);let angle=end-start;while(angle<0)angle+=Math.PI*2;angle+=Math.PI*2*turns;const lowSpan=Math.abs(b.y-a.y)<.35;
  return Array.from({length:steps+1},(_,i)=>{const t=i/steps,y=a.y+(b.y-a.y)*t+(lowSpan?.35*Math.sin(Math.PI*t):0),r=radiusAt(y)+.065+.025*Math.sin(t*Math.PI*5),theta=start+angle*t;return {x:center.x+Math.cos(theta)*r,y,z:center.z+Math.sin(theta)*r};});}
 function projectToSegment(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy;if(den<1e-8)return {t:0,distance:Math.hypot(p.x-a.x,p.y-a.y)};const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/den,0,1);return {t,distance:Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t)};}
 function spaced(points,spacing=.32){if(!points.length)return [];const out=[{...points[0]}];let carry=0;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],len=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);if(len<1e-8)continue;let d=spacing-carry;while(d<=len){const t=d/len;out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});d+=spacing;}carry=len-(d-spacing);}return out;}
 const api={sagSpan,winding,projectToSegment,spaced};if(typeof module!=='undefined')module.exports=api;root.GarlandCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);
