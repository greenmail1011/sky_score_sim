/* ── 富志科技｜版本號與更新紀錄（計分板.html、觀眾計分板.html 共用） ──
   每次新增或修改功能：改 APP_VERSION，並在 CHANGELOG 最上面加一筆（新版在前）。
   版本號格式：年.月.日.當天第幾版，方便對照交接紀錄追溯哪一版加了什麼。 */
const APP_VERSION = '2026.12.08.14-模擬版';
/* 素材授權標示（CC BY 須註明出處，顯示在「關於」視窗） */
const CREDITS = [
  '開賽哨音：referee-whistle.wav by Pablo-F（freesound.org/s/90743），CC BY 3.0，已剪輯與調整音量',
];
/* 公司英文名稱：確認正式英文名後改這一行即可 */
const COMPANY_EN = 'Fuzhi Technology';
const CHANGELOG = [
  { v:'2026.12.08.14', date:'2026-12-08', notes:'倒數語音「一」重做：原本只有約 0.2 秒且收尾太急，改為稍微拉長並自然收尾。' },
  { v:'2026.12.08.13', date:'2026-12-08', notes:'鍵盤設定視窗重新排版：依畫面順序分成「畫面左邊」「畫面右邊」兩組，每顆違規鍵做成大卡片，中間顯示鍵帽（A／D／J／L），一眼看懂；點卡片再按鍵即可更換。' },
  { v:'2026.12.08.12', date:'2026-12-08', notes:'倒數人聲重做：改用整段「五、四、三、二、一」連續念的語氣切開，每個數字剛好 1 秒（一個字一秒），音量一致，聽起來更自然。' },
  { v:'2026.12.08.11', date:'2026-12-08', notes:'最後 5 秒倒數改成人聲，同一個男聲念「五、四、三、二、一」（取代原本的嗶聲；語音檔缺少時自動退回嗶聲）。語音測試視窗同步更新。' },
  { v:'2026.12.08.10', date:'2026-12-08', notes:'提示語音統一換成同一個年輕男聲：「比賽時間剩下三十秒」「最後十秒」「時間到，比賽結束」「全體飛手，請降落」。開賽倒數與最後 5 秒嗶聲不變。' },
  { v:'2026.12.08.9', date:'2026-12-08', notes:'新增「🔊 語音測試」按鈕：可逐一試聽開賽倒數、剩下三十秒、最後十秒、最後 5 秒嗶聲、時間到，或依比賽順序全部播一次；只播聲音，不影響比分、計時與紀錄。' },
  { v:'2026.12.08.8', date:'2026-12-08', notes:'遙控器只負責得分與計時：違規（進攻、防守）一律用鍵盤或畫面按鈕輸入，遙控器的綠鍵、藍鍵不再計入（藍鍵在計分器裡會扣分，計入會造成分數不一致）；拿掉「遙控器 0 分」提示。' },
  { v:'2026.12.08.7', date:'2026-12-08', notes:'「最後十秒」語音重做：「最」字加強音量，開頭留 0.45 秒空白，避免喇叭剛啟動時把第一個字吃掉。' },
  { v:'2026.12.08.6', date:'2026-12-08', notes:'編輯隊名的下拉選單改成自訂清單：每筆右邊有 ✕ 可單筆刪除，點隊名直接帶入，輸入文字時即時篩選。' },
  { v:'2026.12.08.5', date:'2026-12-08', notes:'遙控器分數為 0 時按藍鍵，計分器不會送出訊號（硬體限制，已實測確認）：比賽中只要主控（紅隊）分數是 0，畫面「藍防守違規」按鈕就閃黃框並顯示「遙控器 0 分，防守違規請按這裡」；副控（藍隊）分數 0 時提示「紅防守違規」。分數回到 1 以上提示自動消失。' },
  { v:'2026.12.08.4', date:'2026-12-08', notes:'新增「🔧 計分器訊號監看」（計分紀錄視窗下方，或 Ctrl+Shift+D）：列出計分器送來的原始數值、標出每次按鍵改變了哪個欄位，可一鍵複製，用來確認遙控器各按鍵實際送出的訊號。' },
  { v:'2026.12.08.3', date:'2026-12-08', notes:'更正遙控器按鍵對應（依照片）：綠鍵＝攻擊違規（照舊記該隊進攻違規）；藍鍵（原「扣分」）改記對方防守違規、不再扣分——主控（紅隊）藍鍵→藍隊防守違規、副控（藍隊）藍鍵→紅隊防守違規；紅色大鍵＝得分。取代 v2026.12.08.1 第①點的錯誤對應。' },
  { v:'2026.12.08.2', date:'2026-12-08', notes:'首頁進入賽場不再卡住：雲端 4 秒沒回應（斷網或網路不穩）時，改用這台電腦上次進過該賽場記下的碼直接進入；從沒進過才提示先連網，按鈕也會恢復可按。' },
  { v:'2026.12.08.1', date:'2026-12-08', notes:'依試用回饋修改：①遙控器「扣分」鍵改記防守違規（主控→藍隊防守違規、副控→紅隊防守違規）②不自行結算勝負，時間到跳窗與觀眾畫面只顯示得分與違規次數，歷史與 Excel 拿掉總分／勝方 ③剩 10 秒語音改為「最後十秒」④最後 5 秒每秒「嗶」一聲（5、4、3、2、1）⑤⑦時間到後可在跳窗用 −／＋ 調整得分與違規，並自動更新歷史紀錄與觀眾畫面；計時旁出現「✎ 調整得分／違規」可重新打開 ⑥網頁計時一律跟著計分器（重置後也會自動接回），連線計分器時隱藏計時旁的重置鈕 ⑧同步器／USB 斷線重連後，會補回斷線期間在遙控器上按的分數，並忽略斷線時全部歸零的雜訊封包。' },
  { v:'2026.12.02.32', date:'2026-12-02', notes:'觀眾計分板的數字字形與計分板一致：「1」改成置中直條加左上小勾（不再貼右邊、不會跟隔壁數字黏在一起），雙位數之間的間距加寬，得分格的燈點大小也跟著重算。' },
  { v:'2026.12.02.31', date:'2026-12-02', notes:'本機直連加強：觀眾計分板每 2 秒向同一台電腦的計分板「問」一次最新比分與結算視窗，重新整理、斷網中才打開、漏收訊息都會立刻補上，不必等下一次加分；右上角狀態鈕斷網時顯示「本機直連」，計分板那邊也顯示「· 螢幕直連」，可一眼確認大螢幕是通的。（觀眾頁若開在手機或另一台電腦，斷網時仍需網路才能同步。）' },
  { v:'2026.12.02.30', date:'2026-12-02', notes:'加入離線快取（sw.js）：有網路時開過一次後，斷網也能開啟、重新整理首頁、計分板、觀眾計分板，音效與 logo 也在快取裡。有網路時一律先抓最新版（3 秒沒回應改用快取）。' },
  { v:'2026.12.02.29', date:'2026-12-02', notes:'外接螢幕本機直連：同一台電腦開的觀眾計分板直接從計分板收比分、計時、結算視窗（BroadcastChannel），不經網路，網路不穩或斷線時大螢幕也照樣即時更新；雲端同步照常給手機與其他電腦。觀眾頁會忽略比較舊的延遲資料。' },
  { v:'2026.12.02.28', date:'2026-12-02', notes:'歷史視窗表格縮窄（勝方改顯示藍勝／紅勝／平手、隊名可換行），明細按鈕不再被擠出畫面。首頁瀏覽器頁籤也跟著競賽標題變（計分板、觀眾計分板原本就會）。' },
  { v:'2026.12.02.27', date:'2026-12-02', notes:'「歷史」改成跳出視窗（與計分紀錄同樣式）：每場一列，列出兩隊得分、進攻違規、防守違規、總分與勝方；點「明細」再跳出該場逐筆加扣分；上方「⬇ 匯出 Excel」。' },
  { v:'2026.12.02.26', date:'2026-12-02', notes:'Excel 匯出改放在「歷史」：清單上方「⬇ 匯出 Excel」匯出最近 30 場各隊的得分、進攻違規、防守違規、總分與勝方；「計分紀錄」視窗只供查看，不再匯出。' },
  { v:'2026.12.02.25', date:'2026-12-02', notes:'新增「📋 計分紀錄」：每一次加分、違規、撤銷都記下時間、比賽剩餘、輸入方式（畫面按鈕／鍵盤／手把／計分器／撤銷提示）、當下比分；加分後 15 秒內被撤銷標示「疑似誤按」。比賽結束時明細跟著結果存進歷史，「歷史」每場可點「明細」。可匯出 Excel（這一場／最近 30 場，含比賽結果與計分明細兩個工作表；斷網時改存 CSV）。左下角重複的賽場標籤隱藏。' },
  { v:'2026.12.02.24', date:'2026-12-02', notes:'觀眾計分板的左右一律跟裁判畫面相反（裁判藍隊在左 → 觀眾藍隊在右），裁判按「換邊」時觀眾畫面也跟著反向換。' },
  { v:'2026.12.02.23', date:'2026-12-02', notes:'計分板左上精簡：「← 回賽場」移到最左邊、改成低調外框；拿掉「裁判控分版」標籤與頂端的藍隊／vs／紅隊小標籤，只留「A 賽場」和「換邊」。修改隊名改成直接點計分區上方的大隊名。' },
  { v:'2026.12.02.22', date:'2026-12-02', notes:'裁判端按「換邊」時，觀眾計分板也會同步換邊（觀眾頁仍可用自己的換邊鈕單獨再調）。' },
  { v:'2026.12.02.21', date:'2026-12-02', notes:'「分享觀眾連結」視窗不再顯示一長串房間碼（大家都用 QR Code 或複製連結）。' },
  { v:'2026.12.02.20', date:'2026-12-02', notes:'首頁的「關於」從置中的版權列拿出來，改成右下角淡淡的小字，滑鼠移上去才會變亮。' },
  { v:'2026.12.02.19', date:'2026-12-02', notes:'首頁的版權列改成置中於畫面底部（計分板、觀眾計分板位置不變）。' },
  { v:'2026.12.02.18', date:'2026-12-02', notes:'首頁 logo 呼吸燈加強：光暈更亮、範圍更大，亮起時會微微擴散，外圈亮邊更明顯（一樣 5 秒一次）。' },
  { v:'2026.12.02.17', date:'2026-12-02', notes:'時間到改成吹一聲長哨（與開賽同一個傳統裁判哨），哨聲結束後再播「時間到」語音；原本的三聲電子嗶聲只在哨音檔載入失敗時備援。' },
  { v:'2026.12.02.16', date:'2026-12-02', notes:'「計分器已連線」與「已同步」合併成右上角一顆狀態鈕：左半是計分器（綠＝已連線、紅＝未連線，點紅色可直接連線），右半是雲端同步狀態；拿掉畫面中間浮動的計分器狀態條。' },
  { v:'2026.12.02.15', date:'2026-12-02', notes:'底部按鈕列整理：隱藏「模擬計分器」「手把設定」；觀眾連結相關的三個入口合併——左側賽場標籤只顯示賽場、不再點擊複製，「分享／加入」改名「📱 分享觀眾連結」（QR Code＋複製連結），拿掉重複的「複製觀眾連結」（開視窗功能由「開到外接螢幕」負責）。' },
  { v:'2026.12.02.14', date:'2026-12-02', notes:'首頁 logo 光芒改成若有似無的呼吸燈：拿掉旋轉光束，只留很淡的光暈，5 秒一次慢慢亮起再暗下。' },
  { v:'2026.12.02.13', date:'2026-12-02', notes:'開賽哨音換成真實的傳統裁判哨錄音（約 2 秒長音，音量拉到最大）。首頁協會 logo 加上散發光芒的動態效果（旋轉光束＋呼吸光暈）。「關於」視窗加上素材授權標示。' },
  { v:'2026.12.02.12', date:'2026-12-02', notes:'停用鍵盤空白鍵開始／暫停計時，避免誤按讓網頁計時和計分器不同步。' },
  { v:'2026.12.02.11', date:'2026-12-02', notes:'計分板隱藏「時長」輸入框、「開始／暫停」按鈕與「10秒倒數開賽」按鈕（計時由計分器硬體控制）。' },
  { v:'2026.12.02.10', date:'2026-12-02', notes:'觀眾計分板的版權列改放在畫面最底下獨立一條，計分格往上讓位，不再遮到紅隊數字與標籤。' },
  { v:'2026.12.02.9', date:'2026-12-02', notes:'開賽哨聲重做：加長到 1.25 秒、加入真實哨子的顫音，音量拉到接近最大（平均響度比上一版大約 12 dB）。首頁協會 logo 放大（最大 300px，依螢幕調整）。' },
  { v:'2026.12.02.8', date:'2026-12-02', notes:'計分板的版權列移到底部按鈕列最右邊，不再蓋住「連線計分器」等按鈕；首頁與觀眾計分板維持右下角浮動。' },
  { v:'2026.12.02.7', date:'2026-12-02', notes:'版權列改成科技風：膠囊形玻璃質感、青紫漸層外框與光暈、英文等寬字、呼吸燈小圓點，「關於」按鈕直接顯示版本號。首頁加上淡格線背景與 logo 光暈。' },
  { v:'2026.12.02.6', date:'2026-12-02', notes:'版權字樣加上英文：「© 富志科技 Fuzhi Technology　版權所有 All Rights Reserved｜關於 About」。' },
  { v:'2026.12.02.5', date:'2026-12-02', notes:'右下角版權字樣再放大（16–24px 依螢幕寬度）、白色粗體、加白框與深色底。' },
  { v:'2026.12.02.4', date:'2026-12-02', notes:'右下角改為「© 富志科技 版權所有｜關於」，字放大、加深色底，計分畫面與觀眾畫面（含全螢幕）都清楚可見。' },
  { v:'2026.12.02.3', date:'2026-12-02', notes:'連線計分器時，序列埠清單只列出 USB 轉序列裝置（CH340、CP210x、FTDI 等），不再出現藍牙、debug-console；提示橫幅加上「選哪一個」說明與「清單沒有？顯示全部」。連線成功時顯示接收器的 USB 晶片編號。' },
  { v:'2026.12.02.2', date:'2026-12-02', notes:'選擇賽場頁（首頁）加上台灣無人機競技發展協會（TUCDA）logo，並加上右下角版權／關於。' },
  { v:'2026.12.02.1', date:'2026-12-02', notes:'新增右下角「© 富志科技｜關於」，關於視窗可查版本號與更新紀錄（計分板、觀眾計分板共用）。開賽倒數「3-2-1」後的「GO」語音改成響亮哨聲。時長輸入框拿掉「(分)」。' },
];

(function(){
  function init(){
    if(document.getElementById('fzAboutModal')) return;
    const css = document.createElement('style');
    css.textContent = `
      .fz-footer{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:9500;display:flex;align-items:center;gap:.75em;
        font-size:clamp(13px,1.05vw,19px);color:#e2e8f0;padding:.55em 1.1em .55em .9em;border-radius:999px;
        border:1px solid transparent;
        background:linear-gradient(135deg,rgba(11,16,36,.86),rgba(30,27,75,.82)) padding-box,
                   linear-gradient(90deg,#22d3ee,#818cf8,#c084fc) border-box;
        -webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);
        box-shadow:0 0 22px rgba(34,211,238,.22),0 6px 20px rgba(0,0,0,.45);
        pointer-events:none;user-select:none;font-family:system-ui,"Noto Sans TC",sans-serif;white-space:nowrap}
      .fz-dot{width:.55em;height:.55em;border-radius:50%;background:#22d3ee;box-shadow:0 0 8px #22d3ee;animation:fzPulse 2.4s ease-in-out infinite}
      @keyframes fzPulse{0%,100%{opacity:1}50%{opacity:.35}}
      .fz-brand{font-weight:900;letter-spacing:.08em;color:#fff}
      .fz-en{font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;font-weight:700;font-size:.78em;letter-spacing:.22em;
        background:linear-gradient(90deg,#67e8f9,#a5b4fc,#d8b4fe);-webkit-background-clip:text;background-clip:text;color:transparent}
      .fz-sep{width:1px;height:1.1em;background:linear-gradient(#22d3ee00,#818cf8,#22d3ee00)}
      .fz-rights{font-size:.74em;letter-spacing:.12em;color:#94a3b8}
      .fz-rights b{font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;font-weight:600}
      .fz-footer a{pointer-events:auto;cursor:pointer;text-decoration:none;font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;
        font-size:.74em;font-weight:700;letter-spacing:.08em;color:#a5f3fc;padding:.3em .8em;border-radius:999px;
        border:1px solid rgba(103,232,249,.45);background:rgba(34,211,238,.08);transition:.15s}
      .fz-footer a:hover{background:rgba(34,211,238,.22);color:#fff;box-shadow:0 0 12px rgba(34,211,238,.5)}
      @media (max-width:760px){ .fz-rights,.fz-sep{display:none} }
      .fz-about-corner{position:fixed;right:14px;bottom:10px;z-index:9500;font-size:11px;letter-spacing:.06em;
        font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;color:#64748b;opacity:.45;cursor:pointer;
        text-decoration:none;transition:opacity .2s,color .2s}
      .fz-about-corner:hover{opacity:1;color:#a5f3fc}
      /* 計分板：放進底部按鈕列的最右邊，不蓋住按鈕 */
      .fz-footer.fz-inline{position:static;transform:none;margin-left:auto;flex-shrink:0;box-shadow:0 0 14px rgba(34,211,238,.2);
        font-size:clamp(12px,.85vw,15px);padding:.45em 1em .45em .8em}
      .fz-inline .fz-rights b{display:none}
      /* 觀眾計分板：放在畫面最底下自己的一條，計分格往上讓位，不會蓋到任何數字 */
      .fz-strip{flex-shrink:0;display:flex;justify-content:flex-end;padding:4px 14px 6px}
      .fz-strip .fz-footer{position:static;transform:none;box-shadow:0 0 14px rgba(34,211,238,.2)}
      .fz-about{position:fixed;inset:0;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;
        z-index:100500;opacity:0;pointer-events:none;transition:opacity .2s}
      .fz-about.open{opacity:1;pointer-events:auto}
      .fz-about-box{background:linear-gradient(135deg,#0b1024,#1e1b4b) padding-box,linear-gradient(90deg,#22d3ee,#818cf8,#c084fc) border-box;border:1px solid transparent;box-shadow:0 0 40px rgba(34,211,238,.2);border-radius:16px;padding:20px;max-width:380px;width:90%;
        display:flex;flex-direction:column;gap:12px;color:#e2e8f0}
      .fz-about-title{font-size:16px;font-weight:900}
      .fz-about-label{font-size:11px;font-weight:900;color:#64748b;letter-spacing:.8px}
      .fz-about-ver{font-size:18px;font-weight:900;font-family:ui-monospace,'SF Mono',Menlo,monospace;letter-spacing:.06em;background:linear-gradient(90deg,#67e8f9,#a5b4fc,#d8b4fe);-webkit-background-clip:text;background-clip:text;color:transparent}
      .fz-about-log{display:flex;flex-direction:column;gap:10px;max-height:40vh;overflow-y:auto}
      .fz-about-item{border-left:2px solid #818cf8;padding-left:10px}
      .fz-about-item b{font-size:12px}
      .fz-about-item span{font-size:11px;color:#64748b;margin-left:6px}
      .fz-about-item div{font-size:12px;color:#94a3b8;line-height:1.6;margin-top:2px}
      .fz-about-close{align-self:flex-end;background:#16162e;border:1px solid #1e1e40;color:#94a3b8;padding:6px 18px;
        border-radius:8px;cursor:pointer;font-size:13px;font-weight:700}`;
    document.head.appendChild(css);

    const foot = document.createElement('div');
    foot.className = 'fz-footer';
    foot.innerHTML = '<span class="fz-dot"></span><span class="fz-brand">富志科技</span>'+
      '<span class="fz-en">'+COMPANY_EN.toUpperCase()+'</span><span class="fz-sep"></span>'+
      '<span class="fz-rights">© '+new Date().getFullYear()+' 版權所有<b> · ALL RIGHTS RESERVED</b></span>'+
      '<a id="fzAboutLink">關於 · v'+APP_VERSION+'</a>';
    const bar = document.querySelector('.bottom-bar');
    const disp = document.getElementById('displayScreen');
    if(bar){ foot.classList.add('fz-inline'); bar.appendChild(foot); }
    else if(disp){ const strip=document.createElement('div'); strip.className='fz-strip'; strip.appendChild(foot); disp.appendChild(strip); }
    else {
      /* 首頁：版權置中；「關於」從版權列拿出來，改成右下角一個淡淡的小字連結 */
      document.body.appendChild(foot);
      const a=foot.querySelector('#fzAboutLink'); a.remove(); a.className='fz-about-corner'; document.body.appendChild(a);
    }

    const m = document.createElement('div');
    m.className = 'fz-about'; m.id = 'fzAboutModal';
    m.innerHTML = `<div class="fz-about-box">
      <div class="fz-about-title">關於本計分板</div>
      <div><div class="fz-about-label">目前版本</div><div class="fz-about-ver">v${APP_VERSION}</div></div>
      <div><div class="fz-about-label">更新紀錄</div><div class="fz-about-log">${
        CHANGELOG.map(c=>`<div class="fz-about-item"><b>v${c.v}</b><span>${c.date}</span><div>${c.notes}</div></div>`).join('')
      }</div></div>
      <div style="font-size:11px;opacity:.7">© 富志科技 ${COMPANY_EN}　版權所有 All Rights Reserved</div>
      <div style="font-size:10px;opacity:.55;line-height:1.5">${CREDITS.join('<br>')}</div>
      <button class="fz-about-close">關閉</button></div>`;
    document.body.appendChild(m);

    const close = ()=>m.classList.remove('open');
    document.getElementById('fzAboutLink').onclick = ()=>m.classList.add('open');
    m.onclick = e=>{ if(e.target===m) close(); };
    m.querySelector('.fz-about-close').onclick = close;
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* 離線快取：讓斷網時也能開啟／重新整理頁面（只在 https 網站上啟用，本機直接開檔不啟用） */
if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost')){
  window.addEventListener('load', ()=>{ navigator.serviceWorker.register('sw.js').catch(e=>console.warn('離線快取註冊失敗', e)); });
}
