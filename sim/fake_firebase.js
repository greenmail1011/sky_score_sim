/* 【模擬版】假的 Firebase：取代雲端資料庫，資料只存在這台電腦的瀏覽器記憶體裡。
   - 完全不連線到天穹正式使用的 Firebase（games/_config、賽場鎖、歷史紀錄都不會被碰到）
   - 同一個瀏覽器的多個分頁（裁判頁、觀眾頁）之間用 BroadcastChannel 同步，所以觀眾頁照樣看得到比分
   - 只實作計分板／觀眾頁實際用到的那幾個函式：ref().set/update/remove/push/child/on/once/transaction/limitToLast/onDisconnect */
(function(){
  var CFG = window.SIM_FIREBASE_CONFIG;
  window.__SKY_SIM__ = true;
  if(CFG && CFG.databaseURL && CFG.apiKey){
    /* 模式二：連到「另一個」Firebase 專案（由 sim/firebase_config.js 提供）。
       頁面程式裡寫死的是原本專案的設定，這裡攔截 initializeApp，一律換成模擬版專用的設定。 */
    window.__SKY_SIM_MODE__ = 'real';
    document.write('<script src="https://www.gstatic.com/firebasejs/10.12.0/firebase-database-compat.js"><\/script>');
    document.write('<script>(function(){var o=firebase.initializeApp.bind(firebase);firebase.initializeApp=function(c,n){return o(window.SIM_FIREBASE_CONFIG,n)};})();<\/script>');
    addBadge('🧪 模擬版｜連到另一個 Firebase：'+CFG.projectId);
    return;
  }
  window.__SKY_SIM_MODE__ = 'fake';
  addBadge('🧪 模擬版｜未連雲端，不影響正式系統');
  function addBadge(text){
    function badge(){
      if(document.getElementById('simBadge')) return;
      var b = document.createElement('div'); b.id = 'simBadge'; b.textContent = text;
      b.style.cssText = 'position:fixed;left:50%;top:0;transform:translateX(-50%);z-index:2147483000;background:#b91c1c;color:#fff;font:700 12px/1 system-ui,"Noto Sans TC",sans-serif;padding:4px 14px;border-radius:0 0 10px 10px;letter-spacing:.05em;pointer-events:none;opacity:.92';
      document.body.appendChild(b);
      if(!/^【模擬版】/.test(document.title)) document.title = '【模擬版】' + document.title;
    }
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', badge); else badge();
  }
  var tree = {}, listeners = [], keySeq = 0, bc = null;
  try{ bc = new BroadcastChannel('sky_sim_fake_firebase'); }catch(e){}

  function norm(p){ return String(p||'').split('/').filter(Boolean); }
  function clone(v){ return v === undefined ? null : JSON.parse(JSON.stringify(v)); }
  function get(path){
    var n = tree, ks = norm(path);
    for(var i=0;i<ks.length;i++){ if(n==null || typeof n!=='object') return null; n = n[ks[i]]; }
    return n === undefined ? null : n;
  }
  function put(path, val){
    var ks = norm(path); if(!ks.length) return;
    var n = tree;
    for(var i=0;i<ks.length-1;i++){ if(n[ks[i]]==null || typeof n[ks[i]]!=='object') n[ks[i]] = {}; n = n[ks[i]]; }
    if(val === null || val === undefined) delete n[ks[ks.length-1]]; else n[ks[ks.length-1]] = clone(val);
  }
  function mkSnap(path){
    var v = get(path), ks = norm(path);
    return {
      key: ks.length ? ks[ks.length-1] : null,
      val: function(){ return clone(v); },
      exists: function(){ return v !== null; },
      forEach: function(fn){ if(v && typeof v==='object'){ var ks2 = Object.keys(v).sort(); for(var i=0;i<ks2.length;i++){ if(fn({key:ks2[i], val:function(){ return clone(v[ks2[i]]); }})===true) break; } } }
    };
  }
  function related(a, b){ // 兩個路徑是祖孫或相同
    var x = norm(a), y = norm(b), n = Math.min(x.length, y.length);
    for(var i=0;i<n;i++) if(x[i]!==y[i]) return false;
    return true;
  }
  function fire(path){
    listeners.slice().forEach(function(l){
      if(related(l.path, path)) setTimeout(function(){ try{ l.cb(mkSnap(l.path)); }catch(e){ console.error('[fake-firebase]', e); } }, 0);
    });
  }
  function commit(path, val, fromRemote){
    put(path, val); fire(path);
    if(!fromRemote && bc){ try{ bc.postMessage({t:'set', path:path, val:clone(val)}); }catch(e){} }
  }
  if(bc){
    bc.onmessage = function(ev){
      var m = ev.data || {};
      if(m.t === 'set') commit(m.path, m.val, true);
      else if(m.t === 'hello') { try{ bc.postMessage({t:'dump', tree:clone(tree)}); }catch(e){} }
      else if(m.t === 'dump' && m.tree && !Object.keys(tree).length){ tree = clone(m.tree); listeners.forEach(function(l){ fire(l.path); }); }
    };
    try{ bc.postMessage({t:'hello'}); }catch(e){}
  }

  function Query(path, limit){ this.path = path; this.limit = limit || 0; }
  Query.prototype._snap = function(){
    var s = mkSnap(this.path), lim = this.limit;
    if(!lim) return s;
    var all = []; s.forEach(function(c){ all.push(c); });
    all = all.slice(-lim);
    return { key:s.key, val:function(){ var o={}; all.forEach(function(c){ o[c.key]=c.val(); }); return o; }, exists:function(){ return all.length>0; }, forEach:function(fn){ for(var i=0;i<all.length;i++) if(fn(all[i])===true) break; } };
  };
  Query.prototype.once = function(type, cb){
    var self = this;
    var p = new Promise(function(res){ setTimeout(function(){ res(self._snap()); }, 0); });
    if(typeof cb === 'function') p.then(cb);
    return p;
  };
  Query.prototype.on = function(type, cb){
    var self = this;
    listeners.push({path:this.path, cb:function(){ cb(self._snap()); }});
    setTimeout(function(){ cb(self._snap()); }, 0);
    return cb;
  };
  Query.prototype.limitToLast = function(n){ return new Query(this.path, n); };

  function Ref(path){ this.path = path; var ks = norm(path); this.key = ks.length ? ks[ks.length-1] : null; }
  Ref.prototype = Object.create(Query.prototype);
  Ref.prototype.child = function(p){ return new Ref(this.path + '/' + p); };
  Ref.prototype.set = function(v){ commit(this.path, v); return Promise.resolve(); };
  Ref.prototype.remove = function(){ commit(this.path, null); return Promise.resolve(); };
  Ref.prototype.update = function(obj){
    var base = this.path;
    Object.keys(obj||{}).forEach(function(k){ commit(base + '/' + k, obj[k]); });
    return Promise.resolve();
  };
  Ref.prototype.push = function(v){
    var k = Date.now().toString(36) + ('000' + (keySeq++)).slice(-3);
    var r = new Ref(this.path + '/' + k);
    var p = (v === undefined) ? Promise.resolve() : r.set(v);
    r.then = p.then.bind(p); r.catch = p.catch.bind(p);
    return r;
  };
  Ref.prototype.transaction = function(fn){
    var cur = get(this.path), nv = fn(clone(cur));
    if(nv === undefined) return Promise.resolve({committed:false, snapshot:mkSnap(this.path)});
    commit(this.path, nv);
    return Promise.resolve({committed:true, snapshot:mkSnap(this.path)});
  };
  Ref.prototype.onDisconnect = function(){ var s = Promise.resolve(); return { remove:function(){ return s; }, cancel:function(){ return s; }, set:function(){ return s; } }; };
  Ref.prototype.off = function(){};
  var _ref = Ref.prototype.once;
  Ref.prototype.once = function(type, cb){
    if(this.path === '.info/connected'){ var p = Promise.resolve({val:function(){ return true; }}); if(typeof cb==='function') p.then(cb); return p; }
    return _ref.call(this, type, cb);
  };
  var _on = Ref.prototype.on;
  Ref.prototype.on = function(type, cb){
    if(this.path === '.info/connected'){ setTimeout(function(){ cb({val:function(){ return true; }}); }, 0); return cb; }
    return _on.call(this, type, cb);
  };

  var DB = { ref: function(p){ return new Ref(p); } };
  var APP = { name:'[DEFAULT]', database: function(){ return DB; } };
  var fb = {
    apps: [],
    initializeApp: function(){ if(!fb.apps.length) fb.apps.push(APP); return APP; },
    app: function(){ return APP; },
    database: function(){ return DB; },
    SDK_VERSION: 'sim-fake'
  };
  fb.database.ServerValue = { TIMESTAMP: Date.now() };
  window.firebase = fb;

})();
