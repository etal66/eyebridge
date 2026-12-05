(function(root){
'use strict';
function create(ctx){
 const {THREE:T,scene,camera,canvas,painted,snowMat,woodMat,part,field}=ctx,V=T.Vector3,G=root.GarlandCore,$=s=>document.querySelector(s),clamp=T.MathUtils.clamp;
 const env=new T.Group();scene.add(env);const anchors=[],solidBoxes=[],trees=[],strings=[],sway=[],dynamic=[];let active=false,gesture=null,palette='mixed',messageUntil=0;
 const pine=painted('#426b60'),pineLight=painted('#658977'),red=painted('#bf4c40'),gold=painted('#d4a24d'),teal=painted('#54888d'),iron=painted('#405454');
 const surfaceRay=new T.Raycaster(),ndc=new T.Vector2();
 function box(parent,w,h,d,x,y,z,mat=woodMat){const m=part(new T.BoxGeometry(w,h,d),mat,parent);m.position.set(x,y,z);return m;}
 function snowCap(parent,x,y,z,sx,sy,sz){const m=part(new T.SphereGeometry(1,40,20),snowMat,parent,false);m.position.set(x,y,z);m.scale.set(sx,sy,sz);return m;}
 function register(group,kind,extra={}){const a={id:anchors.length,group,kind,...extra};group.traverse(m=>{if(m.isMesh&&!m.userData.outline)m.userData.environmentAnchor=a;});anchors.push(a);return a;}
 function tree(x,z,height,radius){const group=new T.Group();env.add(group);group.position.set(x,0,z);const trunk=part(new T.CylinderGeometry(.14,.22,height*.55,20),woodMat,group);trunk.position.y=height*.24;const layers=[];
  for(let j=0;j<3;j++){const base=.28+j*height*.22,h=height*(.62-j*.045),r=radius*(1-j*.25);const profile=[[.05,0],[r*.72,.02],[r,.14*h],[r*.95,.25*h],[r*.76,.42*h],[r*.46,.68*h],[r*.13,.91*h],[0,h]];const geometry=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),64);const foliage=part(geometry,j%2?pineLight:pine,group);foliage.position.y=base;layers.push({base,profile});
   const capProfile=profile.map(([a,b])=>new T.Vector2(a*.94,b*.91+.10));const cap=part(new T.LatheGeometry(capProfile,64),snowMat,group,false);cap.position.y=base+.08;layers.push({base:base+.08,profile:capProfile.map(p=>[p.x,p.y])});}
  const radiusAt=y=>{let radius=.17;for(const layer of layers){const yy=y-layer.base;for(let j=1;j<layer.profile.length;j++){const a=layer.profile[j-1],b=layer.profile[j];if(yy>=a[1]&&yy<=b[1])radius=Math.max(radius,a[0]+(b[0]-a[0])*(yy-a[1])/(b[1]-a[1]));}}return radius;};
  const a=register(group,'tree',{center:new V(x,0,z),height:height+ .3,radius:radius+.1,radiusAt});trees.push(a);sway.push({group,phase:x*3+z});
  for(let k=0;k<7;k++){const y=.7+(k%4)*height*.18,angle=k*2.4,rr=radiusAt(y)+.055;const bauble=part(new T.SphereGeometry(.075,16,12),k%3===0?red:gold,group,false);bauble.position.set(Math.cos(angle)*rr,y,Math.sin(angle)*rr);bauble.userData.environmentAnchor=a;}
  return a;
 }
 tree(-8,-2.8,6.3,2.1);tree(-8.8,-8,7.1,2.3);tree(8,-4.3,6.8,2.2);tree(9.3,3.5,5.8,1.9);
 // A low fence frames the courtyard without closing the foreground working area.
 const fence=new T.Group();env.add(fence);const posts=[];for(let x=-8;x<=8;x+=2){box(fence,.19,1.7,.21,x,.85,-6.1);snowCap(fence,x,1.72,-6.1,.17,.09,.19);posts.push(new V(x,1.64,-6.1));}
 for(const y of [.64,1.27]){box(fence,16,.13,.16,0,y,-6.1);snowCap(fence,0,y+.10,-6.1,8.05,.06,.14);}register(fence,'fence',{posts,center:new V(0,.9,-6.1)});solidBoxes.push(new T.Box3(new V(-8.15,0,-6.3),new V(8.15,1.8,-5.9)));
 // Bench, small sled, parcels and a warm lantern are also valid lighting surfaces.
 const bench=new T.Group();bench.position.set(-6.3,0,3.9);bench.rotation.y=-.3;env.add(bench);
 for(const x of [-1.1,1.1])for(const z of [-.28,.28])box(bench,.12,.65,.12,x,.33,z,iron);
 for(let i=0;i<3;i++)box(bench,2.7,.12,.20,0,.72,(i-1)*.23);for(const x of [-1.1,1.1])box(bench,.1,1.15,.1,x,1.02,-.37);for(const y of [1.13,1.47])box(bench,2.7,.21,.10,0,y,-.4);snowCap(bench,-.3,.83,.03,1.0,.11,.38);snowCap(bench,.2,1.63,-.4,1.15,.08,.12);register(bench,'prop',{itemType:'bench',center:new V(-6.3,.9,3.9)});
 const sled=new T.Group();sled.position.set(6.2,0,4.8);sled.rotation.y=-.45;env.add(sled);
 for(const x of [-.46,.46]){const curve=new T.CatmullRomCurve3([new V(x,.16,.9),new V(x,.13,-.65),new V(x,.3,-1.1),new V(x,.6,-1.18)]);part(new T.TubeGeometry(curve,40,.045,8,false),iron,sled);for(const z of [-.5,.55])box(sled,.08,.4,.08,x,.34,z);}
 for(let j=0;j<5;j++)box(sled,.20,.12,1.65,(j-2)*.22,.52,0,j%2?red:woodMat);snowCap(sled,.16,.62,.4,.34,.07,.38);register(sled,'prop',{itemType:'sled',center:new V(6.2,.5,4.8)});
 function gift(x,z,size,mat){const group=new T.Group();env.add(group);group.position.set(x,0,z);box(group,size,size*.85,size,0,size*.425,0,mat);box(group,size+.025,.055,size*.14,0,size*.86,0,gold);box(group,size*.14,size*.86,size+.025,0,size*.43,0,gold);const bow=part(new T.TorusGeometry(size*.13,.035,8,24),gold,group);bow.position.set(-.1,size*.94,0);bow.rotation.x=.5;const bow2=bow.clone();bow2.position.x=.1;group.add(bow2);snowCap(group,-size*.22,size*.88,-size*.18,size*.26,.055,size*.26);register(group,'prop',{itemType:'gift',center:new V(x,size*.5,z)});solidBoxes.push(new T.Box3(new V(x-size/2,0,z-size/2),new V(x+size/2,size*.9,z+size/2)));}
 gift(6.8,6,.65,teal);gift(7.5,6.2,.45,red);gift(-7.25,4.2,.55,red);
 const lantern=new T.Group();env.add(lantern);lantern.position.set(-5.3,.8,3.9);box(lantern,.25,.06,.25,0,0,0,iron);const glass=new T.Mesh(new T.CylinderGeometry(.10,.10,.33,20),new T.MeshBasicMaterial({color:'#ffdb88'}));glass.position.y=.19;lantern.add(glass);const roof=part(new T.ConeGeometry(.22,.17,32),iron,lantern);roof.position.y=.43;register(lantern,'prop',{itemType:'lantern',center:new V(-5.3,1.05,3.9)});
 // Distant tree silhouettes and hills make the snow continue beyond the courtyard.

 for(const [x,z] of [[-4.8,4.8],[5.6,-2.5],[-7,-5.2],[7.5,5.8]]){const stone=part(new T.SphereGeometry(.3,28,16),painted('#89988d'),env);stone.scale.set(1.4,.55,.8);stone.position.set(x,.08,z);snowCap(env,x-.07,.2,z,.29,.10,.20);}
 const textureData=new Uint8Array(32*32*4);for(let y=0;y<32;y++)for(let x=0;x<32;x++){const i=(y*32+x)*4,r=Math.hypot((x-15.5)/15.5,(y-15.5)/15.5);textureData[i]=textureData[i+1]=textureData[i+2]=255;textureData[i+3]=Math.round(Math.max(0,1-r)**3*255);}const glowTexture=new T.DataTexture(textureData,32,32);glowTexture.needsUpdate=true;
 const halo=new T.Sprite(new T.SpriteMaterial({map:glowTexture,color:'#ffcb76',transparent:true,opacity:.6,depthWrite:false}));halo.position.set(-5.3,1.04,3.9);halo.scale.set(1.1,1.1,1.1);env.add(halo);
 const wireMat=new T.MeshBasicMaterial({color:'#47534b'}),bulbGeometry=new T.SphereGeometry(.063,12,8),bulbColors=['#ffdc84','#f5ba59','#e7644d','#75bd9c'];
 class PolyCurve extends T.Curve{constructor(points){super();this.points=points;}getPoint(t,target=new V()){const f=clamp(t,0,1)*(this.points.length-1),i=Math.min(this.points.length-2,Math.floor(f));return target.copy(this.points[i]).lerp(this.points[i+1],f-i);}}
 function notify(text){$('#feedback').textContent=text;$('#feedback').classList.add('show');messageUntil=performance.now()+3200;}
 function protectPoint(p){p.y=Math.max(field.sample(p.x,p.z)+.14,p.y);for(const a of trees){if(p.y<.25||p.y>a.height)continue;const dx=p.x-a.center.x,dz=p.z-a.center.z,d=Math.hypot(dx,dz),r=a.radiusAt(p.y)+.055;if(d<r&&d>.001){p.x=a.center.x+dx/d*r;p.z=a.center.z+dz/d*r;}}return p;}
 function buildString(points,preset=false){if(points.length<2)return null;const users=strings.filter(s=>!s.preset);if(!preset&&users.length>=30){notify('30 light strings placed. Undo one to add another.');return null;}
  const path=points.map(p=>protectPoint(new V(p.x,p.y,p.z)));const group=new T.Group();scene.add(group);const curve=new PolyCurve(path),wire=new T.Mesh(new T.TubeGeometry(curve,Math.min(720,Math.max(60,path.length*2)),.018,6,false),wireMat);group.add(wire);
  const bulbs=G.spaced(path,.32).slice(0,520),material=new T.MeshBasicMaterial({color:'#ffffff'}),instances=new T.InstancedMesh(bulbGeometry,material,bulbs.length),dummy=new T.Object3D();bulbs.forEach((p,i)=>{dummy.position.set(p.x,p.y-.085,p.z);dummy.scale.set(1,.95+(i%3)*.12,1);dummy.updateMatrix();instances.setMatrixAt(i,dummy.matrix);const color=palette==='warm'?bulbColors[i%2]:bulbColors[i%bulbColors.length];instances.setColorAt(i,new T.Color(color));if(i%2===0){const glow=new T.Sprite(new T.SpriteMaterial({map:glowTexture,color,transparent:true,opacity:.42,depthWrite:false,blending:T.AdditiveBlending}));glow.position.copy(dummy.position);glow.scale.setScalar(.38);group.add(glow);}});group.add(instances);instances.instanceMatrix.needsUpdate=true;if(instances.instanceColor)instances.instanceColor.needsUpdate=true;
  const entry={group,preset,points:path,bulbs:bulbs.length,supports:points.supports||[]};strings.push(entry);$('#lightUndo').disabled=!strings.some(s=>!s.preset);return entry;
 }
 function disposeString(entry){scene.remove(entry.group);entry.group.traverse(m=>{if(m.geometry&&m.geometry!==bulbGeometry)m.geometry.dispose();if(m.material&&m.material!==wireMat)m.material.dispose();});strings.splice(strings.indexOf(entry),1);}
 function undo(){const last=[...strings].reverse().find(s=>!s.preset);if(last)disposeString(last);$('#lightUndo').disabled=!strings.some(s=>!s.preset);}
 function surfaceAt(x,y){const rect=canvas.getBoundingClientRect();ndc.set((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1);surfaceRay.setFromCamera(ndc,camera);const hit=surfaceRay.intersectObjects(anchors.map(a=>a.group),true).find(h=>h.object.userData.environmentAnchor&&!h.object.userData.outline);if(!hit)return null;const normal=hit.face?hit.face.normal.clone().transformDirection(hit.object.matrixWorld):new V(0,1,0);return {anchor:hit.object.userData.environmentAnchor,point:hit.point.clone().addScaledVector(normal,.045)};}
 function wrapRoute(anchor,a,b){if(anchor.kind==='tree'){const turns=clamp(Math.abs(a.y-b.y)/1.2,.25,1.6);return G.winding(a,b,anchor.center,anchor.radiusAt,turns,140);}
  return [a,b];}
 function routeForRange(a,b){env.updateMatrixWorld(true);camera.updateMatrixWorld(true);const length=Math.hypot(b.x-a.x,b.y-a.y),samples=Math.max(12,Math.min(96,Math.ceil(length/9))),runs=[];
  for(let i=0;i<=samples;i++){const t=i/samples,hit=surfaceAt(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);if(!hit)continue;const prev=runs[runs.length-1];if(prev?.anchor===hit.anchor)prev.end=hit.point;else runs.push({anchor:hit.anchor,start:hit.point,end:hit.point,t});}
  if(!runs.length)return [];const points=[];function append(route){for(const p of route){const v=new V(p.x,p.y,p.z);if(!points.length||points[points.length-1].distanceTo(v)>.01)points.push(v);}}
  for(const run of runs){let route;if(run.anchor.kind==='tree')route=wrapRoute(run.anchor,run.start,run.end);
   else if(run.anchor.kind==='fence'){const from=run.start,to=run.end,dir=to.clone().sub(from);dir.y=0;const distance=dir.length();dir.normalize();const postPoints=run.anchor.posts.filter(p=>p.clone().sub(from).dot(dir)>.08&&p.clone().sub(from).dot(dir)<distance-.08).sort((p,q)=>p.clone().sub(q).dot(dir));const anchorsHere=[from,...postPoints,to];route=[];for(let k=1;k<anchorsHere.length;k++){const p=anchorsHere[k-1],q=anchorsHere[k];route.push(...G.sagSpan(p,q,Math.min(.48,p.distanceTo(q)*.17),30));}}
   else route=G.sagSpan(run.start,run.end,Math.min(.24,run.start.distanceTo(run.end)*.15),24);
   if(points.length){const last=points[points.length-1],next=new V(route[0].x,route[0].y,route[0].z);append(G.sagSpan(last,next,clamp(last.distanceTo(next)*.13,.12,.9),40));}append(route);
  }points.supports=[...new Set(runs.map(r=>r.anchor))];return points;
 }
 function setMode(value){active=value;gesture=null;$('#lightPreview').style.display='none';$('#lights').setAttribute('aria-pressed',active);$('#lightOptions').hidden=!active;canvas.style.cursor=active?'crosshair':'grab';if(active){ctx.cancelManipulation();ctx.hideRotation();notify('Drag and release to wrap or drape lights · Esc to cancel');}return active;}
 function pointerDown(e){if(!active||e.button!==0)return false;gesture={a:{x:e.clientX,y:e.clientY},b:{x:e.clientX,y:e.clientY}};$('#lightPreview').style.display='block';drawPreview();return true;}
 function drawPreview(){if(!gesture)return;for(const [id,p] of [['#rangeStart',gesture.a],['#rangeEnd',gesture.b]]){$(id).setAttribute('cx',p.x);$(id).setAttribute('cy',p.y);}$('#rangeLine').setAttribute('x1',gesture.a.x);$('#rangeLine').setAttribute('y1',gesture.a.y);$('#rangeLine').setAttribute('x2',gesture.b.x);$('#rangeLine').setAttribute('y2',gesture.b.y);}
 function pointerMove(e){if(!gesture)return false;gesture.b={x:e.clientX,y:e.clientY};drawPreview();return true;}
 function pointerUp(cancel=false){if(!gesture)return false;const {a,b}=gesture;gesture=null;$('#lightPreview').style.display='none';if(cancel)return true;if(Math.hypot(b.x-a.x,b.y-a.y)<14){notify('Click and drag from start to end, then release.');return true;}const route=routeForRange(a,b);if(route.length<2){notify('Drag across a tree, fence, or prop to place lights.');return true;}if(buildString(route)){signal('lights');notify('Lights placed. Drag to add another string.');}return true;}
 $('#lights').onclick=()=>setMode(!active);$('#lightClose').onclick=()=>setMode(false);$('#lightUndo').onclick=undo;$('#lightPalette').onclick=()=>{palette=palette==='mixed'?'warm':'mixed';$('#lightPalette').setAttribute('aria-label',palette==='warm'?'Warm white lights. Click to switch to multicolored.':'Multicolored lights. Click to switch to warm white.');$('#lightPalette').classList.toggle('warm',palette==='warm');};
 // A small existing arrangement communicates the tool's possibilities without covering the scene.
 palette='warm';const t=trees[0];buildString(G.winding(new V(t.center.x+t.radiusAt(1),1,t.center.z),new V(t.center.x+t.radiusAt(3.3),3.3,t.center.z),t.center,t.radiusAt,1.3,160),true);buildString([...G.sagSpan(posts[1],posts[2],.36),...G.sagSpan(posts[2],posts[3],.36)],true);palette='mixed';
 function showGuide(){ $('#guide').hidden=false;$('#guideOpen').setAttribute('aria-expanded','true');$('#guideClose').focus?.(); }
 function dismiss(){ $('#guide').hidden=true;$('#guideOpen').setAttribute('aria-expanded','false'); }
 function signal(){} // Interaction hooks remain compatible; the guide is a static reference.
 $('#guide').hidden=true;$('#guideOpen').setAttribute('aria-expanded','false');
 $('#guideOpen').onclick=()=>$('#guide').hidden?showGuide():dismiss();$('#guideClose').onclick=dismiss;
 window.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss();});
 function update(now){
  if(messageUntil&&now>messageUntil){$('#feedback').classList.remove('show');messageUntil=0;}
 }
 function resolve(o){if(o.parent)return;const p=o.mesh.position;for(const t of trees){if(p.y>t.height)continue;const dx=p.x-t.center.x,dz=p.z-t.center.z,d=Math.hypot(dx,dz),radius=.23+o.r*.7;if(d<radius&&d>.001){p.x=t.center.x+dx/d*radius;p.z=t.center.z+dz/d*radius;o.v.x*=.3;o.v.z*=.3;}}for(const box of solidBoxes){if(p.y-o.r>box.max.y||p.y+o.r<box.min.y)continue;const nearest=new V(clamp(p.x,box.min.x,box.max.x),p.y,clamp(p.z,box.min.z,box.max.z)),d=p.clone().sub(nearest);d.y=0;const len=d.length();if(len>0&&len<o.r*.75){p.addScaledVector(d,(o.r*.75-len)/len);o.v.x*=.5;o.v.z*=.5;}}}
 function reset(){strings.filter(s=>!s.preset).slice().forEach(disposeString);setMode(false);$('#lightUndo').disabled=true;}
 const api={pointerDown,pointerMove,pointerUp,signal,update,resolve,reset,setMode,get active(){return active;},get drawing(){return !!gesture;},get strings(){return strings;},get anchors(){return anchors;},routeForRange,buildString,disposeString};
 if(root.HomeGarden)root.HomeGarden.extend(api,{...ctx,env,anchors,trees,strings,sled,fence,posts,box,snowCap,register,glowTexture,notify,solidBoxes});if(root.YardInventory)root.YardInventory.extend(api,{...ctx,env,anchors,trees,strings,register,glowTexture,notify,solidBoxes});return api;
}
root.WinterGarden={create};
})(typeof globalThis!=='undefined'?globalThis:this);
