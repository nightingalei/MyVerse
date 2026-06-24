(function(){const n=document.createElement("link").relList;if(n&&n.supports&&n.supports("modulepreload"))return;for(const g of document.querySelectorAll('link[rel="modulepreload"]'))c(g);new MutationObserver(g=>{for(const u of g)if(u.type==="childList")for(const m of u.addedNodes)m.tagName==="LINK"&&m.rel==="modulepreload"&&c(m)}).observe(document,{childList:!0,subtree:!0});function d(g){const u={};return g.integrity&&(u.integrity=g.integrity),g.referrerPolicy&&(u.referrerPolicy=g.referrerPolicy),g.crossOrigin==="use-credentials"?u.credentials="include":g.crossOrigin==="anonymous"?u.credentials="omit":u.credentials="same-origin",u}function c(g){if(g.ep)return;g.ep=!0;const u=d(g);fetch(g.href,u)}})();const Qn={id:"surface_grass_01",label:"草地 A",family:"草地",thumbnail:{background:"linear-gradient(135deg, #8cac58 0%, #9fc76a 50%, #698447 100%)",borderColor:"#7d9952"}},ea={id:"surface_grass_02",label:"草地 B",family:"草地",thumbnail:{background:"repeating-linear-gradient(90deg, #7f9e4d 0 8px, #a4c96f 8px 16px)",borderColor:"#84a555"}},ta={id:"surface_grass_03",label:"草地 C",family:"草地",thumbnail:{background:"radial-gradient(circle at 40% 35%, #bad983 0%, #91b75f 50%, #688546 100%)",borderColor:"#85a756"}},na={id:"surface_mud_01",label:"泥地 A",family:"泥地",thumbnail:{background:"linear-gradient(135deg, #7b5b45 0%, #8a654d 40%, #5f4332 100%)",borderColor:"#755640"}},aa={id:"surface_mud_02",label:"泥地 B",family:"泥地",thumbnail:{background:"repeating-linear-gradient(135deg, #70523e 0 10px, #8a6550 10px 20px)",borderColor:"#6f523f"}},sa={id:"surface_mud_03",label:"泥地 C",family:"泥地",thumbnail:{background:"radial-gradient(circle at 30% 30%, #9a7459 0%, #7b5b45 42%, #5f4636 100%)",borderColor:"#765744"}},ra={id:"surface_rock_01",label:"岩石地面 A",family:"岩石地面",thumbnail:{background:"linear-gradient(135deg, #8a8f93 0%, #b0b4b7 45%, #686d73 100%)",borderColor:"#888d91"}},oa={id:"surface_rock_02",label:"岩石地面 B",family:"岩石地面",thumbnail:{background:"repeating-linear-gradient(45deg, #7b7f84 0 9px, #b2b7bb 9px 18px)",borderColor:"#84888d"}},ia={id:"surface_rock_03",label:"岩石地面 C",family:"岩石地面",thumbnail:{background:"radial-gradient(circle at 30% 30%, #c4c7ca 0%, #91959a 40%, #666c72 100%)",borderColor:"#8b9095"}},la=[{id:"mud",label:"泥地",items:[na,aa,sa]},{id:"grass",label:"草地",items:[Qn,ea,ta]},{id:"rock",label:"岩石地面",items:[ra,oa,ia]}],ca="/assets/apple_green_grass_r00_c00-dGaTDlg3.png",da="/assets/apple_green_grass_r00_c01-dKrLVgXL.png",ua="/assets/apple_green_grass_r00_c02-4RqGI0rL.png",fa="/assets/apple_green_grass_r00_c03-DTwHwhwf.png",pa="/assets/grass_style_1_r00_c00-XUnO6dRf.png",ga="/assets/grass_style_1_r00_c01-BKwiuqFZ.png",ma="/assets/grass_style_1_r00_c02-DZ8jRrLd.png",ha="/assets/grass_style_1_r00_c03-C_rHFjlz.png";function Kt(r,n,d){(n==="id"||n==="label"||n==="family"||n==="file"||n==="background"||n==="borderColor")&&(r[n]=d)}function Ye(r){const n=r.trim();return n.startsWith('"')&&n.endsWith('"')||n.startsWith("'")&&n.endsWith("'")?n.slice(1,-1):n}function Wt(r){const n=r.split(/\r?\n/),d={items:[]};let c,g=!1,u,m=0;for(const T of n){const k=T.replace(/\s+#.*$/,"");if(!k.trim())continue;if(!g){if(/^items:\s*$/.test(k.trim())){g=!0;continue}const $=k.match(/^([a-zA-Z][a-zA-Z0-9_]*)\s*:\s*(.+)$/);if($){const[,V,we]=$,Me=Ye(we);(V==="id"||V==="label"||V==="family")&&(d[V]=Me)}continue}const v=k.match(/^(\s*)/)?.[1].length??0;if(u&&c){const $=k.match(/^\s*-\s+(.+)$/);if(v>m&&$){c[u]??=[],c[u]?.push(Ye($[1]));continue}u=void 0}const h=k.match(/^\s*-\s+([a-zA-Z][a-zA-Z0-9_]*)\s*:\s*(.+)$/);if(h){c={},d.items.push(c);const[,$,V]=h;Kt(c,$,Ye(V));continue}const C=k.match(/^\s+([a-zA-Z][a-zA-Z0-9_]*)\s*:\s*(.+)$/);if(C&&c){const[,$,V]=C;Kt(c,$,Ye(V));continue}const _=k.match(/^\s+([a-zA-Z][a-zA-Z0-9_]*)\s*:\s*$/);if(_&&c){const[,$]=_;$==="files"&&(c.files=[],u="files",m=v)}}return d}function Yt(r,n){if(!r.id||!r.label)throw new Error("Style catalog YAML 缺少 group id 或 label");const d=r.label,c=r.family??d,g=r.items.map((u,m)=>{if(!u.id||!u.label)throw new Error(`Style catalog YAML 第 ${m+1} 个 item 缺少 id 或 label`);const k=(u.files&&u.files.length>0?u.files:u.file?[u.file]:[]).map(h=>n(h)).filter(h=>!!h),v={};return u.background&&(v.background=u.background),k[0]&&(v.imageSrc=k[0]),u.borderColor&&(v.borderColor=u.borderColor),{id:u.id,label:u.label,family:u.family??c,thumbnail:v,renderSources:k}});return{id:r.id,label:r.label,items:g}}const ya=`id: apple_green_grass
label: 苹果绿草地
family: 世界苹果绿草地
items:
  - id: world_surface_apple_green_grass
    label: 苹果绿草地
    family: 世界苹果绿草地
    files:
      - apple_green_grass_r00_c00.png
      - apple_green_grass_r00_c01.png
      - apple_green_grass_r00_c02.png
      - apple_green_grass_r00_c03.png
`,ba=`id: light_grass
label: 浅草地
family: 世界浅草地
items:
  - id: world_surface_light_grass
    label: 浅草地
    family: 世界浅草地
    files:
      - grass_style_1_r00_c00.png
      - grass_style_1_r00_c01.png
      - grass_style_1_r00_c02.png
      - grass_style_1_r00_c03.png
`,va=Object.assign({"./grass/apple_green_grass_r00_c00.png":ca,"./grass/apple_green_grass_r00_c01.png":da,"./grass/apple_green_grass_r00_c02.png":ua,"./grass/apple_green_grass_r00_c03.png":fa,"./grass/grass_style_1_r00_c00.png":pa,"./grass/grass_style_1_r00_c01.png":ga,"./grass/grass_style_1_r00_c02.png":ma,"./grass/grass_style_1_r00_c03.png":ha});function Xt(r){const n=r.replace(/^\.?\//,"");return va[`./grass/${n}`]}const wa=[Yt(Wt(ya),Xt),Yt(Wt(ba),Xt)],Ma={world_map:wa,scene_map:la};function mt(r){return Ma[r]}function Jt(r,n,d=null){const c=[];for(let g=0;g<n;g+=1)for(let u=0;u<r;u+=1)c.push({x:u,y:g,styleId:d});return c}function _a(r){return[{id:"base_map",type:"base_map",name:"Base Map",visible:!0,locked:!1,opacity:1,zIndex:0,data:{mode:"tile_grid",tiles:Jt(r.width,r.height),transitionMasks:[]}},{id:"height",type:"height",name:"Height",visible:!0,locked:!1,opacity:.6,zIndex:10,data:{samples:[]}},{id:"collision",type:"collision",name:"Collision",visible:!0,locked:!1,opacity:.7,zIndex:20,data:{regions:[]}},{id:"gameplay",type:"gameplay",name:"Gameplay",visible:!0,locked:!1,opacity:.8,zIndex:30,data:{regions:[]}},{id:"objects",type:"objects",name:"Objects",visible:!0,locked:!1,opacity:1,zIndex:40,data:{objects:[]}}]}function ne(r){const n=r.coreLayers.find(d=>d.type==="base_map");if(!n)throw new Error("MapDocument 缺少 base_map 核心层");return n}function ve(r,n){return`${r},${n}`}function Qt(r){return new Map(r.map(n=>[ve(n.x,n.y),n]))}function F(r,n,d){return r.get(ve(n,d))?.styleId??null}function xa(r,n,d){return[{dx:0,dy:0,key:"c"},{dx:-1,dy:0,key:"l"},{dx:1,dy:0,key:"r"},{dx:0,dy:-1,key:"t"},{dx:0,dy:1,key:"b"},{dx:-1,dy:-1,key:"tl"},{dx:1,dy:-1,key:"tr"},{dx:-1,dy:1,key:"bl"},{dx:1,dy:1,key:"br"}].map(({dx:g,dy:u,key:m})=>`${m}:${F(r,n+g,d+u)??"_"}`).join("|")}function Sa(r,n){return[{x:0,y:0},{x:0,y:1},{x:n?.4:.28,y:1},{x:.24,y:.76},{x:.18,y:.5},{x:r?.4:.28,y:0}]}function ka(r,n){const d=r?.4:.28,c=n?.4:.28;return[{x:1,y:0},{x:1-d,y:0},{x:.82,y:.5},{x:.76,y:.76},{x:1-c,y:1},{x:1,y:1}]}function Ca(r,n){const d=r?.4:.28;return[{x:0,y:0},{x:1,y:0},{x:1,y:n?.4:.28},{x:.76,y:.24},{x:.5,y:.18},{x:d,y:.24},{x:0,y:d}]}function Ta(r,n){const d=r?.4:.28,c=n?.4:.28;return[{x:0,y:1},{x:0,y:1-d},{x:d,y:.76},{x:.5,y:.82},{x:.76,y:.76},{x:1,y:1-c},{x:1,y:1}]}function Ia(){return[{x:0,y:0},{x:.42,y:0},{x:.24,y:.24},{x:0,y:.42}]}function $a(){return[{x:1,y:0},{x:1,y:.42},{x:.76,y:.24},{x:.58,y:0}]}function La(){return[{x:0,y:1},{x:0,y:.58},{x:.24,y:.76},{x:.42,y:1}]}function Da(){return[{x:1,y:1},{x:.58,y:1},{x:.76,y:.76},{x:1,y:.58}]}function en(r,n,d){const c=F(r,n,d);if(!c)return null;const g=F(r,n-1,d),u=F(r,n+1,d),m=F(r,n,d-1),T=F(r,n,d+1),k=F(r,n-1,d-1),v=F(r,n+1,d-1),h=F(r,n-1,d+1),C=F(r,n+1,d+1),_=[];return g&&g!==c&&_.push({styleId:g,sourceTile:{x:n-1,y:d},maskKind:"edge_left",featherWidth:.58,points:Sa(k===g||m===g,h===g||T===g)}),u&&u!==c&&_.push({styleId:u,sourceTile:{x:n+1,y:d},maskKind:"edge_right",featherWidth:.58,points:ka(v===u||m===u,C===u||T===u)}),m&&m!==c&&_.push({styleId:m,sourceTile:{x:n,y:d-1},maskKind:"edge_top",featherWidth:.58,points:Ca(k===m||g===m,v===m||u===m)}),T&&T!==c&&_.push({styleId:T,sourceTile:{x:n,y:d+1},maskKind:"edge_bottom",featherWidth:.58,points:Ta(h===T||g===T,C===T||u===T)}),k&&k!==c&&g!==c&&m!==c&&g!==k&&m!==k&&_.push({styleId:k,sourceTile:{x:n-1,y:d-1},maskKind:"corner_top_left",featherWidth:.74,points:Ia()}),v&&v!==c&&u!==c&&m!==c&&u!==v&&m!==v&&_.push({styleId:v,sourceTile:{x:n+1,y:d-1},maskKind:"corner_top_right",featherWidth:.74,points:$a()}),h&&h!==c&&g!==c&&T!==c&&g!==h&&T!==h&&_.push({styleId:h,sourceTile:{x:n-1,y:d+1},maskKind:"corner_bottom_left",featherWidth:.74,points:La()}),C&&C!==c&&u!==c&&T!==c&&u!==C&&T!==C&&_.push({styleId:C,sourceTile:{x:n+1,y:d+1},maskKind:"corner_bottom_right",featherWidth:.74,points:Da()}),_.length===0?null:{x:n,y:d,boundarySignature:xa(r,n,d),regions:_}}function Aa(r,n){return JSON.stringify(r??null)===JSON.stringify(n??null)}function Ea(r){const n=ne(r),d=Qt(n.data.tiles),c=[];for(const u of n.data.tiles){const m=en(d,u.x,u.y);m&&c.push(m)}const g=r.coreLayers.map(u=>u.type!=="base_map"?u:{...u,data:{...u.data,transitionMasks:c}});return{...r,coreLayers:g}}function Ba(r,n,d){const c=ne(r),g=Qt(c.data.tiles),u=new Map(c.data.transitionMasks.map(h=>[ve(h.x,h.y),h])),m=new Set;for(const h of n)for(let C=-1;C<=1;C+=1)for(let _=-1;_<=1;_+=1){const $=h.x+_,V=h.y+C;$<0||V<0||$>=r.meta.canvas.width||V>=r.meta.canvas.height||m.add(ve($,V))}const T=[];for(const h of m){const[C,_]=h.split(","),$=Number(C),V=Number(_),we=u.get(h),Me=F(g,$,V),_e=!d||Me===d?en(g,$,V):null;Aa(we,_e)||(_e?u.set(h,_e):u.delete(h),T.push({x:$,y:V}))}if(T.length===0)return{document:r,changedTiles:[]};const k=Array.from(u.values()).sort((h,C)=>h.y!==C.y?h.y-C.y:h.x-C.x),v=r.coreLayers.map(h=>h.type!=="base_map"?h:{...h,data:{...h.data,transitionMasks:k}});return{document:{...r,coreLayers:v},changedTiles:T}}function Va(r,n,d,c){let g=!1;const u=r.coreLayers.map(v=>{if(v.type!=="base_map")return v;let h=!1;const C=v.data.tiles.map(_=>_.x!==n||_.y!==d||(h=!0,_.styleId===c)?_:(g=!0,{..._,styleId:c}));return h||(g=!0,C.push({x:n,y:d,styleId:c})),{...v,data:{...v.data,tiles:C}}}),m={...r,coreLayers:u};if(!g)return{document:m,changedTiles:[]};const T=Ba(m,[{x:n,y:d}],c),k=new Map;k.set(ve(n,d),{x:n,y:d});for(const v of T.changedTiles)k.set(ve(v.x,v.y),v);return{document:T.document,changedTiles:Array.from(k.values())}}function Pa(r,n,d,c){const g=Jt(n,d,c),u=r.coreLayers.map(m=>m.type!=="base_map"?m:{...m,data:{...m.data,tiles:g,transitionMasks:[]}});return Ea({...r,coreLayers:u})}function Oa(r){const n={schemaVersion:1,tags:[],origin:{x:0,y:0},defaultZoom:1,...r};return{meta:n,coreLayers:_a(n.canvas),pluginLayers:[],selection:{selectedObjectIds:[],selectedRegionIds:[]}}}function Ra(r,n){return{coreLayers:r,pluginLayers:n,canAddLayer:!0}}function Ge(r){return r.thumbnail.imageSrc??r.renderSources?.[0]}function qa(r){const n=r.renderSources?.filter(Boolean)??[];if(n.length===0)return Ge(r);if(n.length===1)return n[0];const d=Math.floor(Math.random()*n.length);return n[d]}const Ft=new Map,Xe=new Map,tn=[{value:"world_map",label:"世界地图"},{value:"scene_map",label:"场景地图"}],Fe=[{id:"256x256",width:256,height:256},{id:"256x128",width:256,height:128},{id:"128x128",width:128,height:128},{id:"128x96",width:128,height:96},{id:"96x96",width:96,height:96}],za=8,Ha=96,ae=[8,12,16,24,32,48,64,96],ht=.6,$e=2,jt=[90,180,270],je=32,Ze=12,te=192,Zt={off:"关闭",mask:"Mask",transition:"Transition"},Na=[{id:"file",label:"文件",entries:[{type:"action",label:"新建地图"},{type:"action",label:"打开"},{type:"action",label:"保存"},{type:"action",label:"导出"}]},{id:"view",label:"视图",entries:[{type:"action",label:"切换网格"},{type:"action",label:"放大"},{type:"action",label:"缩小"},{type:"overlay_mode_group",label:"调试覆盖层",options:[{mode:"off",label:"关闭"},{mode:"mask",label:"Mask"},{mode:"transition",label:"Transition"}]}]},{id:"plugins",label:"插件",entries:[{type:"action",label:"管理插件"},{type:"action",label:"重新加载插件"}]}],Ka=[{id:"terrain",label:"地形",items:[{id:"terrain",label:"地表",toolId:"terrain"},{id:"height",label:"高度",toolId:"height"},{id:"collision",label:"阻挡",toolId:"collision"}]},{id:"surface-effects",label:"地表效果",items:[]},{id:"objects",label:"对象",items:[{id:"building",label:"建筑"},{id:"character",label:"角色"},{id:"other",label:"其他"}]}];function X(r){return r.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;")}function Wa(r){return tn.find(n=>n.value===r)?.label??r}function z(r){return r.canvasView.baseCellSize*r.canvasView.zoom}function Gt(r,n){const d=za/r.canvasView.baseCellSize,c=Ha/r.canvasView.baseCellSize;return Math.min(c,Math.max(d,n))}function Ya(){const r=Math.floor(Math.random()*jt.length);return jt[r]}function yt(r){let n=0;for(let d=0;d<r.length;d+=1)n=n*31+r.charCodeAt(d)>>>0;return n}function be(r){const n=yt(`${r.family}:${r.id}`),d=n%360,c=32+n%18,g=54+n%14;return`hsl(${d}deg ${c}% ${g}%)`}function Ut(r,n){const d=Ft.get(r);if(d)return d;const c=new Image;return c.decoding="async",c.onload=()=>{n?.()},c.src=r,Ft.set(r,c),c}function Xa(r){let n=ae[0],d=Math.abs(r-n);for(const c of ae){const g=Math.abs(r-c);g<d&&(n=c,d=g)}return n}function Fa(r,n){if(n==="in"){for(const d of ae)if(d>r+.001)return d;return ae[ae.length-1]}for(let d=ae.length-1;d>=0;d-=1){const c=ae[d];if(c<r-.001)return c}return ae[0]}function ja(r,n,d){if(!r)throw new Error("Renderer root element '#app' was not found");const c=n.document,g=Ra(c?.coreLayers??[],c?.pluginLayers??[]),u=window.myverseEditor?.ping()?"预加载已就绪":"预加载未就绪",m=window.myverseEditor?.platform()??"unknown",T=m==="darwin",k=c?Wa(c.meta.kind):"未加载地图",v=c?.meta.canvas.width??0,h=c?.meta.canvas.height??0,C=z(n),_=v*C,$=h*C,V=X(c?.meta.displayName??"未打开地图"),we=c?.meta.canvas.backgroundColor??"#ffffff",Me=n.debug.overlayMode!=="off"?`<span class="badge badge-debug">调试: ${Zt[n.debug.overlayMode]}</span>`:"",_e=Na.map(e=>{const t=e.entries.map(a=>{if(a.type==="action")return`
          <button type="button" class="menu-dropdown-item" data-menu-entry="${a.label}">
            ${a.label}
          </button>
        `;const s=a.options.map(o=>{const l=n.debug.overlayMode===o.mode;return`
          <button
            type="button"
            class="menu-dropdown-item menu-dropdown-item-suboption${l?" is-selected":""}"
            data-overlay-mode="${o.mode}"
            aria-pressed="${l?"true":"false"}"
          >
            <span>${o.label}</span>
            <span class="menu-dropdown-check" aria-hidden="true">${l?"✓":""}</span>
          </button>
        `}).join("");return`
        <div class="menu-dropdown-group" role="group" aria-label="${a.label}">
          <div class="menu-dropdown-group-label">${a.label}</div>
          <div class="menu-dropdown-group-items">
            ${s}
          </div>
        </div>
      `}).join("");return`
      <div class="menu-item">
        <button
          type="button"
          class="menu-button"
          data-menu-id="${e.id}"
          aria-haspopup="menu"
          aria-expanded="false"
        >
          ${e.label}
        </button>
        <div class="menu-dropdown" data-menu-dropdown="${e.id}" role="menu" hidden>
          ${t}
        </div>
      </div>
    `}).join(""),an=[{id:"select",label:"选择",icon:`
        <svg viewBox="0 0 16 16" aria-hidden="true" class="quick-tool-icon-svg">
          <path d="M3 2.5v10.8l2.7-2.6 1.9 3.3 1.7-.9-1.9-3.2H11L3 2.5Z" fill="currentColor" />
        </svg>
      `,kind:"mode",mode:"select"},{id:"pan",label:"拖拽",icon:"✋",kind:"mode",mode:"pan"},{id:"grid",label:"网格",icon:"#",kind:"toggle"},{id:"zoom_out",label:"缩小",icon:"－",kind:"action"},{id:"zoom_in",label:"放大",icon:"＋",kind:"action"},{id:"undo",label:"撤销",icon:"↶",kind:"action"},{id:"redo",label:"重做",icon:"↷",kind:"action"},{id:"cut",label:"剪切",icon:"✂",kind:"action"},{id:"copy",label:"复制",icon:"⧉",kind:"action"},{id:"paste",label:"粘贴",icon:"⎘",kind:"action"}].map(e=>{const t=e.kind==="mode"&&n.canvasView.interactionMode===e.mode||e.kind==="toggle"&&e.id==="grid"&&n.canvasView.showGrid;return`
      <button
        type="button"
        class="${["quick-tool-button",e.kind==="mode"?"tool-trigger":"quick-action-trigger",t?"is-active":""].filter(Boolean).join(" ")}"
        ${e.kind==="mode"?`data-canvas-mode="${e.mode}"`:`data-action-id="${e.id}"`}
        aria-label="${e.label}"
        title="${e.label}"
        aria-pressed="${e.kind==="toggle"?String(t):"false"}"
      >
        <span class="quick-tool-icon" aria-hidden="true">${e.icon}</span>
      </button>
    `}).join(""),bt=c?mt(c.meta.kind):[],de=new Map;for(const e of bt)for(const t of e.items)de.set(t.id,t);const sn={terrain:bt},rn={terrain:"地表样式",height:"高度样式",collision:"阻挡样式",building:"建筑样式",character:"角色样式",other:"其他样式"},on=Ka.map(e=>{const a=e.items.map(s=>{const o=s.toolId&&s.toolId===n.activeToolId?" is-active":"",l=s.toolId?" tool-trigger":"",i=`${s.toolId?`data-tool-id="${s.toolId}"`:""} data-item-id="${s.id}"`;return`
        <li>
          <button
            type="button"
            class="tool-panel-button${l}${o}"
            ${i}
          >
            ${s.label}
          </button>
        </li>
      `}).join("")||'<li class="tool-panel-empty">暂无</li>';return`
      <section class="tool-panel-group" data-tool-group="${e.id}">
        <button
          type="button"
          class="tool-panel-group-toggle"
          data-tool-group-toggle="${e.id}"
          aria-expanded="false"
        >
          <span class="tool-panel-group-title">${e.label}</span>
          <span class="tool-panel-group-icon" aria-hidden="true">▸</span>
        </button>
        <ul class="tool-panel-list" data-tool-group-panel="${e.id}" hidden>${a}</ul>
      </section>
    `}).join(""),ln=Fe.map(e=>`
      <option value="${e.id}">
        ${e.width} x ${e.height}
      </option>
    `).join(""),Ue=mt("world_map").flatMap(e=>e.items),cn=Ue.map(e=>{const t=Ge(e),a=t?`<img class="texture-picker-item-image" src="${t}" alt="${e.label}" loading="lazy" />`:'<span class="texture-picker-item-swatch" aria-hidden="true"></span>';return`
      <button
        type="button"
        class="texture-picker-item"
        data-texture-style-id="${e.id}"
        data-texture-label="${X(e.label)}"
      >
        <span class="texture-picker-item-thumb">${a}</span>
        <span class="texture-picker-item-name">${X(e.label)}</span>
      </button>
    `}).join(""),dn=Ue[0]?.label??"当前地图类型没有可用纹理",un=Ue[0]?.id??"";r.innerHTML=`
    <div class="app-shell">
      <header class="topbar">
        <div class="topbar-leading">
          ${T?'<div class="menu menu-system">macOS 系统菜单已接管</div>':`
            <div class="menu" role="menubar" aria-label="编辑器菜单">
              ${_e}
            </div>
          `}
          <div class="quick-toolbar" role="toolbar" aria-label="快速操作">
            ${an}
          </div>
        </div>
      </header>
      <main class="workspace">
        <aside class="tool-panel">
          <div class="tool-panel-content">
            <div class="tool-panel-header">
              <h2>工具</h2>
            </div>
            <div class="tool-panel-groups">${on}</div>
          </div>
          <button
            type="button"
            class="tool-panel-toggle tool-panel-toggle-expanded"
            aria-expanded="true"
            aria-label="折叠工具面板"
          >
            <span class="tool-panel-toggle-icon" aria-hidden="true">◂</span>
          </button>
          <button
            type="button"
            class="tool-panel-toggle tool-panel-toggle-collapsed"
            aria-expanded="false"
            aria-label="展开工具面板"
            hidden
          >
            <span class="tool-panel-toggle-icon" aria-hidden="true">▸</span>
          </button>
        </aside>
        <section class="canvas-panel">
          <div class="canvas-header">
            <strong>${V}</strong>
            <span>${k}</span>
            <span>${c?`${v} x ${h} 块`:"等待创建或打开地图"}</span>
            <span>${m==="darwin"?"macOS":m==="win32"?"Windows":m}</span>
            <span class="badge">${u}</span>
            ${Me}
          </div>
          <div class="canvas-workspace">
            <div class="canvas-stage">
              <div class="canvas-stage-viewport">
                ${c?`
                  <div
                    class="canvas-map-surface${n.debug.overlayMode==="transition"?" is-debug-transition":""}"
                    style="--map-columns: ${v}; --map-rows: ${h}; --map-background: ${we}; --map-cell-size: ${C}px; width: ${_}px; height: ${$}px;"
                  >
                    <div class="painted-tile-layer">
                      <canvas
                        class="painted-tile-canvas is-active"
                        data-buffer="a"
                        width="${_}"
                        height="${$}"
                      ></canvas>
                      <canvas
                        class="painted-tile-canvas"
                        data-buffer="b"
                        width="${_}"
                        height="${$}"
                      ></canvas>
                      <canvas
                        class="debug-mask-canvas${n.debug.overlayMode!=="off"?" is-active":""}${n.debug.overlayMode==="transition"?" is-mode-transition":" is-mode-mask"}"
                        width="${_}"
                        height="${$}"
                      ></canvas>
                    </div>
                    <div class="paint-hover-overlay" hidden></div>
                  </div>
                `:`
                  <div class="canvas-empty-state">
                    <strong>当前未进入地图编辑</strong>
                    <span>从“文件 / 新建地图”开始，或打开一个已有地图。</span>
                  </div>
                `}
              </div>
              <div class="canvas-stage-caption">
                ${c?`
                  <span>1 pixel = 1 个样式块</span>
                  <span>${v} x ${h} 块画布</span>
                `:`
                  <span>Canvas 当前不加载任何地图块</span>
                `}
              </div>
            </div>
            <aside class="selection-side" hidden>
              <div class="mini-map-card">
                <div class="mini-map-frame">
                  <canvas class="mini-map-canvas" width="${te}" height="${te}"></canvas>
                  <div class="mini-map-viewport-rect"></div>
                </div>
              </div>
              <div class="selection-browser">
                <div class="selection-browser-header">
                  <h3>样式选择</h3>
                  <button
                    type="button"
                    class="selection-browser-close"
                    aria-label="关闭样式选择界面"
                    title="关闭"
                  >
                    X
                  </button>
                </div>
                <div class="selection-browser-body"></div>
              </div>
            </aside>
          </div>
        </section>
      </main>
      <footer class="bottom-panels">
        <section class="panel">
          <h2>资源</h2>
          <p>资源浏览占位区</p>
        </section>
        <section class="panel">
          <h2>图层</h2>
          <p>核心层：${g.coreLayers.length}</p>
          <p>插件层：${g.pluginLayers.length}</p>
        </section>
        <section class="panel">
          <h2>检查器</h2>
          <div class="debug-inspector" data-debug-inspector>
            <p class="debug-inspector-empty">将鼠标移动到 tile 上查看混合调试信息</p>
          </div>
        </section>
      </footer>
      <div class="modal-backdrop" hidden>
        <div
          class="modal-card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-map-dialog-title"
        >
          <div class="modal-card-header">
            <h2 id="new-map-dialog-title">新建地图</h2>
            <button
              type="button"
              class="modal-close"
              aria-label="关闭新建地图对话框"
              title="关闭"
            >
              X
            </button>
          </div>
          <form class="new-map-form">
            <label class="form-field">
              <span>地图名字</span>
              <input
                type="text"
                name="displayName"
                value="新世界地图"
                maxlength="80"
                required
              />
            </label>
            <label class="form-field">
              <span>地图类型</span>
              <select name="kind">
                ${tn.map(e=>`
                  <option value="${e.value}" ${e.value==="world_map"?"selected":""}>
                    ${e.label}
                  </option>
                `).join("")}
              </select>
            </label>
            <label class="form-field">
              <span>画布大小</span>
              <select name="canvasSize">
                ${ln}
              </select>
            </label>
            <div class="form-field">
              <span>默认地形纹理</span>
              <input type="hidden" name="defaultSurfaceStyleId" value="${un}" />
              <div class="texture-picker">
                <button
                  type="button"
                  class="texture-picker-trigger"
                  aria-expanded="false"
                >
                  <span class="texture-picker-trigger-label">${X(dn)}</span>
                  <span class="texture-picker-trigger-icon" aria-hidden="true">▾</span>
                </button>
                <div class="texture-picker-dropdown" hidden>
                  <div class="texture-picker-list">
                    ${cn||'<div class="texture-picker-empty">当前地图类型没有可用纹理</div>'}
                  </div>
                </div>
              </div>
            </div>
            <p class="form-hint">每一个 pixel 代表样式中的一个块。</p>
            <div class="modal-actions">
              <button type="button" class="secondary-button modal-cancel">取消</button>
              <button type="submit" class="primary-button">创建地图</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;let K;const ue=(e,t)=>{for(const a of Array.from(r.querySelectorAll(".quick-tool-button.tool-trigger")))a.classList.toggle("is-active",a.dataset.canvasMode===n.canvasView.interactionMode);for(const a of Array.from(r.querySelectorAll(".tool-panel-button"))){const s=a.dataset.itemId,o=!!t&&s===t;a.classList.toggle("is-active",o)}},Je=r.querySelector(".canvas-workspace"),L=r.querySelector(".canvas-stage-viewport"),H=r.querySelector(".canvas-map-surface"),Q=Array.from(r.querySelectorAll(".painted-tile-canvas")),q=r.querySelector(".debug-mask-canvas"),j=r.querySelector(".paint-hover-overlay"),Qe=r.querySelector(".selection-side"),fn=r.querySelector(".selection-browser"),et=r.querySelector(".selection-browser-header h3"),xe=r.querySelector(".selection-browser-body"),pn=r.querySelector(".selection-browser-close"),tt=r.querySelector(".mini-map-frame"),Z=r.querySelector(".mini-map-canvas"),G=r.querySelector(".mini-map-viewport-rect"),nt=r.querySelector("[data-debug-inspector]"),fe=r.querySelector(".modal-backdrop"),gn=r.querySelector(".modal-close"),mn=r.querySelector(".modal-cancel"),vt=r.querySelector(".new-map-form"),pe=r.querySelector('select[name="kind"]'),se=r.querySelector('input[name="displayName"]'),ge=r.querySelector('input[name="defaultSurfaceStyleId"]'),Le=r.querySelector(".texture-picker-trigger"),De=r.querySelector(".texture-picker-trigger-label"),at=r.querySelector(".texture-picker-dropdown"),Ae=r.querySelector(".texture-picker-list"),E=()=>n.document;Z&&(n.renderCache.miniMapDirty=!0),Q.length>0&&(n.renderCache.baseMapDirty=!0);let st=!1,rt=!1;const wt=e=>mt(e).flatMap(t=>t.items),hn=()=>{const e=ge?.value??"";for(const t of Array.from(r.querySelectorAll(".texture-picker-item")))t.classList.toggle("is-active",t.dataset.textureStyleId===e)},Se=e=>{!Le||!at||(Le.setAttribute("aria-expanded",e?"true":"false"),at.hidden=!e)},Mt=(e,t)=>{ge&&(ge.value=e),De&&(De.textContent=t),hn()},_t=e=>{if(!Ae)return;const t=wt(e);if(t.length===0){Ae.innerHTML='<div class="texture-picker-empty">当前地图类型没有可用纹理</div>',ge&&(ge.value=""),De&&(De.textContent="当前地图类型没有可用纹理");return}Ae.innerHTML=t.map(o=>{const l=Ge(o),i=l?`<img class="texture-picker-item-image" src="${l}" alt="${o.label}" loading="lazy" />`:'<span class="texture-picker-item-swatch" aria-hidden="true"></span>';return`
        <button
          type="button"
          class="texture-picker-item"
          data-texture-style-id="${o.id}"
          data-texture-label="${X(o.label)}"
        >
          <span class="texture-picker-item-thumb">${i}</span>
          <span class="texture-picker-item-name">${X(o.label)}</span>
        </button>
      `}).join("");const a=ge?.value??"",s=t.find(o=>o.id===a)??t[0];Mt(s.id,s.label)},xt=()=>{for(const e of Array.from(r.querySelectorAll(".selection-tile")))e.classList.toggle("is-active",e.dataset.styleId===(n.selectedStyleId??""))},ot=(e,t)=>{const a=E();if(!H||!a)return null;const s=H.getBoundingClientRect();if(e<s.left||e>=s.right||t<s.top||t>=s.bottom)return null;const o=Math.floor((e-s.left)/s.width*a.meta.canvas.width),l=Math.floor((t-s.top)/s.height*a.meta.canvas.height);return o<0||l<0||o>=a.meta.canvas.width||l>=a.meta.canvas.height?null:{x:o,y:l}},it=()=>{const e=E();if(!Z||!e)return null;const t=Z.width,a=Z.height,s=e.meta.canvas.width/e.meta.canvas.height;if(s>=1){const i=t,f=i/s;return{left:0,top:(a-f)/2,width:i,height:f}}const o=a,l=o*s;return{left:(t-l)/2,top:0,width:l,height:o}},yn=()=>{if(!Z)return;const e=E();if(!e){n.renderCache.lastMiniMapDocument=null,n.renderCache.miniMapDirty=!1;return}if(!n.renderCache.miniMapDirty&&n.renderCache.lastMiniMapDocument===e)return;const t=Z.getContext("2d");if(!t)return;t.clearRect(0,0,Z.width,Z.height),t.fillStyle="#f6f2ea",t.fillRect(0,0,Z.width,Z.height);const a=it();if(!a)return;t.fillStyle="#ffffff",t.fillRect(a.left,a.top,a.width,a.height);const s=a.width/e.meta.canvas.width,o=a.height/e.meta.canvas.height,l=ne(e).data.tiles;for(const i of l){if(!i.styleId)continue;const f=de.get(i.styleId);if(!f)continue;const p=a.left+i.x*s,x=a.top+i.y*o,y=Math.max(1,s),w=Math.max(1,o),S=Re(i.x,i.y,f);if(t.fillStyle=f.thumbnail.background??be(f),t.fillRect(p,x,y,w),!S?.renderSource)continue;const b=Ut(S.renderSource,()=>{n.renderCache.miniMapDirty=!0,n.renderCache.baseMapDirty=!0,U(),ee()});!b||!b.complete||b.naturalWidth===0||b.naturalHeight===0||(t.save(),t.translate(p+y/2,x+w/2),S.mirrored&&t.scale(-1,1),t.rotate(S.rotationDeg*Math.PI/180),t.drawImage(b,-y/2,-w/2,y,w),t.restore())}t.strokeStyle="#cfd8d5",t.lineWidth=1,t.strokeRect(a.left+.5,a.top+.5,a.width-1,a.height-1),n.renderCache.lastMiniMapDocument=e,n.renderCache.miniMapDirty=!1},ee=()=>{st||(st=!0,requestAnimationFrame(()=>{st=!1,Ln(),Oe()}))},U=()=>{rt||(rt=!0,requestAnimationFrame(()=>{rt=!1,yn()}))},bn=e=>Q.find(t=>t.dataset.buffer===e),Ee=()=>{for(const e of Q)e.classList.toggle("is-active",e.dataset.buffer===n.renderCache.activeBaseMapBuffer)};Ee();const lt=()=>{const e=E();if(!G||!L||!e){G&&(G.hidden=!0);return}const t=it();if(!t){G.hidden=!0;return}const a=z(n),s=e.meta.canvas.width*a,o=e.meta.canvas.height*a,l=Math.min(s,L.clientWidth),i=Math.min(o,L.clientHeight),f=Math.max(0,Math.min(s-l,-n.canvasView.offsetX)),p=Math.max(0,Math.min(o-i,-n.canvasView.offsetY));G.hidden=!1,G.style.left=`${(t.left+f/s*t.width)/te*100}%`,G.style.top=`${(t.top+p/o*t.height)/te*100}%`,G.style.width=`${l/s*(t.width/te)*100}%`,G.style.height=`${i/o*(t.height/te)*100}%`},St=(e,t)=>{!L||!E()||(n.canvasView.offsetX=L.clientWidth/2-e,n.canvasView.offsetY=L.clientHeight/2-t,me(),oe())},kt=(e,t)=>{const a=E();if(!tt||!a)return null;const s=tt.getBoundingClientRect(),o=(e-s.left)/s.width*te,l=(t-s.top)/s.height*te,i=it();if(!i)return null;const f=Math.min(i.left+i.width,Math.max(i.left,o)),p=Math.min(i.top+i.height,Math.max(i.top,l)),x=(f-i.left)/i.width,y=(p-i.top)/i.height;return{x:x*a.meta.canvas.width*z(n),y:y*a.meta.canvas.height*z(n)}},ct=()=>!!E()&&(n.activeToolId==="terrain"||K==="terrain")&&n.canvasView.interactionMode==="select"&&!!n.selectedStyleId,Be=()=>{j&&(j.hidden=!0),n.debug.hoveredTile=null,Ce()},dt=(e,t)=>{if(!j)return;j.hidden=!1;const a=z(n);j.style.left=`${e*a}px`,j.style.top=`${t*a}px`,j.style.width=`${a}px`,j.style.height=`${a}px`,n.debug.hoveredTile={x:e,y:t},Ce()},W=document.createElement("canvas"),O=W.getContext("2d"),Y=document.createElement("canvas"),N=Y.getContext("2d");document.createElement("canvas").getContext("2d");const re=(e,t)=>`${e},${t}`,Ct=(e,t,a=0,s=0)=>{const o=Math.max(Math.abs(a),Math.abs(s))*e;return Math.max(2,Math.ceil(t/2+o)+$e*2)},Ve=e=>{const t=ne(e);return{tileByKey:new Map(t.data.tiles.map(a=>[re(a.x,a.y),a])),transitionMaskByKey:new Map(t.data.transitionMasks.map(a=>[re(a.x,a.y),a]))}},ke=e=>Math.max(0,Math.min(1,e)),Tt=(e,t,a)=>{if(e===t)return a<e?0:1;const s=ke((a-e)/(t-e));return s*s*(3-2*s)},Pe=(e,t,a)=>{const s=Math.sin(e*127.1+t*311.7+a*.013)*43758.5453123;return s-Math.floor(s)},vn=(e,t,a)=>{const s=Math.floor(e),o=Math.floor(t),l=s+1,i=o+1,f=e-s,p=t-o,x=f*f*(3-2*f),y=p*p*(3-2*p),w=Pe(s,o,a),S=Pe(l,o,a),b=Pe(s,i,a),A=Pe(l,i,a),M=w+(S-w)*x,D=b+(A-b)*x;return M+(D-M)*y},ut=(e,t,a)=>{let s=.6,o=1,l=0,i=0;for(let f=0;f<3;f+=1)l+=vn(e*o,t*o,a+f*101)*s,i+=s,s*=.5,o*=2.1;return i===0?.5:l/i},wn=(e,t,a)=>{switch(e){case"edge_left":return 1-t;case"edge_right":return t;case"edge_top":return 1-a;case"edge_bottom":return a;case"corner_top_left":return(1-t)*(1-a);case"corner_top_right":return t*(1-a);case"corner_bottom_left":return(1-t)*a;case"corner_bottom_right":return t*a}},Mn=(e,t,a,s,o)=>{const l=e.sourceTile.x-s+.5,i=e.sourceTile.y-o+.5,f=Math.hypot(t-l,a-i),x=e.maskKind.startsWith("corner_")?1.95:1.75;return ke(1-f/x)},It=(e,t,a,s)=>{const o=s.x-a.x,l=s.y-a.y,i=o*o+l*l;if(i===0)return Math.hypot(e-a.x,t-a.y);const f=ke(((e-a.x)*o+(t-a.y)*l)/i),p=a.x+f*o,x=a.y+f*l;return Math.hypot(e-p,t-x)},R=(e,t)=>Math.abs(e-t)<1e-6,_n=(e,t,a)=>{let s=!1;for(let o=0,l=a.length-1;o<a.length;l=o,o+=1){const i=a[o],f=a[l];if(It(e,t,f,i)<1e-6)return!0;i.y>t!=f.y>t&&e<(f.x-i.x)*(t-i.y)/(f.y-i.y||Number.EPSILON)+i.x&&(s=!s)}return s},$t=(e,t)=>{switch(t){case"left":return R(e.x,0);case"right":return R(e.x,1);case"top":return R(e.y,0);case"bottom":return R(e.y,1)}},xn=(e,t,a)=>({edge_left:["left"],edge_right:["right"],edge_top:["top"],edge_bottom:["bottom"],corner_top_left:["top","left"],corner_top_right:["top","right"],corner_bottom_left:["bottom","left"],corner_bottom_right:["bottom","right"]})[e].some(o=>$t(t,o)&&$t(a,o)),Sn=(e,t,a)=>{switch(e){case"edge_left":return R(t,0);case"edge_right":return R(t,1);case"edge_top":return R(a,0);case"edge_bottom":return R(a,1);case"corner_top_left":return R(t,0)||R(a,0);case"corner_top_right":return R(t,1)||R(a,0);case"corner_bottom_left":return R(t,0)||R(a,1);case"corner_bottom_right":return R(t,1)||R(a,1)}},Lt=(e,t,a,s)=>{if(e.points.length<3)return 1;if(!_n(t,a,e.points))return 0;let o=Number.POSITIVE_INFINITY;for(let i=0;i<e.points.length;i+=1){const f=e.points[i],p=e.points[(i+1)%e.points.length];xn(e.maskKind,f,p)||(o=Math.min(o,It(t,a,f,p)))}if(o===Number.POSITIVE_INFINITY)return 1;const l=Math.max(.04,s);return Tt(0,l,o)},Dt=(e,t,a,s,o,l,i=0,f=0,p=t,x=t)=>{const y=e.createImageData(p,x),w=y.data,S=yt(s),b=Math.max(1.8,t/9);for(let A=0;A<x;A+=1)for(let M=0;M<p;M+=1){const D=t<=1?.5:(M-i)/(t-1),B=t<=1?.5:(A-f)/(t-1),I=ut(M/b,A/b,S+17),he=ut(M/b,A/b,S+53),ie=D+(I-.5)*.24,le=B+(he-.5)*.24;let ye=0;for(const J of a){const Yn=wn(J.maskKind,D,B),Xn=Mn(J,ie,le,o,l),Fn=ke(Xn*.82+Yn*.38),jn=ut(M/Math.max(1.2,t/7),A/Math.max(1.2,t/7),S+yt(`${J.maskKind}:${J.sourceTile.x},${J.sourceTile.y}`)),gt=Math.max(.08,Math.min(.95,J.featherWidth)),Zn=Math.max(0,1-gt),Gn=(jn-.5)*.34,Un=Lt(J,D,B,gt*.28),Jn=(Sn(J.maskKind,D,B)&&Lt(J,D,B,gt*.28)>0?1:0)||Tt(Zn,1,ke(Fn+Gn))*Un;ye=Math.max(ye,Jn)}const ce=(A*p+M)*4;w[ce]=0,w[ce+1]=0,w[ce+2]=0,w[ce+3]=Math.round(ye*255)}e.putImageData(y,0,0)},kn=(e,t,a,s,o,l,i,f)=>s?.renderSource?[e,t,a.id,s.renderSource,s.rotationDeg,s.mirrored?"m1":"m0",o?"bg1":"bg0",l,i,f,a.thumbnail.background??""].join("|"):null,At=(e,t,a,s,o)=>{const l=o?.fillBackground??!0,i=o?.overdrawMultiplier??1,f=o?.sourceTileOffsetX??0,p=o?.sourceTileOffsetY??0,x=s?.renderSource;if(!x)return null;const y=kn(e,t,a,s,l,i,f,p);if(!y)return null;const w=Xe.get(y);if(w)return w;const S=Ut(x,()=>{Xe.clear(),n.renderCache.baseMapDirty=!0,n.renderCache.miniMapDirty=!0,ee(),U()});if(!S||!S.complete||S.naturalWidth===0||S.naturalHeight===0)return null;const b=e*ht*i,A=e+t*2,M=document.createElement("canvas");M.width=A,M.height=A;const D=M.getContext("2d");return D?(D.imageSmoothingEnabled=!1,l&&(D.fillStyle=a.thumbnail.background??be(a),D.fillRect(t,t,e,e)),D.save(),D.translate(t+(f+.5)*e,t+(p+.5)*e),s.mirrored&&D.scale(-1,1),D.rotate(s.rotationDeg*Math.PI/180),D.drawImage(S,-e/2-b/2,-e/2-b/2,e+b,e+b),D.restore(),Xe.set(y,M),M):null},Cn=(e,t,a,s,o,l)=>{const i=l?.fillBackground,f=l?.overdrawMultiplier,p=At(t,a,s,o,{fillBackground:i,overdrawMultiplier:f,sourceTileOffsetX:l?.sourceTileOffsetX??0,sourceTileOffsetY:l?.sourceTileOffsetY??0});p&&e.drawImage(p,0,0)},Tn=(e,t,a,s,o,l,i,f)=>{const y=s-t,w=o-a,S=z(n),b=t*S,A=a*S,M=S,D=M*ht*1,B=Ct(M,D,y,w),I=M+B*2;if(!O){e.save(),e.fillStyle=l.thumbnail.background??be(l),e.fillRect(b,A,M,M),e.restore();return}(W.width!==I||W.height!==I)&&(W.width=I,W.height=I);const he=At(M,B,l,i,{fillBackground:!0,overdrawMultiplier:1,sourceTileOffsetX:y,sourceTileOffsetY:w});if(!he){e.fillStyle=l.thumbnail.background??be(l),e.fillRect(b,A,M,M);return}e.drawImage(he,B,B,M,M,b,A,M,M)},Et=(e,t,a,s)=>{const o=z(n),l=t*o,i=a*o,f=o,p=s.tileByKey.get(re(t,a));if(e.clearRect(l,i,f,f),s.transitionMaskByKey.get(re(t,a)),p?.styleId){const x=de.get(p.styleId);if(x){const y=Re(t,a,x);Tn(e,t,a,t,a,x,y)}}},Bt=(e,t,a,s,o)=>{const l=z(n),i=t*l,f=a*l,p=l,x=s.transitionMaskByKey.get(re(t,a));if(!x?.regions.length||!O||!N)return;const y=new Map;for(const w of x.regions){const S=y.get(w.styleId)??[];S.push(w),y.set(w.styleId,S)}for(const[w,S]of y){const b=de.get(w);if(!b)continue;const A=[...S].sort((ie,le)=>{const ye=Math.abs(ie.sourceTile.x-t)+Math.abs(ie.sourceTile.y-a),ce=Math.abs(le.sourceTile.x-t)+Math.abs(le.sourceTile.y-a);return ye!==ce?ye-ce:ie.sourceTile.y!==le.sourceTile.y?ie.sourceTile.y-le.sourceTile.y:ie.sourceTile.x-le.sourceTile.x})[0]?.sourceTile;if(!A)continue;const M=2.2,D=p*ht*M,B=Ct(p,D),I=p+B*2;(W.width!==I||W.height!==I)&&(W.width=I,W.height=I),(Y.width!==I||Y.height!==I)&&(Y.width=I,Y.height=I);const he=Re(A.x,A.y,b);O.clearRect(0,0,I,I),O.globalAlpha=1,O.globalCompositeOperation="source-over",O.imageSmoothingEnabled=!1,Cn(O,p,B,b,he,{fillBackground:!1,overdrawMultiplier:M}),N.clearRect(0,0,I,I),N.globalAlpha=1,N.globalCompositeOperation="source-over",Dt(N,p,S,`${t},${a}:${w}`,t,a,B,B,I,I),O.save(),O.globalCompositeOperation="destination-in",O.drawImage(Y,0,0),O.restore(),o?.debugTint&&(O.save(),O.globalCompositeOperation="source-in",O.fillStyle=b.thumbnail.borderColor??b.thumbnail.background??be(b),O.fillRect(0,0,I,I),O.restore()),o?.clipToTargetTile?e.drawImage(W,B,B,p,p,i,f,p,p):e.drawImage(W,i-B,f-B,I,I)}},In=()=>{const e=E(),t=z(n);return!!e&&!n.renderCache.baseMapDirty&&n.renderCache.lastRenderedDocument===e&&n.renderCache.lastRenderedDisplayedCellSize===t&&Q.length>0&&Q.every(a=>a.width===e.meta.canvas.width*t&&a.height===e.meta.canvas.height*t)},$n=e=>{const t=E();if(!t||!In()||ne(t).data.transitionMasks.length>0)return!1;const a=Ve(t);for(const s of Q){const o=s.getContext("2d");if(!o)return!1;o.imageSmoothingEnabled=!1;for(const l of e)Et(o,l.x,l.y,a)}return Ee(),!0},Ln=()=>{const e=E();if(!e||Q.length===0)return;const t=z(n);if(!n.renderCache.baseMapDirty&&n.renderCache.lastRenderedDocument===e&&n.renderCache.lastRenderedDisplayedCellSize===t){Ee();return}const a=n.renderCache.activeBaseMapBuffer==="a"?"b":"a",s=bn(a)??Q[0],o=s.getContext("2d");if(!o)return;const l=e.meta.canvas.width*t,i=e.meta.canvas.height*t;s.width!==l&&(s.width=l),s.height!==i&&(s.height=i),o.clearRect(0,0,s.width,s.height),o.imageSmoothingEnabled=!1;const f=Ve(e);for(const p of ne(e).data.tiles)Et(o,p.x,p.y,f);for(const p of ne(e).data.tiles)Bt(o,p.x,p.y,f);n.renderCache.activeBaseMapBuffer=s.dataset.buffer==="b"?"b":"a",n.renderCache.lastRenderedDocument=e,n.renderCache.lastRenderedDisplayedCellSize=t,n.renderCache.baseMapDirty=!1,Ee(),Oe()},Oe=()=>{if(!q)return;if(q.classList.toggle("is-active",n.debug.overlayMode!=="off"),q.classList.toggle("is-mode-mask",n.debug.overlayMode==="mask"),q.classList.toggle("is-mode-transition",n.debug.overlayMode==="transition"),n.debug.overlayMode==="off"){q.getContext("2d")?.clearRect(0,0,q.width,q.height);return}const e=E();if(!e||!N)return;const t=z(n),a=e.meta.canvas.width*t,s=e.meta.canvas.height*t;q.width!==a&&(q.width=a),q.height!==s&&(q.height=s);const o=q.getContext("2d");if(!o)return;o.clearRect(0,0,q.width,q.height);const l=Ve(e);if(n.debug.overlayMode==="transition"){o.imageSmoothingEnabled=!1;for(const i of ne(e).data.tiles)Bt(o,i.x,i.y,l,{debugTint:!0,clipToTargetTile:!0});return}for(const i of l.transitionMaskByKey.values()){const f=new Map;for(const w of i.regions){const S=f.get(w.styleId)??[];S.push(w),f.set(w.styleId,S)}const p=i.x*t,x=i.y*t,y=t;(Y.width!==y||Y.height!==y)&&(Y.width=y,Y.height=y);for(const[w,S]of f){const b=de.get(w);N.clearRect(0,0,y,y),Dt(N,y,S,`${i.x},${i.y}:${w}`,i.x,i.y),b&&(N.save(),N.globalCompositeOperation="source-in",N.fillStyle=b.thumbnail.borderColor??b.thumbnail.background??be(b),N.fillRect(0,0,y,y),N.restore()),o.globalAlpha=.55,o.drawImage(Y,p,x),o.globalAlpha=1}}},Ce=()=>{if(!nt)return;const e=E(),t=n.debug.hoveredTile;if(!e||!t){nt.innerHTML='<p class="debug-inspector-empty">将鼠标移动到 tile 上查看混合调试信息</p>';return}const a=Ve(e),s=a.tileByKey.get(re(t.x,t.y)),o=a.transitionMaskByKey.get(re(t.x,t.y)),l=o?o.regions.map(i=>`<li><code>${X(i.styleId)}</code> · ${X(i.maskKind)} · source (${i.sourceTile.x}, ${i.sourceTile.y}) · feather ${i.featherWidth.toFixed(2)}</li>`).join(""):"";nt.innerHTML=`
      <p><strong>Overlay Mode</strong> ${X(Zt[n.debug.overlayMode])}</p>
      <p><strong>Tile</strong> (${t.x}, ${t.y})</p>
      <p><strong>Base Style</strong> ${X(s?.styleId??"(none)")}</p>
      <p><strong>Transition Regions</strong> ${o?.regions.length??0}</p>
      <p><strong>Boundary Signature</strong> <code>${X(o?.boundarySignature??"(none)")}</code></p>
      ${l?`<ul class="debug-inspector-list">${l}</ul>`:'<p class="debug-inspector-empty">当前 tile 没有 transition mask</p>'}
    `};function Dn(e,t){return`${e},${t}`}function Re(e,t,a,s=!1){const o=Dn(e,t),l=n.paintedTileRenderVariantByTileKey[o],i=a.renderSources?.filter(Boolean)??[];if(!s&&l&&(i.length===0||!l.renderSource||i.includes(l.renderSource)))return l;const f=qa(a),p={rotationDeg:Ya(),mirrored:Math.random()>=.5};return f&&(p.renderSource=f),n.paintedTileRenderVariantByTileKey[o]=p,p}const Vt=(e,t)=>{const a=E();if(!a||!n.selectedStyleId||!ct())return!1;const s=ot(e,t);if(!s)return!1;const o=Va(a,s.x,s.y,n.selectedStyleId);if(n.document=o.document,o.changedTiles.length===0)return dt(s.x,s.y),!1;const l=de.get(n.selectedStyleId);return l?(Re(s.x,s.y,l,!0),$n(o.changedTiles)||(n.renderCache.baseMapDirty=!0,ee())):(n.renderCache.baseMapDirty=!0,ee()),n.renderCache.miniMapDirty=!0,dt(s.x,s.y),!0},An=()=>{if(!c)return{width:0,height:0};const e=z(n);return{width:E().meta.canvas.width*e,height:E().meta.canvas.height*e}},me=()=>{if(!L||!E())return;const e=L.clientWidth,t=L.clientHeight,a=An(),s=a.width<=e?(e-a.width)/2:e-a.width-$e,o=a.height<=t?(t-a.height)/2:t-a.height-$e,l=a.width<=e?(e-a.width)/2:$e,i=a.height<=t?(t-a.height)/2:$e;n.canvasView.offsetX=Math.min(l,Math.max(s,n.canvasView.offsetX)),n.canvasView.offsetY=Math.min(i,Math.max(o,n.canvasView.offsetY))},oe=()=>{const e=E();if(!H||!L||!e)return;const t=z(n);H.style.setProperty("--map-cell-size",`${t}px`),H.style.width=`${e.meta.canvas.width*t}px`,H.style.height=`${e.meta.canvas.height*t}px`,H.style.transform=`translate(${n.canvasView.offsetX}px, ${n.canvasView.offsetY}px)`,H.style.transformOrigin="top left",H.dataset.interactionMode=n.canvasView.interactionMode,H.classList.toggle("is-grid-hidden",!n.canvasView.showGrid),L.classList.toggle("is-grid-hidden",!n.canvasView.showGrid),L.classList.toggle("is-pan-mode",n.canvasView.interactionMode==="pan"),lt()},En=()=>{const e=E();if(!e)return;const t=L?.clientWidth??0,a=L?.clientHeight??0,s=t>0&&a>0?Math.min((t-48)/e.meta.canvas.width,(a-48)/e.meta.canvas.height):n.canvasView.baseCellSize;n.canvasView.zoom=Gt(n,Xa(s)/n.canvasView.baseCellSize),n.canvasView.offsetX=0,n.canvasView.offsetY=0,me(),oe(),ee(),U(),n.canvasView.needsReset=!1},qe=e=>{if(!L||!E())return;const t=n.canvasView.zoom,a=z(n),s=Fa(a,e),o=Gt(n,s/n.canvasView.baseCellSize);if(o===t)return;const l=L.clientWidth/2,i=L.clientHeight/2,f=(l-n.canvasView.offsetX)/a,p=(i-n.canvasView.offsetY)/a;n.canvasView.zoom=o,n.canvasView.offsetX=l-f*s,n.canvasView.offsetY=i-p*s,me(),oe(),ee(),U()},Bn=()=>{fe&&(_t(pe?.value??"world_map"),Se(!1),fe.hidden=!1,se?.focus(),se?.select())},ze=()=>{fe&&(fe.hidden=!0)},Vn=()=>{!pe||!se||(se.value==="新世界地图"||se.value==="新场景地图"||!se.value.trim())&&(se.value=pe.value==="scene_map"?"新场景地图":"新世界地图")},He=e=>{if(!Je||!Qe||!fn||!xe||!et)return;if(!e){Je.classList.remove("has-selection-browser"),Qe.hidden=!0,et.textContent="样式选择",xe.innerHTML="",lt();return}const t=sn[e]??[];if(et.textContent=rn[e]??"样式选择",t.length===0)xe.innerHTML="";else{const a=t.flatMap(s=>s.items);xe.innerHTML=`
        <div class="selection-grid">
          ${a.map(s=>{const l=[`--tile-border: ${s.thumbnail.borderColor??"#d6ddd8"};`],i=n.selectedStyleId===s.id?" is-active":"",f=Ge(s),p=f?`
                <img
                  class="selection-tile-image"
                  src="${f}"
                  alt="${s.label}"
                  loading="lazy"
                />
              `:'<span class="selection-tile-swatch" aria-hidden="true"></span>';return s.thumbnail.background&&l.push(`--tile-background: ${s.thumbnail.background};`),`
              <button
                type="button"
                class="selection-tile${i}"
                data-style-id="${s.id}"
                data-label="${s.label}"
                aria-label="${s.label}"
                style="${l.join(" ")}"
              >
                ${p}
              </button>
            `}).join("")}
        </div>
      `}Je.classList.add("has-selection-browser"),Qe.hidden=!1,xt(),requestAnimationFrame(()=>{U(),lt()})};c&&n.canvasView.needsReset?requestAnimationFrame(()=>{En(),ee(),U()}):requestAnimationFrame(c?()=>{me(),oe(),ee(),U()}:()=>{U()});for(const e of Array.from(r.querySelectorAll(".tool-panel-button")))e.addEventListener("click",()=>{const t=e.dataset.toolId,a=e.dataset.itemId;if(t){if(!c)return;n.activeToolId=t,K=a,ue(t,K),He(a);return}if(a){if(!c)return;K=a,ue(n.activeToolId,K),He(a)}});for(const e of Array.from(r.querySelectorAll(".quick-tool-button.tool-trigger")))e.addEventListener("click",()=>{const t=e.dataset.canvasMode;t&&(!c&&t==="pan"||(n.canvasView.interactionMode=t,t==="select"&&K!=="terrain"&&n.activeToolId!=="terrain"&&(n.activeToolId="select",K=void 0,He(void 0)),t==="pan"&&Be(),ue(n.activeToolId,K)))});for(const e of Array.from(r.querySelectorAll(".tool-panel-group-toggle")))e.addEventListener("click",()=>{const t=e.dataset.toolGroupToggle;if(!t)return;const a=r.querySelector(`[data-tool-group-panel="${t}"]`),s=e.querySelector(".tool-panel-group-icon"),l=!(e.getAttribute("aria-expanded")==="true");e.setAttribute("aria-expanded",l?"true":"false"),a&&(a.hidden=!l),s&&(s.textContent=l?"▾":"▸")});for(const e of Array.from(r.querySelectorAll(".quick-action-trigger")))e.addEventListener("click",()=>{const t=e.dataset.actionId;if(t==="grid"){n.canvasView.showGrid=!n.canvasView.showGrid,e.classList.toggle("is-active",n.canvasView.showGrid),e.setAttribute("aria-pressed",String(n.canvasView.showGrid)),oe();return}if(t==="zoom_in"){if(!c)return;qe("in");return}if(t==="zoom_out"){if(!c)return;qe("out");return}ue(n.activeToolId,K)});pn?.addEventListener("click",()=>{K=void 0,ue(n.activeToolId,void 0),He(void 0),Be()}),xe?.addEventListener("click",e=>{const t=e.target;if(!(t instanceof Element))return;const a=t.closest(".selection-tile");if(!a)return;const s=a.dataset.styleId;s&&(n.selectedStyleId=s,n.activeToolId="terrain",K="terrain",n.canvasView.interactionMode="select",xt(),ue(n.activeToolId,K))});const Ne=()=>{for(const e of Array.from(r.querySelectorAll(".menu-button")))e.setAttribute("aria-expanded","false");for(const e of Array.from(r.querySelectorAll(".menu-dropdown")))e.hidden=!0};for(const e of Array.from(r.querySelectorAll(".menu-button")))e.addEventListener("click",t=>{t.stopPropagation();const a=e.dataset.menuId;if(!a)return;const s=r.querySelector(`[data-menu-dropdown="${a}"]`),o=e.getAttribute("aria-expanded")==="true";Ne(),!o&&s&&(e.setAttribute("aria-expanded","true"),s.hidden=!1)});for(const e of Array.from(r.querySelectorAll(".menu-dropdown-item")))e.addEventListener("click",()=>{const t=e.dataset.overlayMode;if(t){n.debug.overlayMode=t,Oe(),Ce(),d?.(),Ne();return}e.dataset.menuEntry==="新建地图"&&Bn(),Ne()});const Pt=r.querySelector(".workspace"),Ke=r.querySelector(".tool-panel-toggle-expanded"),We=r.querySelector(".tool-panel-toggle-collapsed"),Ot=e=>{!Pt||!Ke||!We||(Pt.classList.toggle("is-tools-collapsed",e),Ke.hidden=e,We.hidden=!e,Ke.setAttribute("aria-expanded",e?"false":"true"),We.setAttribute("aria-expanded",e?"false":"true"))};Ke?.addEventListener("click",()=>{Ot(!0)}),We?.addEventListener("click",()=>{Ot(!1)}),pe?.addEventListener("change",Vn),pe?.addEventListener("change",()=>{_t(pe.value??"world_map"),Se(!1)}),Le?.addEventListener("click",e=>{e.stopPropagation();const t=Le.getAttribute("aria-expanded")==="true";Se(!t)}),Ae?.addEventListener("click",e=>{e.stopPropagation();const t=e.target;if(!(t instanceof Element))return;const a=t.closest(".texture-picker-item");if(!a)return;const s=a.dataset.textureStyleId,o=a.dataset.textureLabel;!s||!o||(Mt(s,o),Se(!1))}),gn?.addEventListener("click",ze),mn?.addEventListener("click",ze),fe?.addEventListener("click",e=>{e.target===fe&&ze()}),at?.addEventListener("click",e=>{e.stopPropagation()}),vt?.addEventListener("submit",e=>{e.preventDefault();const t=new FormData(vt),a=t.get("kind")??"world_map",s=t.get("displayName")?.trim()||"新地图",o=t.get("canvasSize")??Fe[0].id,l=t.get("defaultSurfaceStyleId")?.trim()||"",i=Fe.find(y=>y.id===o)??Fe[0],f=wt(a)[0]?.id??"",p=l||f;let x=Oa({id:`${a}_${Date.now()}`,kind:a,displayName:s,canvas:{width:i.width,height:i.height,backgroundColor:"#ffffff"},grid:{enabled:!0,cellWidth:1,cellHeight:1}});p&&(x=Pa(x,i.width,i.height,p)),n.document=x,n.activeToolId="select",n.selectedStyleId=null,n.paintedTileRenderVariantByTileKey={},Xe.clear(),n.canvasView.interactionMode="select",n.canvasView.zoom=1,n.canvasView.offsetX=0,n.canvasView.offsetY=0,n.canvasView.baseCellSize=16,n.canvasView.needsReset=!0,n.renderCache.baseMapDirty=!0,n.renderCache.miniMapDirty=!0,n.renderCache.lastRenderedDocument=null,n.renderCache.lastMiniMapDocument=null,ze(),d?.()});let ft=!1,Te=!1,Ie=null,Rt=0,qt=0,zt=0,Ht=0;const Pn=(e,t)=>{ft=!0,Rt=e,qt=t,zt=n.canvasView.offsetX,Ht=n.canvasView.offsetY,L?.classList.add("is-dragging")},On=(e,t)=>{ft&&(n.canvasView.offsetX=zt+(e-Rt),n.canvasView.offsetY=Ht+(t-qt),me(),oe())},Rn=(e,t)=>{if(!L||!c)return!1;const a=L.getBoundingClientRect();if(e<a.left||e>a.right||t<a.top||t>a.bottom)return!1;let s=0,o=0;if(e-a.left<=je?s=Ze:a.right-e<=je&&(s=-Ze),t-a.top<=je?o=Ze:a.bottom-t<=je&&(o=-Ze),s===0&&o===0)return!1;const l=n.canvasView.offsetX,i=n.canvasView.offsetY;return n.canvasView.offsetX+=s,n.canvasView.offsetY+=o,me(),l===n.canvasView.offsetX&&i===n.canvasView.offsetY?!1:(oe(),!0)},qn=()=>{ft=!1,L?.classList.remove("is-dragging")};let pt=!1;const zn=(e,t)=>{pt=!0;const a=kt(e,t);a&&St(a.x,a.y)},Hn=(e,t)=>{if(!pt)return;const a=kt(e,t);a&&St(a.x,a.y)},Nn=()=>{pt=!1},Kn=()=>{Te=!0,Ie=null},Wn=()=>{Te=!1,Ie=null,U()},Nt=(e,t)=>{const a=ot(e,t);if(!a){Be();return}if(n.debug.hoveredTile={x:a.x,y:a.y},Ce(),!ct()){j&&(j.hidden=!0);return}if(Te&&Rn(e,t),dt(a.x,a.y),!Te||!n.selectedStyleId)return;const s=`${a.x},${a.y},${n.selectedStyleId}`;s!==Ie&&Vt(e,t)&&(Ie=s)};L?.addEventListener("mousedown",e=>{c&&(n.canvasView.interactionMode==="pan"||e.button===1)&&(e.preventDefault(),Pn(e.clientX,e.clientY))}),tt?.addEventListener("mousedown",e=>{e.button!==0||!c||(e.preventDefault(),zn(e.clientX,e.clientY))}),H?.addEventListener("mousemove",e=>{Nt(e.clientX,e.clientY)}),H?.addEventListener("mouseleave",()=>{Be()}),H?.addEventListener("mousedown",e=>{if(!(e.button!==0||!c||!n.selectedStyleId||!ct())&&(e.preventDefault(),Kn(),Vt(e.clientX,e.clientY))){const t=ot(e.clientX,e.clientY);t&&(Ie=`${t.x},${t.y},${n.selectedStyleId}`)}}),L?.addEventListener("wheel",e=>{!c||!e.ctrlKey||(e.preventDefault(),e.deltaY<0?qe("in"):qe("out"))},{passive:!1});const P=r.ownerDocument;P.__myverseCanvasMouseMoveHandler&&P.removeEventListener("mousemove",P.__myverseCanvasMouseMoveHandler),P.__myverseCanvasMouseUpHandler&&P.removeEventListener("mouseup",P.__myverseCanvasMouseUpHandler),P.__myverseCanvasMouseMoveHandler=(e=>{On(e.clientX,e.clientY),Hn(e.clientX,e.clientY),Te&&Nt(e.clientX,e.clientY)}),P.__myverseCanvasMouseUpHandler=(()=>{qn(),Nn(),Wn()}),P.addEventListener("mousemove",P.__myverseCanvasMouseMoveHandler),P.addEventListener("mouseup",P.__myverseCanvasMouseUpHandler),P.__myverseCloseMenusHandler&&P.removeEventListener("click",P.__myverseCloseMenusHandler),P.__myverseCloseMenusHandler=(e=>{e.target?.closest(".texture-picker")||(Se(!1),Ne())}),P.addEventListener("click",P.__myverseCloseMenusHandler),Ce(),Oe()}const Za={document:null,activeToolId:"select",selectedStyleId:null,paintedTileRenderVariantByTileKey:{},renderCache:{baseMapDirty:!0,miniMapDirty:!0,lastRenderedDocument:null,lastRenderedDisplayedCellSize:0,lastMiniMapDocument:null,activeBaseMapBuffer:"a"},debug:{overlayMode:"off",hoveredTile:null},canvasView:{interactionMode:"select",showGrid:!0,zoom:1,offsetX:0,offsetY:0,baseCellSize:16,needsReset:!0}},Ga=document.getElementById("app");function nn(){ja(Ga,Za,nn)}nn();
