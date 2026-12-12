/* 【模擬版】虛擬主控／副控遙控器 + 球門環
   產生與實體計分器（DL-XL01 接收器）完全相同格式的 16 byte 封包（含 CRC16），
   經由計分板自己的 hwFeed() 解析，所以「封包解析、CRC、斷線補分、倒數、計時對時」都走真實路徑。
   硬體行為依據：交接_計分板_20261208.md、原廠軟體分析、現場影片（IMG_9480）。
   ※ 凡是沒有實機確認過的行為，面板上有標「假設」，可在面板內切換。 */
(function(){
  if(typeof hwFeed !== 'function'){ console.warn('[sim] 找不到 hwFeed，模擬遙控器未啟動'); return; }

  /* ── 阻止自動連線真實序列埠 ── */
  try{ _hwManual = true; }catch(e){}

  /* ── 模擬器內部「硬體」狀態 ── */
  const H = {
    st: 0x0a,            // 0a 待機/結束  0b 開賽倒數  0c 進行中  0d 暫停
    rem: 180,            // 剩餘秒（硬體顯示）
    remF: 180,           // 內部精確剩餘秒
    cd: 0,               // 開賽倒數剩餘（真實秒）
    r: 0, b: 0,          // 紅分 b6、藍分 b9
    rv: 0, bv: 0,        // 違規累計（0~255）
    link: true,          // 接收器（USB）是否連著
    dur: 180,            // 比賽時間（秒）
    speed: 1,            // 硬體時鐘加速（只加速時間，方便測試）
    rc: 0, bc: 0,        // 5 格違規燈的計數（紅 b10、藍 b7）：數到 5 會短暫顯示 5，隨即歸零
    pkts: 0
  };
  const pos = { r:{x:0}, b:{x:0} };

  function crc16(bytes){ let c=0xffff; for(const b of bytes){ c^=b; for(let i=0;i<8;i++) c=(c&1)?(c>>1)^0xa001:c>>1; } return c; }
  function frame(overrides){
    const o = Object.assign({}, overrides||{});
    const st = o.st!==undefined ? o.st : H.st, rem = o.rem!==undefined ? o.rem : H.rem;
    const rScore = o.r!==undefined ? o.r : H.r, bScore = o.b!==undefined ? o.b : H.b;
    const rv = o.rv!==undefined ? o.rv : H.rv, bv = o.bv!==undefined ? o.bv : H.bv;
    // 欄位：b6 紅分｜b7 違規計數(藍)｜b8 違規累計｜b9 藍分｜b10 違規計數(紅)｜b11 違規累計
    // 實機確認（2026-12-11）：藍隊違規＝b7（5 格燈）、b8（累計）；紅隊違規＝b10（5 格燈）、b11（累計）
    const bc = o.bc!==undefined ? o.bc : H.bc, rc = o.rc!==undefined ? o.rc : H.rc;
    const b = [0xfe,0xef,0x0b, st, (rem>>8)&255, rem&255, rScore&255, bc&255, bv&255, bScore&255, rc&255, rv&255, 0,0, 0xef,0xfe];
    const c = crc16(b.slice(3,12)); b[12]=c>>8; b[13]=c&255;
    return b;
  }
  function send(bytes){
    if(!H.link) return;
    H.pkts++;
    try{ hwFeed(bytes); }catch(e){ console.error('[sim] hwFeed 錯誤', e); }
  }
  function sendNow(){ send(frame()); }

  /* ── 球門環（示意）：計分時亮該隊顏色 2.5 秒，其餘白色 ── */
  const ring = { r:{c:'#fff',t:0}, b:{c:'#fff',t:0} };
  function flashRing(team, color){ const x = ring[team]; x.c = color; clearTimeout(x.t); x.t = setTimeout(()=>{ x.c='#fff'; draw(); }, 2500); draw(); }

  /* ── 按鍵動作 ── */
  const log = [];
  function note(msg){ log.unshift(new Date().toLocaleTimeString('zh-TW',{hour12:false})+'  '+msg); log.length = Math.min(log.length, 6); drawLog(); }
  const inPlay = ()=> H.st===0x0c || H.st===0x0d;
  function score(team){
    if(!inPlay()){ note((team==='r'?'紅':'藍')+'得分：未開賽，硬體不理會'); return; }
    H[team] = (H[team]+1)&255; flashRing(team, team==='r'?'#ff2d2d':'#2d6bff'); sendNow();
    note((team==='r'?'紅':'藍')+'隊 得分 → '+H[team]);
  }
  function minus(team){ // 藍鍵「扣分」：該隊分數 −1；0 分時硬體完全不送訊號
    if(!inPlay()){ note('扣分：未開賽，硬體不理會'); return; }
    if(H[team]===0){ note((team==='r'?'紅':'藍')+'隊分數已是 0，按扣分不會送任何訊號（硬體限制）'); return; }
    H[team]--; sendNow(); note((team==='r'?'紅':'藍')+'隊 扣分 → '+H[team]);
  }
  function viol(team, long){
    if(!inPlay()){ note('違規鍵：待機中，硬體不理會'); return; }
    const k = team==='r'?'rv':'bv', c = team==='r'?'rc':'bc', nm = team==='r'?'紅':'藍';
    if(long){ H[k]=0; H[c]=0; sendNow(); note(nm+'隊 長按違規 → 累計與 5 格燈歸零'); return; }
    H[k] = (H[k]+1)&255; H[c]++;
    sendNow();
    note(nm+'隊 攻擊違規 → 累計 '+H[k]+'（分數不受影響）');
    if(H[c]>=5){ setTimeout(()=>{ H[c]=0; sendNow(); }, 150); }   // 實測：5 格燈到 5 之後馬上歸零，累計不變
  }
  function startCountdown(){
    H.r=H.b=H.rv=H.bv=H.rc=H.bc=0; H.rem=H.dur; H.remF=H.dur; H.cd=3; H.st=0x0b; fired.clear(); sendNow(); note('開賽倒數 3 秒（分數、違規歸零；實機此時剩餘秒＝整場時間）');
  }
  function stopMatch(){ if(H.st===0x0a) return; H.st=0x0a; sendNow(); note('終止（結束）'); }
  /* 白鍵（主控小圓鈕）：長按＝開始（待機時）或終止（比賽中／暫停中）；短按＝暫停／繼續 */
  function whiteClick(){
    if(H.st===0x0c){ H.st=0x0d; sendNow(); note('暫停'); }
    else if(H.st===0x0d){ H.st=0x0c; sendNow(); note('繼續'); }
    else if(H.st===0x0a) note('待機中：請「長按」白鍵開始比賽');
    else note('倒數中，忽略');
  }
  function whiteLong(){
    if(H.st===0x0a) startCountdown();
    else if(H.st===0x0c||H.st===0x0d) stopMatch();
    else note('倒數中，忽略');
  }

  /* ── 硬體時鐘：每 100 ms 推進一次；每 200 ms 送一次封包（約 5 Hz） ── */
  let tickN = 0;
  setInterval(()=>{
    tickN++;
    if(H.st===0x0b){
      H.cd -= 0.1;
      if(H.cd<=0){ H.st=0x0c; H.rem=H.dur; H.remF=H.dur; sendNow(); note('開賽！'); }
      else H.rem = H.dur;   // 實機：倒數期間剩餘秒維持整場時間
    } else if(H.st===0x0c){
      H.remF -= 0.1*H.speed; H.rem = Math.max(1,Math.ceil(H.remF));
      if(H.remF<=0){ H.rem=0; H.st=0x0a; sendNow(); note('時間到：實機直接送待機（剩餘 0，分數保留）'); }   // 實測：最後一筆進行中是剩餘 1，下一筆直接待機
      else runScript();
    }
    if(tickN%2===0) sendNow();
    if(tickN%5===0) draw();
  },100);

  /* ── 自動示範劇本（依「已進行秒數」觸發，單位為硬體時間） ── */
  const fired = new Set();
  let scriptOn = false;
  const SCRIPT = [ [8,'score','r'], [15,'score','b'], [22,'score','r'], [30,'viol','b'], [38,'score','b'], [45,'minus','r'], [52,'score','r'],
                   [60,'pause'], [66,'resume'], [75,'drop',4], [90,'score','b'], [110,'score','r'], [125,'viol','r'], [150,'score','b'] ];
  function runScript(){
    if(!scriptOn) return;
    const el = H.dur - H.remF;
    SCRIPT.forEach((s,i)=>{
      if(fired.has(i) || el < s[0]) return;
      fired.add(i);
      if(s[1]==='score') score(s[2]); else if(s[1]==='minus') minus(s[2]); else if(s[1]==='viol') viol(s[2]);
      else if(s[1]==='pause'){ if(H.st===0x0c) whiteClick(); }
      else if(s[1]==='resume'){ if(H.st===0x0d) whiteClick(); }
      else if(s[1]==='drop') dropLink(s[2]);
    });
  }
  function dropLink(sec){ setLink(false); note('模擬 USB 斷線 '+sec+' 秒（期間遙控器仍可按）'); setTimeout(()=>setLink(true), sec*1000); }
  function setLink(on){
    if(H.link===on) return; H.link=on;
    if(on){ try{ _hwBuf=[]; hwRestorePrev(); setHwOn(true); hwUi('ok'); }catch(e){} note('接收器重新連線'); sendNow(); }
    else { try{ setHwOn(false); hwUi('lost'); }catch(e){} }
    draw();
  }

  /* ── 面板 ── */
  const css = `
  #simPanel{position:fixed;z-index:2147482000;right:12px;bottom:12px;width:560px;max-width:96vw;background:#10152a;color:#e8ecf8;border:2px solid #b91c1c;border-radius:14px;font:13px/1.35 system-ui,"Noto Sans TC",sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.7);user-select:none}
  #simPanel.min .body{display:none}
  #simPanel .hd{display:flex;align-items:center;gap:8px;padding:6px 10px;background:#b91c1c;border-radius:11px 11px 0 0;cursor:move;font-weight:800}
  #simPanel.min .hd{border-radius:11px}
  #simPanel .hd .sp{flex:1}
  #simPanel .hd button{background:rgba(255,255,255,.2);color:#fff;border:0;border-radius:6px;padding:2px 9px;cursor:pointer;font-weight:800}
  #simPanel .body{padding:10px;max-height:calc(100vh - 70px);overflow-y:auto}
  #simPanel .rems{display:flex;gap:16px;justify-content:center;align-items:flex-start}
  #simPanel .rc{position:relative;flex:none;width:170px;height:340px;border-radius:4px;overflow:visible;color:#222;
    background-color:#f0f1f1;
    background-image:radial-gradient(rgba(0,0,0,.09) 1px,transparent 1.3px),radial-gradient(rgba(255,255,255,.95) 1px,transparent 1.5px),linear-gradient(135deg,#fbfbfb,#e4e5e6);
    background-size:5px 5px,7px 7px,100% 100%;background-position:0 0,2px 3px,0 0;
    box-shadow:0 6px 14px rgba(0,0,0,.55),inset 0 0 0 1px rgba(0,0,0,.12),inset 0 -6px 10px rgba(0,0,0,.08)}
  #simPanel .tape{position:absolute;left:0;right:0;display:grid;place-items:center;text-align:center;color:#111;font-weight:900;
    font-family:"Kaiti TC","BiauKai","DFKai-SB","Noto Serif TC","Comic Sans MS",cursive;box-shadow:0 1px 2px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.55);letter-spacing:1px}
  #simPanel .tape.top{top:0;height:30px;font-size:18px;border-radius:4px 4px 0 0}
  #simPanel .tape.top.b{background:#93d9d1}  #simPanel .tape.top.r{background:#f7b9cb}
  #simPanel .tape.mid{top:204px;height:38px;font-size:17px;background:#93d9d1;line-height:1.1}
  #simPanel .tape.bot{height:58px;font-size:30px;border-radius:0 0 3px 3px}
  #simPanel .rc.main .tape.bot{top:242px;height:62px;background:#f7b9cb;height:62px}
  #simPanel .rc.sub .tape.bot{top:204px;background:#f6ee9a;height:100px}
  #simPanel .k{box-sizing:border-box;position:absolute;border-radius:50%;border:5px solid #8d9094;cursor:pointer;display:grid;place-items:center;color:#fff;
    background:radial-gradient(circle at 38% 30%,#4d4d4d 0,#1b1b1b 45%,#060606 100%);
    box-shadow:0 0 0 4px #0a0a0a,0 4px 6px rgba(0,0,0,.55),inset 0 2px 3px rgba(255,255,255,.25);transition:transform .05s,border-color .05s,box-shadow .05s}
  #simPanel .k:active,#simPanel .k.dn{transform:scale(.93);border-color:#fff;box-shadow:0 0 0 4px #0a0a0a,0 0 12px 3px rgba(255,255,255,.85),inset 0 2px 3px rgba(255,255,255,.4)}
  #simPanel .k small{position:absolute;background:#fff;border:2px solid #d9363e;color:#2347b8;font:800 13px/1.15 "Kaiti TC","BiauKai","DFKai-SB","Comic Sans MS",cursive;padding:1px 6px;border-radius:3px;white-space:nowrap;transform:rotate(-2deg);box-shadow:0 1px 2px rgba(0,0,0,.25);pointer-events:none}
  #simPanel .k.g{left:30px;top:56px;width:34px;height:34px}
  #simPanel .k.g small{left:50%;top:-27px;transform:translateX(-50%) rotate(-2deg)}
  #simPanel .k.bl{left:106px;top:56px;width:34px;height:34px}
  #simPanel .k.bl small{left:50%;top:-27px;transform:translateX(-50%) rotate(-2deg)}
  #simPanel .k.sc{left:60px;top:116px;width:50px;height:50px;border-width:7px}
  #simPanel .k.sc small{left:-40px;top:-26px}
  #simPanel .k.wh{left:74px;top:176px;width:22px;height:22px;border-width:4px}
  #simPanel .rings{display:flex;gap:10px;justify-content:center;margin:0 0 8px}
  #simPanel .ringbox{flex:1;text-align:center}
  #simPanel .ringbox .lbl{font-size:11px;opacity:.8}
  #simPanel .ring{margin:2px auto 0;width:150px;height:62px;border-radius:50%/50%;border:12px solid #fff;display:grid;place-items:center;background:#0b1020;transition:border-color .2s, box-shadow .2s}
  #simPanel .dig{background:#000;color:#ff2a3a;font:800 24px/1 ui-monospace,Menlo,monospace;padding:2px 7px;border:2px solid #333;border-radius:3px;letter-spacing:2px;text-shadow:0 0 6px #f00}
  #simPanel .row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}
  #simPanel .row button,#simPanel .row select,#simPanel .row input{font:inherit;padding:4px 9px;border-radius:7px;border:1px solid #3a4470;background:#1c2340;color:#e8ecf8;cursor:pointer}
  #simPanel .row input[type=number]{width:62px;cursor:text}
  #simPanel .row label{display:flex;gap:4px;align-items:center;cursor:pointer}
  #simPanel .st{margin-top:6px;padding:5px 8px;background:#0b1020;border-radius:7px;font:12px ui-monospace,Menlo,monospace;color:#9fb4ff;word-break:break-all}
  #simPanel .lg{margin-top:6px;font-size:11.5px;color:#aab3d6;min-height:5.4em;white-space:pre-line}
  #simPanel .hint{font-size:11px;color:#8a93b0;margin-top:4px}
  #simPanel button.dang{border-color:#b45309;color:#fbbf24}
  `;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);

  const el = document.createElement('div'); el.id = 'simPanel';
  function rem(team, name, tag){
    const main = name==='主控';
    return `<div class="rc ${main?'main':'sub'}" data-t="${team}">
      <div class="tape top ${team}">${team==='r'?'紅隊':'藍隊'}</div>
      <div class="k g" data-a="viol"><small>違規</small></div>
      <div class="k bl" data-a="minus"><small>扣分</small></div>
      <div class="k sc" data-a="score"><small>得分</small></div>
      <div class="k wh" data-a="white" title="${main?'短按：暫停／繼續；長按約 2 秒：開始（待機時）或終止（比賽中）':'副控小圓鈕：實機測試無任何功能（不送封包變化）'}"></div>
      ${main?'<div class="tape mid">開始．暫停．終止</div><div class="tape bot">主控</div>':'<div class="tape bot">副控</div>'}
    </div>`;
  }
  el.innerHTML = `
    <div class="hd"><span>🎮 模擬硬體遙控器</span><span class="sp"></span><span id="simLink" style="font-size:12px"></span><button id="simMin">－</button></div>
    <div class="body">
      <div class="rings">
        <div class="ringbox"><div class="lbl">藍隊球門環（示意）</div><div class="ring" id="ringB"><div class="dig" id="digB">00</div></div></div>
        <div class="ringbox"><div class="lbl">紅隊球門環（示意）</div><div class="ring" id="ringR"><div class="dig" id="digR">00</div></div></div>
      </div>
      <div class="rems">${rem('b','副控','副控')}${rem('r','主控','開始．暫停．終止　主控')}</div>
      <div class="hint">綠＝違規（長按約 2 秒＝累計歸零）｜藍＝扣分｜紅大鍵＝得分｜主控白色小圓鈕：長按約 2 秒＝開始（待機時）／終止（比賽中），短按＝暫停／繼續｜副控小圓鈕：無功能。快捷鍵：1 紅得分　2 藍得分　3 紅違規　4 藍違規　5 紅扣分　6 藍扣分　0 白鍵短按　9 白鍵長按</div>
      <div class="row">
        <label>時間(秒)<input type="number" id="simDur" min="10" max="600" value="${H.dur}"></label>
        <label>時鐘<select id="simSpd"><option value="1">×1</option><option value="2">×2</option><option value="5">×5</option></select></label>
        <button id="simScript">▶ 自動示範一場</button>
        <button id="simDrop" class="dang">USB 斷線 5 秒</button>
        <button id="simLinkBtn" class="dang">斷線／連線</button>
      </div>
      <div class="row">
        <button id="simNoise" class="dang">注入全 0 雜訊封包</button>
        <button id="simBadCrc" class="dang">注入 CRC 錯誤封包</button>
      </div>
      <div class="st" id="simSt"></div>
      <div class="lg" id="simLg"></div>
    </div>`;
  document.body.appendChild(el);

  /* 下方工具列加「🔧 訊號監看」按鈕（模擬版專用，原本要從計分紀錄視窗或 Ctrl+Shift+D 才開得到） */
  (function(){
    function addBtn(){
      if(document.getElementById('simMonBtn')) return true;
      const ref=[...document.querySelectorAll('button.sm-btn')].find(b=>(b.getAttribute('onclick')||'').includes('openOfflineModal'));
      if(!ref) return false;
      const b=document.createElement('button');
      b.className='sm-btn'; b.id='simMonBtn'; b.textContent='🔧 訊號監看';
      b.title='開啟計分器訊號監看（記錄每個封包的變化）';
      b.onclick=()=>{ if(typeof openHwMon==='function') openHwMon(); };
      ref.parentNode.insertBefore(b,ref);
      return true;
    }
    if(!addBtn()){ let n=0; const t=setInterval(()=>{ if(addBtn()||++n>40) clearInterval(t); },250); }
  })();

  /* 拖曳／縮小 */
  (function(){
    const hd = el.querySelector('.hd'); let d=null;
    try{ const p=JSON.parse(localStorage.getItem('sim_panel_pos')||'null'); if(p){ el.style.left=p.l+'px'; el.style.top=p.t+'px'; el.style.right='auto'; el.style.bottom='auto'; } if(localStorage.getItem('sim_panel_min')==='1') el.classList.add('min'); }catch(e){}
    hd.addEventListener('pointerdown',e=>{ if(e.target.tagName==='BUTTON') return; const r=el.getBoundingClientRect(); d={dx:e.clientX-r.left,dy:e.clientY-r.top}; hd.setPointerCapture(e.pointerId); });
    hd.addEventListener('pointermove',e=>{ if(!d) return; const l=Math.max(0,Math.min(innerWidth-80,e.clientX-d.dx)), t=Math.max(0,Math.min(innerHeight-40,e.clientY-d.dy)); el.style.left=l+'px'; el.style.top=t+'px'; el.style.right='auto'; el.style.bottom='auto'; });
    hd.addEventListener('pointerup',()=>{ if(d){ d=null; try{ localStorage.setItem('sim_panel_pos',JSON.stringify({l:parseInt(el.style.left),t:parseInt(el.style.top)})); }catch(e){} } });
    document.getElementById('simMin').onclick=()=>{ el.classList.toggle('min'); try{ localStorage.setItem('sim_panel_min',el.classList.contains('min')?'1':'0'); }catch(e){} };
  })();

  /* 按鍵：pointer 事件，支援按住 */
  el.querySelectorAll('.rc').forEach(rc=>{
    const team = rc.dataset.t;
    rc.querySelectorAll('.k').forEach(k=>{
      const a = k.dataset.a; let t0=0, timer=null, longDone=false;
      k.addEventListener('pointerdown',e=>{
        e.preventDefault(); k.setPointerCapture(e.pointerId); k.classList.add('dn'); t0=Date.now(); longDone=false;
        if(a==='viol'){ timer=setTimeout(()=>{ longDone=true; viol(team,true); },2000); }
        if(a==='white'){ if(team==='r') timer=setTimeout(()=>{ longDone=true; whiteLong(); },2000); }
      });
      const up=()=>{ k.classList.remove('dn'); if(timer){ clearTimeout(timer); timer=null; }
        if(!t0) return; t0=0; if(longDone) return;
        if(a==='score') score(team); else if(a==='minus') minus(team); else if(a==='viol') viol(team,false); else if(a==='white'){ if(team==='r') whiteClick(); else note('副控小圓鈕：實機沒有功能，硬體不理會'); } };
      k.addEventListener('pointerup',up); k.addEventListener('pointercancel',()=>{ k.classList.remove('dn'); clearTimeout(timer); t0=0; });
    });
  });
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||'')) return;
    const m={ '1':()=>score('r'),'2':()=>score('b'),'3':()=>viol('r',false),'4':()=>viol('b',false),'5':()=>minus('r'),'6':()=>minus('b'),'0':()=>whiteClick(),'9':()=>whiteLong() }[e.key];
    if(m){ e.preventDefault(); m(); }
  });
  document.getElementById('simDur').onchange=e=>{ if(H.st===0x0a){ H.dur=Math.max(10,Math.min(600,+e.target.value||180)); H.rem=H.remF=H.dur; draw(); } else { e.target.value=H.dur; note('比賽進行中不能改時間'); } };
  document.getElementById('simSpd').onchange=e=>{ H.speed=+e.target.value; note('硬體時鐘 ×'+H.speed); };
  document.getElementById('simScript').onclick=e=>{ scriptOn=!scriptOn; e.target.textContent=scriptOn?'■ 停止自動示範':'▶ 自動示範一場'; if(scriptOn && H.st===0x0a) startCountdown(); note(scriptOn?'自動示範開始（得分、扣分、違規、暫停、斷線都會出現）':'自動示範停止'); };
  document.getElementById('simDrop').onclick=()=>dropLink(5);
  document.getElementById('simLinkBtn').onclick=()=>setLink(!H.link);
  document.getElementById('simNoise').onclick=()=>{ send(frame({st:H.st,r:0,b:0,rv:0,bv:0,rc:0,bc:0})); note('已送出全 0 封包（網頁應忽略）'); };
  document.getElementById('simBadCrc').onclick=()=>{ const b=frame(); b[13]^=0xff; send(b); note('已送出 CRC 錯誤封包（網頁應丟棄）'); };

  const hex = b=>b.map(x=>x.toString(16).padStart(2,'0')).join(' ');
  const ST = {10:'待機',11:'開賽倒數',12:'進行中',13:'暫停'};
  function two(n){ return String(Math.min(99,n)).padStart(2,'0'); }
  function draw(){
    document.getElementById('digR').textContent = two(H.r);
    document.getElementById('digB').textContent = two(H.b);
    [['R','r'],['B','b']].forEach(([U,l])=>{ const rg=document.getElementById('ring'+U), c=ring[l].c; rg.style.borderColor=c; rg.style.boxShadow='0 0 22px '+(c==='#fff'?'rgba(255,255,255,.35)':c); });
    document.getElementById('simLink').textContent = H.link ? '● 接收器已連線' : '● 接收器斷線';
    document.getElementById('simLink').style.color = H.link ? '#86efac' : '#fca5a5';
    document.getElementById('simSt').textContent = '狀態 '+(ST[H.st]||H.st)+'｜剩餘 '+H.rem+' 秒｜紅 '+H.r+'（違規 '+H.rv+'）　藍 '+H.b+'（違規 '+H.bv+'）｜已送 '+H.pkts+' 包\n'+hex(frame());
  }
  function drawLog(){ document.getElementById('simLg').textContent = log.join('\n'); }
  draw(); drawLog();

  /* 進入「已連線」畫面狀態（隱藏得分按鈕、顯示計分器已連線），與真實計分器連上後相同 */
  setTimeout(()=>{ try{ _hwBuf=[]; hwRestorePrev(); setHwOn(true); hwUi('ok'); }catch(e){} note('模擬接收器已連線，可以開始按遙控器'); },400);

  /* 給自動化測試用 */
  window.__simHW = { H, score, minus, viol, whiteClick, whiteLong, stopMatch, setLink, send, frame, startCountdown };
})();
