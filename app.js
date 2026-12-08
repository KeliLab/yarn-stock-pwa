const $ = id => document.getElementById(id);
const APP_VERSION = "0.2.0";
const DB_KEY = "yarn-stock-items-v1";
let yarns = [];
let currentPhoto = "";
let deferredPrompt = null;
const amountLabels = {full:"未使用",mostly:"ほぼ満量",half:"半分程度",little:"少量",empty:"使い切り"};
const COLOR_FAMILIES = [
  {id:"red",label:"赤系",swatch:"#c45656"},
  {id:"pink",label:"ピンク系",swatch:"#e59aaf"},
  {id:"orange",label:"オレンジ系",swatch:"#e08a4f"},
  {id:"yellow",label:"黄系",swatch:"#e3c15a"},
  {id:"green",label:"緑系",swatch:"#6f9160"},
  {id:"blue",label:"青系",swatch:"#6a90b8"},
  {id:"purple",label:"紫系",swatch:"#9a7eb0"},
  {id:"brown",label:"茶系",swatch:"#8b6548"},
  {id:"beige",label:"ベージュ系",swatch:"#d2bea3"},
  {id:"natural",label:"生成り",swatch:"#efe6d4"},
  {id:"gray",label:"グレー系",swatch:"#9b9b96"},
  {id:"black",label:"黒系",swatch:"#3c3c3a"},
  {id:"white",label:"白系",swatch:"#f7f5f1"},
  {id:"multi",label:"多色",swatch:"linear-gradient(135deg,#c45656,#e3c15a,#6a90b8)"}
];
let familyFilter = "all";
const FAMILY_WORDS = [
  ["multi","ミックス"],["multi","マルチカラー"],["multi","マルチ"],["multi","段染め"],["multi","段染"],["multi","かすり"],["multi","カスリ"],["multi","レインボー"],["multi","グラデーション"],["multi","スペースダイ"],["multi","mix"],["multi","rainbow"],
  ["natural","生成り"],["natural","きなり"],["natural","エクリュ"],["natural","ecru"],["natural","ナチュラル"],["natural","natural"],
  ["pink","ローズピンク"],["pink","コーラルピンク"],["pink","ピンク"],["pink","ローズ"],["pink","桜色"],["pink","さくら"],["pink","サーモン"],["pink","ピーチ"],["pink","コーラル"],["pink","pink"],["pink","rose"],["pink","salmon"],["pink","coral"],["pink","peach"],
  ["orange","アプリコット"],["orange","オレンジ"],["orange","橙色"],["orange","だいだい"],["orange","apricot"],["orange","orange"],
  ["purple","ラベンダー"],["purple","ライラック"],["purple","バイオレット"],["purple","パープル"],["purple","ぶどう"],["purple","葡萄"],["purple","藤色"],["purple","紫"],["purple","lavender"],["purple","lilac"],["purple","violet"],["purple","purple"],
  ["brown","チョコレート"],["brown","コーヒー"],["brown","キャメル"],["brown","ブラウン"],["brown","モカ"],["brown","チョコ"],["brown","茶色"],["brown","茶"],["brown","chocolate"],["brown","coffee"],["brown","camel"],["brown","mocha"],["brown","brown"],
  ["beige","サンドベージュ"],["beige","ベージュ"],["beige","アイボリー"],["beige","クリーム"],["beige","オーツ"],["beige","beige"],["beige","ivory"],["beige","cream"],["beige","sand"],["beige","oat"],
  ["green","エメラルドグリーン"],["green","青緑"],["green","オリーブ"],["green","カーキ"],["green","ビリジアン"],["green","抹茶"],["green","ミント"],["green","若草"],["green","グリーン"],["green","緑"],["green","emerald"],["green","olive"],["green","khaki"],["green","mint"],["green","green"],
  ["blue","ターコイズブルー"],["blue","ネイビー"],["blue","インディゴ"],["blue","サックス"],["blue","セルリアン"],["blue","ターコイズ"],["blue","シアン"],["blue","デニム"],["blue","水色"],["blue","藍色"],["blue","紺"],["blue","藍"],["blue","青"],["blue","ブルー"],["blue","navy"],["blue","indigo"],["blue","sax"],["blue","turquoise"],["blue","cyan"],["blue","denim"],["blue","aqua"],["blue","blue"],
  ["yellow","マスタード"],["yellow","レモンイエロー"],["yellow","ゴールド"],["yellow","金色"],["yellow","レモン"],["yellow","からし"],["yellow","山吹色"],["yellow","山吹"],["yellow","黄土"],["yellow","黄色"],["yellow","黄"],["yellow","mustard"],["yellow","lemon"],["yellow","gold"],["yellow","yellow"],
  ["red","ワインレッド"],["red","ボルドー"],["red","スカーレット"],["red","クリムゾン"],["red","カーマイン"],["red","深紅"],["red","真紅"],["red","エンジ"],["red","レッド"],["red","赤"],["red","朱"],["red","wine"],["red","bordeaux"],["red","scarlet"],["red","crimson"],["red","red"],
  ["gray","チャコールグレー"],["gray","チャコール"],["gray","アッシュ"],["gray","シルバー"],["gray","グレー"],["gray","グレイ"],["gray","灰色"],["gray","銀"],["gray","charcoal"],["gray","silver"],["gray","gray"],["gray","grey"],["gray","ash"],
  ["black","ブラック"],["black","漆黒"],["black","黒"],["black","墨"],["black","black"],
  ["white","オフホワイト"],["white","ホワイト"],["white","白"],["white","スノー"],["white","white"],["white","snow"]
].sort((a,b)=>b[1].length-a[1].length);
function inferFamily(text){
  let s=String(text||"").toLowerCase().replace(/\s+/g,"");
  if(!s)return "";
  const hits=[];
  for(const [id,word] of FAMILY_WORDS){
    const w=word.toLowerCase();
    if(!s.includes(w))continue;
    hits.push(id);
    s=s.split(w).join("");
  }
  const unique=[...new Set(hits)];
  if(unique.length>1)return "multi";
  return unique[0]||"";
}
function applyInferredFamily(){
  const id=inferFamily($("colorName").value)||inferFamily($("colorCode").value);
  if(id)$("colorFamily").value=id;
}
const familyById = id => COLOR_FAMILIES.find(f => f.id === id);
const familyOrder = id => { const i = COLOR_FAMILIES.findIndex(f => f.id === id); return i < 0 ? 999 : i };
function familyMark(id){
  const f = familyById(id);
  return f ? `<span class="meta-family"><i class="swatch" style="background:${f.swatch}"></i>${escapeHtml(f.label)}</span>` : "";
}
const statusClass = a => a === "full" ? "unused" : a === "empty" ? "empty" : "partial";
const statusLabel = a => a === "full" ? "未使用" : a === "empty" ? "使い切り" : "使いかけ";
function load(){try{yarns=JSON.parse(localStorage.getItem(DB_KEY)||"[]")}catch{yarns=[]}}
function save(){localStorage.setItem(DB_KEY,JSON.stringify(yarns));render()}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderFamilyFilters(){
  const unset = yarns.filter(y => !y.colorFamily).length;
  const chip = (id, label, swatch, count) => {
    const active = familyFilter === id;
    const dot = swatch ? `<i class="swatch" style="background:${swatch}"></i>` : "";
    const num = id === "all" ? "" : `<span class="count">${count}</span>`;
    const empty = id !== "all" && count === 0 ? " is-empty" : "";
    return `<button type="button" class="family-chip${active ? " active" : ""}${empty}" data-family="${id}" aria-pressed="${active}">${dot}${escapeHtml(label)}${num}</button>`;
  };
  const chips = [chip("all", "すべて", "", yarns.length)];
  COLOR_FAMILIES.forEach(f => chips.push(chip(f.id, f.label, f.swatch, yarns.filter(y => y.colorFamily === f.id).length)));
  if (unset && unset < yarns.length) chips.push(chip("unset", "未設定", "", unset));
  $("familyFilters").innerHTML = chips.join("");
  $("familyBar").hidden = !yarns.length;
}
function render(){
  renderFamilyFilters();
  const q=$("searchInput").value.trim().toLowerCase(), f=$("statusFilter").value, sort=$("sortSelect").value;
  let list=yarns.filter(y=>{
    const hay=[y.brand,y.product,y.colorName,y.colorCode,y.material,y.location,y.lot,familyById(y.colorFamily)?.label].join(" ").toLowerCase();
    const familyOk=familyFilter==="all"||(familyFilter==="unset"?!y.colorFamily:y.colorFamily===familyFilter);
    return (!q||hay.includes(q))&&(f==="all"||statusClass(y.amount)===f)&&familyOk;
  });
  list.sort((a,b)=>{
    if(sort==="name") return (a.product||"").localeCompare(b.product||"","ja");
    if(sort==="color") return (a.colorName||"").localeCompare(b.colorName||"","ja");
    if(sort==="family") return familyOrder(a.colorFamily)-familyOrder(b.colorFamily)||(a.colorName||"").localeCompare(b.colorName||"","ja");
    return (b.created||0)-(a.created||0);
  });
  $("statKinds").textContent=yarns.length;
  $("statFull").textContent=yarns.filter(y=>y.amount==="full").reduce((n,y)=>n+(Number(y.quantity)||0),0);
  $("statPartial").textContent=yarns.filter(y=>!["full","empty"].includes(y.amount)).length;
  const notes=[];
  if(familyFilter==="unset") notes.push("色系統未設定");
  else if(familyFilter!=="all") notes.push(familyById(familyFilter)?.label||"");
  if(q||f!=="all") notes.push("絞り込み中");
  $("resultCount").textContent=`${list.length} 件${notes.length?`（${notes.join("・")}）`:""}`;
  $("yarnGrid").innerHTML=list.map(y=>`<article class="yarn-card" data-id="${y.id}">
    <div class="yarn-photo">${y.photo?`<img src="${y.photo}" alt="">`:`<span class="yarn-placeholder">🧶</span>`}<span class="status ${statusClass(y.amount)}">${statusLabel(y.amount)}</span></div>
    <div class="card-body"><div class="card-brand">${escapeHtml(y.brand||"メーカー未登録")}</div><h3 class="card-title">${escapeHtml(y.product||"名前のない毛糸")}</h3>
    <div class="card-meta">${familyMark(y.colorFamily)}<span>${escapeHtml(y.colorName||"色未登録")}</span>${y.colorCode?`<span>色番 ${escapeHtml(y.colorCode)}</span>`:""}${y.material?`<span>${escapeHtml(y.material)}</span>`:""}</div>
    <div class="card-bottom"><span>${escapeHtml(y.location||"保管場所未登録")}</span><strong>${Number(y.quantity)||0} 玉</strong></div></div></article>`).join("");
  $("emptyState").style.display=yarns.length?"none":"block";
  $("yarnGrid").style.display=list.length?"grid":"none";
  if(yarns.length&&list.length===0){$("yarnGrid").innerHTML='<div class="no-results">条件に合う毛糸がありません。</div>'; $("yarnGrid").style.display="block"}
}
function openForm(y=null){
  $("yarnForm").reset(); currentPhoto=y?.photo||""; $("yarnId").value=y?.id||"";
  $("dialogTitle").textContent=y?"毛糸を編集":"毛糸を追加";
  ["brand","product","colorName","colorFamily","colorCode","lot","material","weight","grams","quantity","amount","location","purchaseDate","memo"].forEach(k=>$(k).value=y?.[k]??({quantity:1,amount:"full"}[k]??""));
  if(!$("colorFamily").value)applyInferredFamily();
  updatePhotoPreview(); $("yarnDialog").showModal();
}
function updatePhotoPreview(){$("photoPreview").innerHTML=currentPhoto?`<img src="${currentPhoto}" alt="選択した写真">`:"<span>＋</span><small>写真を追加</small>"}
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2300)}
$("addBtn").onclick=()=>openForm(); $("emptyAddBtn").onclick=()=>openForm();
$("closeDialog").onclick=$("cancelBtn").onclick=()=>$("yarnDialog").close();
$("searchInput").oninput=render; $("statusFilter").onchange=render; $("sortSelect").onchange=render;
$("familyFilters").onclick=e=>{const btn=e.target.closest("[data-family]");if(!btn)return;familyFilter=btn.dataset.family;render()};
$("colorName").oninput=$("colorCode").oninput=applyInferredFamily;
$("photoInput").onchange=async e=>{const file=e.target.files[0];if(!file)return;if(file.size>8*1024*1024){toast("写真は8MB以下にしてください");return}currentPhoto=await resizeImage(file);updatePhotoPreview()};
$("removePhotoBtn").onclick=()=>{currentPhoto="";$("photoInput").value="";updatePhotoPreview()};
function resizeImage(file){return new Promise((resolve,reject)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const max=1100,scale=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);resolve(c.toDataURL("image/jpeg",.78))};img.onerror=reject;img.src=url})}
$("yarnForm").onsubmit=e=>{e.preventDefault();const id=$("yarnId").value||crypto.randomUUID();const item={id,photo:currentPhoto,created:yarns.find(y=>y.id===id)?.created||Date.now()};["brand","product","colorName","colorFamily","colorCode","lot","material","weight","grams","quantity","amount","location","purchaseDate","memo"].forEach(k=>item[k]=$(k).value);item.quantity=Math.max(0,Number(item.quantity)||0);item.grams=item.grams?Number(item.grams):"";const i=yarns.findIndex(y=>y.id===id);if(i>=0)yarns[i]=item;else yarns.unshift(item);save();$("yarnDialog").close();toast(i>=0?"毛糸を更新しました":"毛糸を登録しました")};
$("yarnGrid").onclick=e=>{const card=e.target.closest(".yarn-card");if(card)showDetail(card.dataset.id)};
function showDetail(id){const y=yarns.find(x=>x.id===id);if(!y)return;$("detailContent").innerHTML=`<div class="detail-wrap">
<button class="close" style="float:right" onclick="document.getElementById('detailDialog').close()">×</button>
${y.photo?`<img class="detail-photo" src="${y.photo}" alt="">`:'<div class="detail-photo" style="display:grid;place-items:center;font-size:70px">🧶</div>'}
<div class="detail-brand">${escapeHtml(y.brand||"メーカー未登録")}</div><h2 class="detail-title">${escapeHtml(y.product||"名前のない毛糸")}</h2><div class="detail-brand">${familyMark(y.colorFamily)}${familyById(y.colorFamily)?" · ":""}${escapeHtml(y.colorName||"色未登録")} ${y.colorCode?"・ 色番 "+escapeHtml(y.colorCode):""}</div>
<div class="detail-info">${detailCell("色系統",familyById(y.colorFamily)?.label)}${detailCell("状態",amountLabels[y.amount])}${detailCell("所有数",`${y.quantity} 玉`)}${detailCell("素材",y.material)}${detailCell("太さ",y.weight)}${detailCell("ロット番号",y.lot)}${detailCell("保管場所",y.location)}${detailCell("1玉の重量",y.grams?`${y.grams} g`:"")}${detailCell("購入日",y.purchaseDate)}</div>
${y.memo?`<p class="detail-memo">${escapeHtml(y.memo)}</p>`:""}
<div class="detail-actions"><button class="danger" id="deleteYarn">削除</button><span></span><button id="editYarn">編集する</button></div></div>`;
$("detailDialog").showModal();$("editYarn").onclick=()=>{$("detailDialog").close();openForm(y)};$("deleteYarn").onclick=()=>{if(confirm("この毛糸の登録を削除しますか？")){yarns=yarns.filter(x=>x.id!==id);save();$("detailDialog").close();toast("削除しました")}}}
function detailCell(k,v){return `<div><small>${k}</small><strong>${escapeHtml(v||"未登録")}</strong></div>`}
$("exportBtn").onclick=()=>{const blob=new Blob([JSON.stringify({app:"Yarn Stock",version:1,appVersion:APP_VERSION,exportedAt:new Date().toISOString(),items:yarns},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`yarn-stock-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(a.href);toast("バックアップを書き出しました")};
$("importBtn").onclick=()=>$("importFile").click();
$("importFile").onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());const items=Array.isArray(data)?data:data.items;if(!Array.isArray(items))throw Error();if(confirm(`${items.length}件のデータを読み込みます。現在の登録内容は置き換わります。よろしいですか？`)){yarns=items;save();toast("データを読み込みました")}}catch{toast("読み込めるバックアップファイルではありません")}e.target.value=""};
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;$("installBtn").hidden=false});
$("installBtn").onclick=async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;$("installBtn").hidden=true};
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
function initColorFamilies(){$("colorFamily").innerHTML='<option value="">選択しない</option>'+COLOR_FAMILIES.map(f=>`<option value="${f.id}">${escapeHtml(f.label)}</option>`).join("")}
initColorFamilies();
load();render();
