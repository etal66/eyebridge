(function(root){
'use strict';
function extend(api,c){
 const {THREE:T,env,scene,camera,canvas,anchors,trees,strings,field,painted,snowMat,woodMat,register}=c,V=T.Vector3,$=s=>document.querySelector(s);
 const entries=[],templates=new Map(),bark=painted('#61594f'),under=painted('#365e4c');let selected=null,drag=null,serial=0;
 function mesh(geo,mat,group){const m=new T.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;}
 function copyGroup(source){const out=source.isMesh?new T.Mesh(source.geometry,source.material):source.isSprite?new T.Sprite(source.material.clone()):new T.Group();out.position.copy(source.position);out.quaternion.copy(source.quaternion);out.scale.copy(source.scale);out.castShadow=source.castShadow;out.receiveShadow=source.receiveShadow;out.userData.outline=source.userData.outline;for(const child of source.children)out.add(copyGroup(child));return out;}
 const firInk=painted('#426b56',false,false,4),firShade=painted('#284c42',false,false,4);
 const spruceEdge=painted('#493c30'),cutSnowEdge=painted('#bdb4a2',true);
 function cutCard(points,thickness){
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  const geometry=new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false});
  geometry.translate(0,0,-thickness/2);
  return geometry;
 }
 function decoration(object){
  // The original, hidden meshes still supply the exact same picking surfaces.
  object.raycast=()=>{};
  object.userData.outline=true;
  return object;
 }
 function firCards(group,{y,h,r},tier){
  const notch=(tier%3-1)*.09;
  const needles=cutCard([[-1,.03],[-.82,.31],[-.60,.36],[-.41,.61],[0,1],[.38,.70],[.62,.36],[.80,.30],[1,.05],[.70,.09],[.51,0],[.23,.12],[-.04,.04],[-.32,.13],[-.58+notch,.02],[-.75,.11]].map(([x,v])=>[x*r,v*h]),.046);
  const snow=cutCard([[-.80,.25],[-.57,.44],[-.38,.67],[0,.98],[.35,.67],[.58,.46],[.79,.26],[.54,.31],[.37,.23],[.12,.31],[-.12,.24],[-.37+notch,.35],[-.59,.25]].map(([x,v])=>[x*r,v*h]),.029);
  for(const axis of [Math.PI/4,Math.PI*.75]){
   const card=decoration(mesh(needles,[tier%2?firInk:firShade,spruceEdge],group));
   card.position.y=y;
   card.rotation.y=axis;
   for(const side of [-1,1]){
    const cap=decoration(mesh(snow,[snowMat,cutSnowEdge],card));
    cap.position.z=side*.039;
   }
  }
 }
 const branchCard=cutCard([[-1,-.5],[-.58,.03],[-.61,.46],[.57,.5],[.72,.11],[.92,-.19],[1,-.5]],.29);
 function evergreen(group,height=6,radius=2){group.clear();const trunk=mesh(new T.CylinderGeometry(.17,.28,1.5,7),bark,group);trunk.position.y=.75;const layers=[];
  for(let tier=0;tier<6;tier++){const y=1+tier*(height-1.5)/6+Math.sin(tier*2.4)*.10,h=(height-1.3)/3.2,r=radius*(1-tier*.145)*(1+.065*Math.sin(tier*3.1)),segments=20,rings=6,positions=[],indices=[];layers.push({y,h,r});
   for(let k=0;k<rings;k++){const fraction=k/(rings-1),rr=r*Math.pow(1-fraction,1.3);for(let j=0;j<=segments;j++){const a=j/segments*Math.PI*2,wave=Math.sin(a*3+tier*1.7)+.45*Math.cos(a*5-tier*.8),rim=(1-fraction)**2;positions.push(Math.cos(a)*rr*(1+.13*wave)+Math.sin(tier*2.1)*.13*(1-fraction),y+fraction*h+rim*(.17*wave-.075*Math.cos(a*2)),Math.sin(a)*rr*(1+.13*wave)+Math.cos(tier*1.4)*.12*(1-fraction));}}
   for(let k=0;k<rings-1;k++)for(let j=0;j<segments;j++){const a=k*(segments+1)+j,b=a+segments+1;indices.push(a,b,a+1,b,b+1,a+1);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();const skirt=mesh(geo,under,group);skirt.material.side=T.DoubleSide;const capGeo=geo.clone(),pa=capGeo.attributes.position;for(let k=0;k<rings;k++)for(let j=0;j<=segments;j++){const index=k*(segments+1)+j,a=j/segments*Math.PI*2,f=k/(rings-1),coverage=.73+.14*Math.sin(a*2+tier*1.4)+.06*Math.cos(a*5+tier),scale=coverage+(1-coverage)*f;pa.setXYZ(index,pa.getX(index)*scale,pa.getY(index)+.07+h*(1-f)*(1-Math.pow(scale,1/1.3))+(1-f)*(.07*Math.sin(a*3+tier)),pa.getZ(index)*scale);}capGeo.computeVertexNormals();mesh(capGeo,snowMat,group).material.side=T.DoubleSide;
  }
  for(const piece of group.children.slice(1))piece.visible=false;
  layers.forEach((layer,tier)=>firCards(group,layer,tier));
  return y=>{let r=.2;for(const l of layers)if(y>=l.y-.15&&y<=l.y+l.h)r=Math.max(r,l.r*Math.pow(Math.max(0,1-(y-l.y)/l.h),1.3)*1.08);return r;};
 }
 function deciduous(group,height=12,seed=1){let state=seed*173+91;const random=()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296;};const segments=[];
  function branch(a,dir,length,width,depth){const b=a.clone().addScaledVector(dir,length);segments.push({a,b,width});if(depth<=0)return;for(let j=0;j<3;j++){const angle=random()*Math.PI*2,spread=.38+random()*.38,d=new V(dir.x*.5+Math.cos(angle)*spread,.45+random()*.7,dir.z*.5+Math.sin(angle)*spread).normalize();branch(b,d,length*(.56+random()*.12),width*.54,depth-1);}}
  const base=new V(),fork=new V(.12,height*.34,0);segments.push({a:base,b:fork,width:.34});for(let j=0;j<5;j++){const a=j/5*Math.PI*2;branch(fork,new V(Math.cos(a)*.48,.8,Math.sin(a)*.48).normalize(),height*.30,.19,3);}
  const geometry=new T.CylinderGeometry(.65,1,1,7),batch=new T.InstancedMesh(geometry,bark,segments.length),pose=new T.Object3D();
  const face=painted('#957c65',false,false,2),cards=decoration(new T.InstancedMesh(branchCard,[face,spruceEdge],segments.length*2));
  segments.forEach((s,i)=>{
   const d=s.b.clone().sub(s.a);
   pose.position.copy(s.a).add(s.b).multiplyScalar(.5);
   pose.quaternion.setFromUnitVectors(new V(0,1,0),d.clone().normalize());
   pose.scale.set(s.width,d.length(),s.width);
   pose.updateMatrix();
   batch.setMatrixAt(i,pose.matrix);
   cards.setMatrixAt(i*2,pose.matrix);
   pose.rotateY(Math.PI/2);
   pose.updateMatrix();
   cards.setMatrixAt(i*2+1,pose.matrix);
  });
  batch.castShadow=true;batch.receiveShadow=true;batch.visible=false;
  cards.castShadow=true;cards.receiveShadow=true;
  group.add(batch,cards);
  return height;
 }
 function addEntry(group,type,anchor=null,preset=false){const entry={id:++serial,group,type,anchor,preset,origin:group.position.clone()};entries.push(entry);return entry;}
 // Existing furnishings become ordinary editable inventory instances.
 for(const a of [...anchors]){if(a.group===api.house)continue;let type=a.kind==='tree'?'pine':a.kind==='fence'?'fence':a.itemType||'rock';
  if(type==='pine'){a.radiusAt=evergreen(a.group,a.height,a.radius);a.group.rotation.y=a.center.x*.31+a.center.z*.17;a.group.traverse(m=>{if(m.isMesh)m.userData.environmentAnchor=a;});}
  addEntry(a.group,type,a,true);if(!templates.has(type))templates.set(type,copyGroup(a.group));
 }
 // Convert loose landscape rocks and grass clumps; discard the old detached lantern halo.
 for(const child of [...env.children]){if(child===api.house||entries.some(e=>e.group===child))continue;if(child.isSprite){env.remove(child);continue;}if(child.isMesh){const group=new T.Group();group.position.copy(child.position);child.position.set(0,0,0);env.remove(child);group.add(child);env.add(group);const type=child.geometry?.type==='CylinderGeometry'?'grass':'rock';const a=register(group,'prop',{itemType:type,center:group.position.clone()});addEntry(group,type,a,true);if(!templates.has(type))templates.set(type,copyGroup(group));}}
 const initial=[];for(const e of entries)initial.push({type:e.type,position:e.group.position.clone(),entry:e});
 function spawn(type,position=new V(0,0,4),preset=false){if(entries.length>130){c.notify('Too many items. Remove a few before adding more.');return null;}let group,anchor;
  if(type==='elm'){group=new T.Group();group.position.copy(position);deciduous(group,12.3+(serial%3)*.7,serial+1);env.add(group);anchor=register(group,'prop',{itemType:type,center:position.clone(),height:14});}
  else if(type==='pine'){group=new T.Group();group.position.copy(position);const height=6.4,radius=2,radiusAt=evergreen(group,height,radius);env.add(group);anchor=register(group,'tree',{itemType:type,center:position.clone(),height,radius,radiusAt});trees.push(anchor);}
  else if(type==='fence'){const f=api.createFence(position.clone().add(new V(-1.8,0,0)),position.clone().add(new V(1.8,0,0)));return f?entries.find(e=>e.group===f.group):null;}
  else if(type==='lights'){api.setFenceMode(false);api.setMode(true);c.notify('Drag across objects and release to place lights.');return null;}
  else {const template=templates.get(type);if(!template)return null;group=copyGroup(template);group.position.copy(position);env.add(group);anchor=register(group,'prop',{itemType:type,center:position.clone()});}
  return addEntry(group,type,anchor,preset);
 }
 for(const p of [[-11,0,-12],[11,0,-13],[-14,0,-5],[14,0,-6],[-8,0,-23],[8,0,-24]])spawn('elm',new V(...p),true);
 // Light strings themselves can be selected, moved and deleted as inventory objects.
 function syncEntries(){for(const s of strings)if(!entries.some(e=>e.string===s)){const e=addEntry(s.group,'lights',null,s.preset);e.string=s;}for(const f of api.fences)if(!entries.some(e=>e.group===f.group))addEntry(f.group,'fence',f.anchor,false);for(let i=entries.length-1;i>=0;i--)if(!entries[i].group.parent)entries.splice(i,1);}
 strings.forEach((s,i)=>{if(!s.supports.length)s.supports=i===0?[trees[0]]:i===1?[anchors.find(a=>a.kind==='fence')]:[anchors.find(a=>a.group===api.house)];});syncEntries();
 const fenceCreate=api.createFence;api.createFence=(a,b)=>{const f=fenceCreate(a,b);syncEntries();return f;};
 // House is the only immutable collision volume. Other volumes follow their instances.
 const houseBox=c.solidBoxes[c.solidBoxes.length-1];c.solidBoxes.splice(0,c.solidBoxes.length,houseBox);

 function choose(e){selected=e;c.select(null);c.hideRotation();$('#itemActions').hidden=!e;}
 function shiftString(entry,delta){entry.group.position.add(delta);for(const p of entry.points)p.add(delta);}
 function deformString(s,anchor,delta){const boxes=s.supports.map(a=>new T.Box3().setFromObject(a.group)),index=s.supports.indexOf(anchor);for(const p of s.points){const weights=boxes.map(b=>1/(.1+b.distanceToPoint(p)**4)),sum=weights.reduce((a,b)=>a+b,0);p.addScaledVector(delta,weights[index]/sum);}const local=s.points.map(p=>p.clone().sub(s.group.position)),curve=new T.CatmullRomCurve3(local),wire=s.group.children.find(m=>m.geometry?.type==='TubeGeometry');if(wire){wire.geometry.dispose();wire.geometry=new T.TubeGeometry(curve,Math.min(720,local.length*2),.018,6,false);}const bulbs=s.group.children.find(m=>m.isInstancedMesh),pose=new T.Object3D(),glows=s.group.children.filter(m=>m.isSprite);if(bulbs){for(let i=0;i<bulbs.count;i++){pose.position.copy(curve.getPointAt(i/Math.max(1,bulbs.count-1)));pose.position.y-=.085;pose.updateMatrix();bulbs.setMatrixAt(i,pose.matrix);if(i%2===0&&glows[i/2])glows[i/2].position.copy(pose.position);}bulbs.instanceMatrix.needsUpdate=true;}}
 function move(entry,target){const delta=target.clone().sub(entry.group.position);delta.y=0;if(delta.lengthSq()<1e-8)return;
  // Carry a light strand with one supporting object when most of its path lies around it.
  for(const s of strings){if(s===entry.string||!s.supports?.includes(entry.anchor))continue;if(s.supports.length===1)shiftString(s,delta);else deformString(s,entry.anchor,delta);}
  if(entry.type==='sled'){const previous=entry.group.position.clone(),steps=Math.ceil(delta.length()/.08);for(let i=1;i<=steps;i++){const p=previous.clone().addScaledVector(delta,i/steps);for(const x of [-.46,.46]){const q=new V(x,0,0).applyAxisAngle(new V(0,1,0),entry.group.rotation.y).add(p);field.stamp(q.x,q.z,.24,.12);}}api.signal('sled');}
  if(entry.string)shiftString(entry.string,delta);else entry.group.position.add(delta);
  if(entry.anchor){entry.anchor.center.add(delta);entry.anchor.posts?.forEach(p=>p.add(delta));}const fence=api.fences.find(f=>f.group===entry.group);if(fence){fence.a.add(delta);fence.b.add(delta);}api.signal("arrange");
 }
 function remove(entry){if(!entry)return;choose(null);if(entry.string){api.disposeString(entry.string);}else {for(const s of [...strings]){if(s.supports?.includes(entry.anchor)){const se=entries.find(e=>e.string===s);api.disposeString(s);if(se)entries.splice(entries.indexOf(se),1);}}entry.group.parent?.remove(entry.group);if(entry.anchor){const index=anchors.indexOf(entry.anchor);if(index>=0)anchors.splice(index,1);const ti=trees.indexOf(entry.anchor);if(ti>=0)trees.splice(ti,1);}const fi=api.fences.findIndex(f=>f.group===entry.group);if(fi>=0)api.fences.splice(fi,1);}const index=entries.indexOf(entry);if(index>=0)entries.splice(index,1);}
 $('#itemDelete').onclick=()=>remove(selected);
 const labels={pine:'Snow-covered Christmas tree',elm:'Winter American elm',bench:'Bench',sled:'Sled',gift:'Gift box',lantern:'Warm lantern',rock:'Landscape rock',fence:'Fence',lights:'String lights'};
 const icons={pine:'M16 2 7 13h4L5 22h8v7h6v-7h8l-6-9h4Z',elm:'M16 29V12M16 18 6 10 3 3m13 12L26 7l3-5M9 12V4m13 7V2M16 13l-2-9',bench:'M4 12h24v5H4ZM6 5h20v5H6ZM7 17v11m18-11v11',sled:'M6 8h20v13H6ZM4 27h24q4 0 2-5M10 8v13m6-13v13m6-13v13',gift:'M4 12h24v16H4ZM16 12v16M3 8h26v5H3ZM16 8Q3-2 8 3Zm0 0Q29-2 24 3Z',lantern:'M8 10h16v17H8ZM6 10l10-7 10 7M12 27h8M16 15v7',rock:'m4 23 4-12 10-6 10 13-5 9H10Z',fence:'M5 28V5m22 23V5M3 12h26M3 21h26M15 5v23',lights:'M3 5q13 20 26 0M7 12v9m9-4v10m9-15v9'};
 const panel=$('#inventory');for(const type of Object.keys(labels)){const button=document.createElement('button');button.setAttribute('aria-label','Add '+labels[type]);button.title=labels[type];button.draggable=true;button.innerHTML='<svg viewBox="0 0 32 32"><path d="'+icons[type]+'"/></svg>';button.onclick=()=>{api.setFenceMode(false);api.setMode(false);const e=spawn(type,new V((serial%3-1)*1.5,0,5));if(e)choose(e);};button.addEventListener('dragstart',event=>event.dataTransfer.setData('application/x-yard-item',type));panel.appendChild(button);}
 $('#inventoryOpen').onclick=()=>{panel.hidden=!panel.hidden;$('#inventoryOpen').setAttribute('aria-expanded',!panel.hidden);};
 canvas.addEventListener('drop',event=>{const type=event.dataTransfer.getData('application/x-yard-item');if(!labels[type])return;event.preventDefault();const p=c.groundPoint(event);if(p){const e=spawn(type,p);if(e)choose(e);}});
 const oldDown=api.pointerDown,oldMove=api.pointerMove,oldUp=api.pointerUp,oldUpdate=api.update,oldReset=api.reset;
 const ray=new T.Raycaster(),ndc=new T.Vector2();api.pointerDown=e=>{if(e.button!==0||api.active){choose(null);return oldDown(e);}syncEntries();env.updateMatrixWorld(true);scene.updateMatrixWorld(true);const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(ndc,camera);const hits=ray.intersectObjects(entries.map(e=>e.group),true).filter(h=>!h.object.userData.outline&&!h.object.isSprite);const snowHit=c.pick?.(e);if(hits.length&&(!snowHit||hits[0].distance<camera.position.distanceTo(snowHit.point))){let node=hits[0].object,entry;while(node&&!entry){entry=entries.find(e=>e.group===node);node=node.parent;}if(entry){const p=c.groundPoint(e);choose(entry);if(p){drag={entry,offset:entry.group.position.clone().sub(p)};c.cancelManipulation();return true;}}}choose(null);return oldDown(e);};
 api.pointerMove=e=>{if(!drag)return oldMove(e);const p=c.groundPoint(e);if(p){p.add(drag.offset);p.x=T.MathUtils.clamp(p.x,-24,24);p.z=T.MathUtils.clamp(p.z,-24,24);move(drag.entry,p);}return true;};api.pointerUp=cancel=>{if(drag){drag=null;return true;}return oldUp(cancel);};
 window.addEventListener('keydown',e=>{if((e.code==='Delete'||e.key==='Delete')&&selected){e.preventDefault();remove(selected);}if(e.code==='Escape'||e.key==='Escape'){choose(null);drag=null;}});
 api.update=now=>{oldUpdate(now);syncEntries();};
 // Reset restores placement and removes additions; deleted original furnishings remain intentionally deleted.
 api.reset=()=>{choose(null);drag=null;for(const e of [...entries])if(!e.preset&&!e.string)remove(e);oldReset();for(const e of entries)if(e.preset&&!e.string)move(e,e.origin);syncEntries();};
 Object.assign(api,{inventory:entries,spawnItem:spawn,moveItem:move,deleteItem:remove,selectItem:choose});
}
root.YardInventory={extend};
})(typeof globalThis!=='undefined'?globalThis:this);
