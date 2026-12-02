/* YKK | MOD — Firebase Firestore database */
(() => {
  const cfg = window.YKK_FIREBASE_CONFIG || {};
  const required = ["apiKey","authDomain","projectId","appId"];
  if (required.some(k => !cfg[k] || String(cfg[k]).includes("ISI_"))) {
    document.body.innerHTML = `<main style="max-width:520px;margin:12vh auto;padding:24px;font:15px Arial;color:#eaf2ff;background:#0b1725;border:1px solid #29415c;border-radius:16px"><h2>YKK | MOD — Firebase belum dikonfigurasi</h2><p>Buka <b>firebase-config.js</b>, lalu isi konfigurasi dari Firebase Console.</p></main>`;
    return;
  }
  if (!window.firebase || !firebase.apps.length) firebase.initializeApp(cfg);
  const auth = firebase.auth(), fs = firebase.firestore();
  const cache = { requests: [], apps: [], bugReports: [] };
  let readyResolve;
  const ready = new Promise(r => readyResolve = r);
  let started = false, unsubscribers = [];

  const style = document.createElement("style");
  style.textContent = `
  #ykkAuthGate{position:fixed;inset:0;z-index:99999;background:rgba(3,8,15,.97);display:grid;place-items:center;padding:18px;color:#edf5ff;font-family:Arial,sans-serif}
  #ykkAuthGate .auth-card{width:min(100%,410px);background:#101e2e;border:1px solid #29445f;border-radius:18px;padding:24px;box-shadow:0 20px 70px #0008}
  #ykkAuthGate h2{margin:0 0 6px;font-size:22px} #ykkAuthGate p{color:#a9bbcf;font-size:13px;line-height:1.6}
  #ykkAuthGate input{box-sizing:border-box;width:100%;margin:7px 0;padding:13px;border:1px solid #35506b;border-radius:9px;background:#081421;color:white}
  #ykkAuthGate button{width:100%;padding:13px;margin-top:9px;border:0;border-radius:9px;background:#2479d8;color:white;font-weight:700}
  #ykkAuthGate .secondary{background:#26394d} #ykkAuthGate small{display:block;color:#ffbd75;margin-top:10px;line-height:1.5}
  #ykkAuthBar{position:fixed;z-index:9000;right:12px;bottom:12px;background:#101e2e;color:#eaf2ff;padding:9px 12px;border:1px solid #35506b;border-radius:10px;font:12px Arial;box-shadow:0 4px 20px #0007}
  #ykkAuthBar button{margin-left:8px;background:#26394d;color:white;border:0;border-radius:6px;padding:6px 9px}`;
  document.head.appendChild(style);

  function showGate(mode, message="") {
    document.getElementById("ykkAuthGate")?.remove();
    const member = document.body.classList.contains("member-body");
    const signup = mode === "signup" && member;
    const gate = document.createElement("div");
    gate.id = "ykkAuthGate";
    gate.innerHTML = `<div class="auth-card"><h2>YKK <span style="color:#55aaff">| MOD</span></h2>
      <p>${member ? "Login atau daftar akun Member untuk menggunakan fitur request APK." : "Login menggunakan akun Admin yang sudah diberi akses."}</p>
      ${signup ? '<input id="ykkName" placeholder="Nama member" maxlength="35">' : ""}
      <input id="ykkEmail" type="email" autocomplete="username" placeholder="Email" />
      <input id="ykkPass" type="password" autocomplete="${signup?"new-password":"current-password"}" placeholder="Password (minimal 6 karakter)" />
      <button id="ykkAuthSubmit">${signup ? "DAFTAR MEMBER" : "LOGIN"}</button>
      ${member ? `<button class="secondary" id="ykkAuthSwitch">${signup ? "Sudah punya akun? Login" : "Belum punya akun? Daftar"}</button>` : ""}
      <small id="ykkAuthError">${message}</small></div>`;
    document.body.appendChild(gate);
    gate.querySelector("#ykkAuthSubmit").onclick = async () => {
      const email=gate.querySelector("#ykkEmail").value.trim(), pass=gate.querySelector("#ykkPass").value;
      const err=gate.querySelector("#ykkAuthError"); err.textContent="Memproses...";
      try {
        if (signup) {
          const name=gate.querySelector("#ykkName").value.trim();
          if(!name) throw new Error("Isi nama member.");
          const cred=await auth.createUserWithEmailAndPassword(email,pass);
          await fs.collection("users").doc(cred.user.uid).set({name,email,role:"member",createdAt:Date.now()});
        } else await auth.signInWithEmailAndPassword(email,pass);
      } catch(e) { err.textContent = e.message || "Login gagal."; }
    };
    gate.querySelector("#ykkAuthSwitch")?.addEventListener("click",()=>showGate(signup?"login":"signup"));
  }

  function startData(user, isAdmin) {
    if (started) return; started=true;
    unsubscribers.push(fs.collection("apk_catalog").onSnapshot(s => {
      cache.apps=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
      window.dispatchEvent(new Event("ykkdbchange"));
    }, e=>console.error("Catalog listener:",e)));
    const q = isAdmin ? fs.collection("requests") : fs.collection("requests").where("userId","==",user.uid);
    unsubscribers.push(q.onSnapshot(s=>{
      cache.requests=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
      window.dispatchEvent(new Event("ykkdbchange"));
    },e=>console.error("Request listener:",e)));
    const bugQuery = isAdmin ? fs.collection("bug_reports") : fs.collection("bug_reports").where("userId","==",user.uid);
    unsubscribers.push(bugQuery.onSnapshot(s=>{
      cache.bugReports=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
      window.dispatchEvent(new Event("ykkdbchange"));
    },e=>console.error("Bug report listener:",e)));
  }

  window.YKK_AUTH_READY = ready;
  window.YKKDB = {
    getRequests:()=>[...cache.requests], getRequest:id=>cache.requests.find(r=>r.id===id)||null,
    getBugReports:()=>[...cache.bugReports], getBugReport:id=>cache.bugReports.find(r=>r.id===id)||null,
    addBugReport:async data=>{
      const u=auth.currentUser;if(!u)throw Error("Silakan login terlebih dahulu.");
      const row={appName:String(data.appName||"").trim(),bugDescription:String(data.bugDescription||"").trim(),notes:String(data.notes||"").trim(),userId:u.uid,member:u.displayName||u.email||"Member",status:"New",adminNote:"",createdAt:Date.now(),updatedAt:Date.now()};
      if(!row.appName||!row.bugDescription)throw Error("Nama aplikasi dan detail bug wajib diisi.");
      const ref=await fs.collection("bug_reports").add(row);return {id:ref.id,...row};
    },
    updateBugReport:async(id,status,note="")=>{if(!["New","In Progress","Resolved"].includes(status))throw Error("Status laporan tidak valid.");await fs.collection("bug_reports").doc(id).update({status,adminNote:note,updatedAt:Date.now()});return true;},
    deleteBugReport:async id=>{await fs.collection("bug_reports").doc(id).delete();return true;},
    addRequest: async data=>{
      const u=auth.currentUser; if(!u) throw Error("Silakan login terlebih dahulu.");
      const row={name:data.name,playStore:data.playStore,modContent:data.modContent,member:data.member||u.displayName||u.email,userId:u.uid,status:"Pending",adminNote:"",createdAt:Date.now(),updatedAt:Date.now()};
      const ref=await fs.collection("requests").add(row); return {id:ref.id,...row};
    },
    setRequestStatus:async(id,status,note="")=>{
      if(!["Pending","Approved","Rejected"].includes(status))return false;
      await fs.collection("requests").doc(id).update({status,adminNote:note,updatedAt:Date.now()}); return true;
    },
    deleteRequest:async id=>{await fs.collection("requests").doc(id).delete();return true;},
    getApps:()=>[...cache.apps], getApp:id=>cache.apps.find(a=>a.id===id)||null,
    saveApp:async data=>{
      const payload={name:data.name,version:data.version||"",size:data.size||"",category:data.category,description:data.description||"",link:data.link||"",image:data.image||"",status:data.status||"Published",updatedAt:Date.now()};
      if(data.id) await fs.collection("apk_catalog").doc(data.id).set(payload,{merge:true});
      else await fs.collection("apk_catalog").add({...payload,createdAt:Date.now()});
      return true;
    },
    deleteApp:async id=>{await fs.collection("apk_catalog").doc(id).delete();return true;},
    exportData:()=>({name:"YKK MOD database",version:3,exportedAt:new Date().toISOString(),requests:cache.requests,apps:cache.apps,bugReports:cache.bugReports})
  };

  auth.onAuthStateChanged(async user=>{
    unsubscribers.forEach(unsub=>unsub()); unsubscribers=[];
    started=false; cache.requests=[]; cache.apps=[]; cache.bugReports=[];
    document.getElementById("ykkAuthBar")?.remove();
    if(!user){showGate("login");readyResolve();return;}
    const isAdminPage=document.body.classList.contains("admin-body");
    if(isAdminPage){
      const allowed=!!cfg.adminUid && user.uid===cfg.adminUid;
      if(!allowed){await auth.signOut();showGate("login","Akun ini belum memiliki akses Admin. Gunakan UID Admin yang terdaftar di firebase-config.js dan Firestore Rules.");readyResolve();return;}
    }
    document.getElementById("ykkAuthGate")?.remove();
    const bar=document.createElement("div");bar.id="ykkAuthBar";
    bar.textContent=(isAdminPage?"ADMIN":"MEMBER")+" · "+(user.email||"Akun");
    const btn=document.createElement("button");btn.textContent="Logout";btn.onclick=()=>auth.signOut();bar.appendChild(btn);document.body.appendChild(bar);
    startData(user,isAdminPage); readyResolve();
  });
})();