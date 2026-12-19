// Smart Parking Management System - script.js

// ---------- LOGIN / LOGOUT / SETTINGS / MULTI-ADMIN ----------
function getAdmins(){
  try{
    let list = JSON.parse(localStorage.getItem('parking_admins') || 'null');
    if(Array.isArray(list) && list.length){ return list; }
    if(Array.isArray(list) && list.length===0){ list=[{user:'admin', pass:'admin123'}]; try{ localStorage.setItem('parking_admins', JSON.stringify(list)); }catch(e){} return list; }
    // Migrate old single admin (parking_user / parking_pass) or default
    let u = localStorage.getItem('parking_user') || 'admin';
    let p = localStorage.getItem('parking_pass') || 'admin123';
    list = [{user:u, pass:p}];
    try{ localStorage.setItem('parking_admins', JSON.stringify(list)); }catch(e){}
    return list;
  }catch(e){ return [{user:'admin', pass:'admin123'}]; }
}
function saveAdmins(list){
  try{ localStorage.setItem('parking_admins', JSON.stringify(list)); }catch(e){}
  // Keep legacy keys in sync with first admin
  try{ if(list[0]){ localStorage.setItem('parking_user', list[0].user); localStorage.setItem('parking_pass', list[0].pass); } }catch(e){}
}
function getCurrentAdminName(){
  try{ return sessionStorage.getItem('parking_login_user') || getAdmins()[0].user; }catch(e){ return 'admin'; }
}
function getVehiclesKey(){ return 'parking_data_' + getCurrentAdminName(); }
function getVehiclesKeyFor(u){ return 'parking_data_' + u; }
function loadVehiclesForCurrentAdmin(){
  let key = getVehiclesKey();
  try{
    let stored = localStorage.getItem(key);
    if(stored !== null){ let arr = JSON.parse(stored); if(Array.isArray(arr)) return arr; }
    // First time for this admin - copy old shared data as starting point, then it becomes separate
    let old = JSON.parse(localStorage.getItem('parking_v2') || 'null');
    if(Array.isArray(old) && old.length){
      try{ localStorage.setItem(key, JSON.stringify(old)); }catch(e){}
      return old;
    }
  }catch(e){}
  return [];
}
function getSavedLogin(){
  let admins = getAdmins();
  let cur = getCurrentAdminName();
  let found = admins.find(a=>a.user===cur) || admins[0];
  return {user: found.user, pass: found.pass};
}
function resetLogin(){
  if(!confirm('Should I reset the admin credentials? This will restore the login to admin / admin123 without deleting any of your parking data.')) return;
  try{
    localStorage.setItem('parking_admins', JSON.stringify([{user:'admin', pass:'admin123'}]));
    localStorage.setItem('parking_user','admin'); localStorage.setItem('parking_pass','admin123');
    sessionStorage.removeItem('parking_logged_in'); sessionStorage.removeItem('parking_login_user');
  }catch(e){}
  let m=document.getElementById('loginMsg'); m.textContent='Reset successful! You can now log in using: admin / admin123.'; m.className='alert show success';
  document.getElementById('loginUser').value='admin'; document.getElementById('loginPass').value='admin123';
  let h=document.getElementById('resetHint'); if(h) h.textContent='Username: admin | Password: admin123';
}
function doLogin(){
  let u = document.getElementById('loginUser').value.trim();
  let p = document.getElementById('loginPass').value;
  let admins = getAdmins();
  if(!u){ let m=document.getElementById('loginMsg'); m.textContent='Enter username'; m.className='alert show error'; return; }
  if(!p){ let m=document.getElementById('loginMsg'); m.textContent='Enter password'; m.className='alert show error'; return; }
  // Username case-insensitive taake Admin / ADMIN bhi chal jaye, password same rahega
  let found = admins.find(a=>a.user.toLowerCase()===u.toLowerCase() && a.pass===p);
  if(found){
    try{ sessionStorage.setItem('parking_logged_in','yes'); sessionStorage.setItem('parking_login_user', found.user); }catch(e){}
    document.getElementById('loginMsg').className='alert';
    document.getElementById('loginPass').value='';
    showApp(u);
  } else {
    let m=document.getElementById('loginMsg');
    let userExists = admins.some(a=>a.user.toLowerCase()===u.toLowerCase());
    if(userExists){ m.textContent='Incorrect password! Please enter the correct password.'; }
    else { m.textContent='The username or password is incorrect. This username does not exist.'; }
    m.className='alert show error';
  }
}
function showApp(user){
  document.getElementById('loginPage').style.display='none';
  document.getElementById('appWrap').style.display='block';
  let name = user || getCurrentAdminName();
  document.getElementById('welcomeUser').textContent='👤 ' + name + ' ▼';
  if(document.getElementById('settingsUser')) document.getElementById('settingsUser').value=name;
  if(document.getElementById('adminCurrent')) document.getElementById('adminCurrent').value=name;
  renderAdminList();
  renderAdminSwitchList();
  try{ vehicles = loadVehiclesForCurrentAdmin(); }catch(e){}
  try{ loadPasses(); loadBookings(); }catch(e){}
  goHome();
  renderAll();
}
function doLogout(){
  try{ sessionStorage.removeItem('parking_logged_in'); sessionStorage.removeItem('parking_login_user'); }catch(e){}
  document.getElementById('appWrap').style.display='none';
  document.getElementById('loginPage').style.display='flex';
  document.getElementById('loginUser').value='';
  document.getElementById('loginPass').value='';
  document.getElementById('loginMsg').textContent='Logged out. Login again.';
  document.getElementById('loginMsg').className='alert show success';
}
function goHome(){
  let btn = document.querySelectorAll('nav button')[0];
  showPage('dashboard', btn);
}
function changePassword(){
  let oldP = document.getElementById('oldPass').value;
  let newP = document.getElementById('newPass').value;
  let conf = document.getElementById('confirmPass').value;
  let msg = document.getElementById('settingsMsg');
  let admins = getAdmins();
  let cur = getCurrentAdminName();
  let me = admins.find(a=>a.user===cur);
  if(!oldP || !newP || !conf){ msg.textContent='Fill all fields.'; msg.className='alert show error'; return; }
  if(!me || oldP !== me.pass){ msg.textContent='Current password is wrong.'; msg.className='alert show error'; return; }
  if(newP.length < 4){ msg.textContent='New password must be at least 4 characters.'; msg.className='alert show error'; hideAdminMsgSoon(); return; }
  if(newP !== conf){ msg.textContent='New password and Confirm password do not match.'; msg.className='alert show error'; hideAdminMsgSoon(); return; }
  me.pass = newP;
  saveAdmins(admins);
  document.getElementById('oldPass').value=''; document.getElementById('newPass').value=''; document.getElementById('confirmPass').value='';
  msg.textContent='✅ Password changed! Login with new password next time.';
  msg.className='alert show success';
  setTimeout(()=>{ msg.className='alert'; },4000);
}
function hideAdminMsgSoon(){ setTimeout(()=>{ let mm=document.getElementById('adminMsg'); if(mm){ mm.textContent=''; mm.className='alert'; } }, 3000); }
function addNewAdmin(){
  let newU = document.getElementById('newAdminUser').value.trim();
  let newP = document.getElementById('newAdminPass').value;
  let conf = document.getElementById('newAdminConfirm').value;
  let msg = document.getElementById('adminMsg');
  if(!newU || !newP || !conf){ msg.textContent='Fill all fields.'; msg.className='alert show error'; hideAdminMsgSoon(); return; }
  if(newU.length < 3){ msg.textContent='Admin username must be at least 3 characters.'; msg.className='alert show error'; hideAdminMsgSoon(); return; }
  if(newP.length < 4){ msg.textContent='New password must be at least 4 characters.'; msg.className='alert show error'; hideAdminMsgSoon(); return; }
  if(newP !== conf){ msg.textContent='New password and Confirm password do not match.'; msg.className='alert show error'; hideAdminMsgSoon(); return; }
  let admins = getAdmins();
  if(admins.some(a=>a.user.toLowerCase()===newU.toLowerCase())){ msg.textContent='This username already exists.'; msg.className='alert show error'; hideAdminMsgSoon(); return; }
  admins.push({user:newU, pass:newP});
  saveAdmins(admins);
  try{ localStorage.setItem(getVehiclesKeyFor(newU), JSON.stringify([])); }catch(e){}
  document.getElementById('newAdminUser').value=''; document.getElementById('newAdminPass').value=''; document.getElementById('newAdminConfirm').value='';
  msg.textContent='✅ New Admin ' + newU + ' added successfully'; msg.className='alert show success'; hideAdminMsgSoon();
  msg.className='alert show success';
  renderAdminList();
  setTimeout(()=>{ msg.className='alert'; },4000);
}
let pendingDeleteAdmin = null;
function deleteAdmin(username){ askDeleteAdmin(username); }
function askDeleteAdmin(username){
  let cur = getCurrentAdminName();
  let m = document.getElementById('adminMsg');
  if(username === cur){ m.textContent='You cannot delete your own account.'; m.className='alert show error'; return; }
  if(getAdmins().length <= 1){ m.textContent='At least 1 admin must remain.'; m.className='alert show error'; return; }
  pendingDeleteAdmin = username;
  document.getElementById('delAdminName').textContent = username;
  document.getElementById('delAdminPass').value = '';
  document.getElementById('delAdminBox').style.display = 'block';
  setTimeout(()=>{ document.getElementById('delAdminPass').focus(); },50);
}
function cancelDeleteAdmin(){
  pendingDeleteAdmin = null;
  document.getElementById('delAdminBox').style.display = 'none';
  document.getElementById('delAdminPass').value = '';
}
function confirmDeleteAdmin(){
  if(!pendingDeleteAdmin) return;
  let username = pendingDeleteAdmin;
  let pw = document.getElementById('delAdminPass').value;
  let m = document.getElementById('adminMsg');
  if(!pw){ m.textContent='Enter your password to delete admin.'; m.className='alert show error'; setTimeout(()=>{ m.textContent=''; m.className='alert'; }, 3000); return; }
  let admins = getAdmins();
  let target = admins.find(a=>a.user===username);
  if(!target || pw !== target.pass){ m.textContent='Wrong password! Admin not deleted.'; m.className='alert show error'; setTimeout(()=>{ m.textContent=''; m.className='alert'; }, 3000); return; }
  admins = admins.filter(a=>a.user!==username);
  saveAdmins(admins);
  try{ localStorage.removeItem(getVehiclesKeyFor(username)); localStorage.removeItem(getPassKeyFor(username)); localStorage.removeItem('parking_bookings_'+username); }catch(e){}
  pendingDeleteAdmin = null;
  document.getElementById('delAdminBox').style.display = 'none';
  document.getElementById('delAdminPass').value = '';
  renderAdminList();
  renderAdminSwitchList();
  m.textContent=username + ' deleted.'; m.className='alert show success'; setTimeout(()=>{ m.textContent=''; m.className='alert'; }, 3000);
}
function renderAdminList(){
  let el = document.getElementById('adminList');
  if(!el) return;
  let admins = getAdmins();
  let cur = getCurrentAdminName();
  el.innerHTML = '';
  admins.forEach(a=>{
    let div = document.createElement('div');
    div.className='admin-row';
    let isMe = a.user===cur;
    div.innerHTML = '<span>👤 <b>'+a.user+'</b>'+(isMe?'<span class="admin-you">You</span>':'')+'</span>' + (isMe?'':'<button class="admin-del" onclick="deleteAdmin(\''+a.user+'\')">Delete</button>');
    el.appendChild(div);
  });
}

let switchTarget = null;
function toggleAdminSwitch(e){
  if(e) e.stopPropagation();
  let box = document.getElementById('adminSwitchBox');
  let isOpen = box.style.display !== 'none';
  if(isOpen){ box.style.display='none'; return; }
  document.getElementById('adminSwitchLogin').style.display='none';
  document.getElementById('switchMsg').className='alert';
  switchTarget = null;
  renderAdminSwitchList();
  box.style.display='block';
}
function renderAdminSwitchList(){
  let el = document.getElementById('adminSwitchList');
  if(!el) return;
  let admins = getAdmins();
  let cur = getCurrentAdminName();
  el.innerHTML='';
  admins.forEach(a=>{
    let div = document.createElement('div');
    div.className='switch-row'+(a.user===cur?' active':'');
    div.innerHTML='<span>👤 <b>'+a.user+'</b>'+(a.user===cur?' <span class="admin-you">You</span>':'')+'</span>'+(a.user===cur?'<span style="font-size:12px;color:#166534;font-weight:700">✓ Current</span>':'<button class="switch-btn" onclick="event.stopPropagation();selectSwitchAdmin(\''+a.user+'\')">Switch</button>');
    div.onclick=(ev)=>{ ev.stopPropagation(); selectSwitchAdmin(a.user); };
    el.appendChild(div);
  });
}
function selectSwitchAdmin(username){
  let cur = getCurrentAdminName();
  if(username===cur){ document.getElementById('adminSwitchBox').style.display='none'; return; }
  switchTarget = username;
  document.getElementById('switchTargetName').textContent=username;
  document.getElementById('switchPass').value='';
  document.getElementById('switchMsg').className='alert';
  document.getElementById('adminSwitchLogin').style.display='block';
  setTimeout(()=>{ document.getElementById('switchPass').focus(); },50);
}
function doFastSwitch(){
  if(!switchTarget) return;
  let p = document.getElementById('switchPass').value;
  let msg = document.getElementById('switchMsg');
  if(!p){ msg.textContent='Enter password'; msg.className='alert show error'; return; }
  let admins = getAdmins();
  let found = admins.find(a=>a.user===switchTarget && a.pass===p);
  if(!found){ msg.textContent='Wrong Password!'; msg.className='alert show error'; return; }
  try{ sessionStorage.setItem('parking_logged_in','yes'); sessionStorage.setItem('parking_login_user', switchTarget); }catch(e){}
  document.getElementById('adminSwitchBox').style.display='none';
  document.getElementById('adminSwitchLogin').style.display='none';
  document.getElementById('switchPass').value='';
  switchTarget=null;
  showApp(found.user);
}
document.addEventListener('click', function(e){
  let box=document.getElementById('adminSwitchBox');
  let wrap=document.querySelector('.admin-switch-wrap');
  if(box && box.style.display!=='none' && wrap && !wrap.contains(e.target)){ box.style.display='none'; }
});

// ---------- DARK MODE ----------
function toggleDarkMode(){
  let on = document.body.classList.toggle('dark-mode');
  try{ localStorage.setItem('parking_dark_mode', on?'dark':'light'); }catch(e){}
  let b=document.getElementById('darkBtn'); if(b) b.textContent = on ? '☀️ Light' : '🌙 Dark';
}
function loadDarkMode(){
  try{
    let v = localStorage.getItem('parking_dark_mode');
    if(v==='dark'){ document.body.classList.add('dark-mode'); let b=document.getElementById('darkBtn'); if(b) b.textContent='☀️ Light'; }
  }catch(e){}
}
function checkAuthOnLoad(){
  let logged = false;
  try{ logged = sessionStorage.getItem('parking_logged_in') === 'yes'; }catch(e){}
  let user = getCurrentAdminName();
  if(logged){ showApp(user); }
  else {
    document.getElementById('loginPage').style.display='flex';
    document.getElementById('appWrap').style.display='none';
    document.getElementById('loginUser').value='';
  }
}

// ---------- MONTHLY PASS ----------
function getPassKey(){ return 'parking_passes_' + getCurrentAdminName(); }
function getPassKeyFor(u){ return 'parking_passes_' + u; }
let monthlyPasses = [];
function loadPasses(){
  try{ let arr=JSON.parse(localStorage.getItem(getPassKey())||'[]'); if(Array.isArray(arr)) monthlyPasses=arr; else monthlyPasses=[]; }catch(e){ monthlyPasses=[]; }
  return monthlyPasses;
}
function savePasses(){ try{ localStorage.setItem(getPassKey(), JSON.stringify(monthlyPasses)); }catch(e){} }
function passMonthlyRate(type){ if(type==='Bike') return 1000; if(type==='Car') return 3000; if(type==='Truck') return 5000; if(type==='Bus') return 6000; if(type==='Electric Car') return 3500; return 3000; }
function passTotal(type, months){ let base=passMonthlyRate(type)*months; if(months===3) base=Math.round(base*0.95); if(months===6) base=Math.round(base*0.90); return base; }
function updatePassPrice(){
  let t=document.getElementById('passType'); let m=document.getElementById('passMonths'); let box=document.getElementById('passPriceBox');
  if(!t||!m||!box) return;
  let total=passTotal(t.value, parseInt(m.value||'1'));
  box.textContent='Total: Rs. '+total+'  •  '+t.value+'  •  '+m.value+' Month(s)';
}
function getActivePass(plate, type){
  if(!plate) return null;
  let now=new Date();
  return monthlyPasses.find(p=>p.plate===plate.toUpperCase() && (!type || p.type===type) && new Date(p.expiry) >= now && p.status==='Active') || null;
}
function checkPassHint(){
  let el=document.getElementById('passHint'); if(!el) return;
  let plate=(document.getElementById('plate').value||'').trim().toUpperCase();
  let typeEl=document.getElementById('vtype'); let type=typeEl?typeEl.value:'';
  if(!plate){ el.innerHTML=''; return; }
  let p=getActivePass(plate, type);
  if(p){ el.innerHTML='<div style="padding:8px;background:#dcfce7;border-radius:8px;font-weight:700;color:#166534;font-size:13px">🎫 Monthly Pass Active - '+p.owner+' • Expiry: '+fmt(p.expiry)+' • Entry / Exit FREE</div>'; }
  else { el.innerHTML=''; }
}
function addMonthlyPass(){
  let owner=(document.getElementById('passOwner').value||'').trim();
  let plate=(document.getElementById('passPlate').value||'').trim().toUpperCase();
  let type=document.getElementById('passType').value;
  let months=parseInt(document.getElementById('passMonths').value||'1');
  let msg=document.getElementById('passMsg');
  if(!owner||!plate){ msg.textContent='Enter the Owner Name and Vehicle Plate Number.'; msg.className='alert show error'; setTimeout(()=>{msg.className='alert'},3000); return; }
  if(getActivePass(plate)){ msg.textContent='This vehicle already has an active Monthly Pass.'; msg.className='alert show error'; setTimeout(()=>{msg.className='alert'},3000); return; }
  let start=new Date(); let expiry=new Date(start.getTime()+months*30*24*3600000);
  let total=passTotal(type, months);
  monthlyPasses.unshift({id:'PASS-'+(1000+monthlyPasses.length+1), owner, plate, type, months, total, start:start.toISOString(), expiry:expiry.toISOString(), status:'Active'});
  savePasses();
  document.getElementById('passOwner').value=''; document.getElementById('passPlate').value=''; updatePassPrice();
  msg.textContent='✅ Monthly Pass added! Rs. '+total+' • Expiry: '+fmt(expiry); msg.className='alert show success'; setTimeout(()=>{msg.className='alert'},3000);
  renderPasses(); renderAnalytics();
}
function deletePass(id){ monthlyPasses=monthlyPasses.filter(p=>p.id!==id); savePasses(); renderPasses(); renderAnalytics(); }
function renderPasses(){
  let el=document.getElementById('passesList'); if(!el) return;
  if(!monthlyPasses.length){ el.innerHTML='<p style="color:#64748b">No monthly passes are available..</p>'; return; }
  el.innerHTML='';
  monthlyPasses.forEach(p=>{
    let expired=new Date(p.expiry) < new Date();
    let div=document.createElement('div'); div.className='pass-card';
    div.innerHTML='<div style="display:flex;justify-content:space-between"><b>'+p.plate+' - '+p.type+'</b><span class="badge '+(expired?'exited':'parked')+'">'+(expired?'Expired':'Active')+'</span></div><p style="margin-top:6px;font-size:13px">'+p.owner+' • '+p.months+' Month • Rs. '+p.total+'<br>Expiry: '+fmt(p.expiry)+'</p><button class="btn3" onclick="deletePass(\''+p.id+'\')">Delete</button>';
    el.appendChild(div);
  });
}

// ---------- BOOKINGS ----------
function getBookingKey(){ return 'parking_bookings_' + getCurrentAdminName(); }
let bookings = [];
function loadBookings(){
  try{ let arr=JSON.parse(localStorage.getItem(getBookingKey())||'[]'); if(Array.isArray(arr)) bookings=arr; else bookings=[]; }catch(e){ bookings=[]; }
  return bookings;
}
function saveBookings(){ try{ localStorage.setItem(getBookingKey(), JSON.stringify(bookings)); }catch(e){} }
function isSlotBooked(slot){
  let now=new Date();
  return bookings.some(b=>b.slot===slot && b.status==='Booked' && new Date(b.date+'T'+(b.time||'10:00')) >= new Date(now.getTime()-2*3600000));
}
function updateBookingSlots(){
  let sel=document.getElementById('bookSlot'); if(!sel) return;
  let cur=sel.value;
  sel.innerHTML='';
  for(let i=1;i<=50;i++){
    if(vehicles.some(v=>v.slot===i && v.status==='Parked')) continue;
    if(isSlotBooked(i)) continue;
    let opt=document.createElement('option'); opt.value=i; opt.textContent='Slot '+i; sel.appendChild(opt);
  }
  if(cur) sel.value=cur;
  if(!sel.options.length){ let o=document.createElement('option'); o.textContent='Koi slot free nahi'; sel.appendChild(o); }
}
function addBooking(){
  let owner=(document.getElementById('bookOwner').value||'').trim();
  let plate=(document.getElementById('bookPlate').value||'').trim().toUpperCase();
  let type=document.getElementById('bookType').value;
  let date=document.getElementById('bookDate').value;
  let time=document.getElementById('bookTime').value||'10:00';
  let slot=parseInt(document.getElementById('bookSlot').value);
  let msg=document.getElementById('bookMsg');
  if(!owner||!plate||!date||!slot){ msg.textContent='Please fill in all required fields.'; msg.className='alert show error'; setTimeout(()=>{msg.className='alert'},3000); return; }
  if(isSlotBooked(slot)){ msg.textContent='This slot is already Booked.'; msg.className='alert show error'; setTimeout(()=>{msg.className='alert'},3000); return; }
  bookings.unshift({id:'BOOK-'+(1000+bookings.length+1), owner, plate, type, date, time, slot, status:'Booked'});
  saveBookings();
  document.getElementById('bookOwner').value=''; document.getElementById('bookPlate').value='';
  msg.textContent='✅ Slot '+slot+' booked! '+date+' • '+time; msg.className='alert show success'; setTimeout(()=>{msg.className='alert'},3000);
  renderBookings(); updateBookingSlots(); renderSlots();
}
function cancelBooking(id){ bookings=bookings.filter(b=>b.id!==id); saveBookings(); renderBookings(); updateBookingSlots(); renderSlots(); }
function parkBookedVehicle(id){
  let b=bookings.find(x=>x.id===id); if(!b) return;
  document.getElementById('owner').value=b.owner; document.getElementById('plate').value=b.plate; document.getElementById('vtype').value=b.type; document.getElementById('slotInput').value='Slot '+b.slot;
  showPage('park', document.querySelectorAll('nav button')[1]);
  try{ updateSlotReco(); checkPassHint(); }catch(e){}
  showMsg('parkMsg','Booking details loaded successfully. Click "Park Vehicle" to assign a parking slot automatically. '+b.slot,true);
}
function renderBookings(){
  let el=document.getElementById('bookingsList'); if(!el) return;
  let upcoming=bookings.filter(b=>b.status==='Booked');
  if(!upcoming.length){ el.innerHTML='<p style="color:#64748b">No bookings yet.</p>'; return; }
  el.innerHTML='';
  upcoming.forEach(b=>{
    let div=document.createElement('div'); div.className='booking-card';
    div.innerHTML='<b>Slot '+b.slot+' - '+b.plate+' - '+b.type+'</b><p style="margin-top:6px;font-size:13px">'+b.owner+'<br>'+b.date+' • '+b.time+'</p><div style="display:flex;gap:8px;margin-top:8px"><button class="btn2" onclick="parkBookedVehicle(\''+b.id+'\')">🚗 Park Now</button><button class="btn3" onclick="cancelBooking(\''+b.id+'\')">Cancel</button></div>';
    el.appendChild(div);
  });
}

// ---------- ANALYTICS ----------
function renderAnalytics(){
  let box=document.getElementById('analyticsBox'); if(!box) return;
  let today=new Date().toDateString();
  let todayVehicles=vehicles.filter(v=>new Date(v.entry).toDateString()===today);
  let todayExited=vehicles.filter(v=>v.exit && new Date(v.exit).toDateString()===today);
  let todayRev=todayExited.reduce((s,v)=>s+(v.charges||0),0);
  let parked=vehicles.filter(v=>v.status==='Parked').length;
  let occ=Math.round(parked/50*100);
  let activePasses=monthlyPasses.filter(p=>new Date(p.expiry)>=new Date() && p.status==='Active').length;
  box.innerHTML='<div class="analytic-row"><span>Today Entries</span><b>'+todayVehicles.length+'</b></div><div class="analytic-row"><span>Today Revenue</span><b>Rs. '+todayRev+'</b></div><div class="analytic-row"><span>Occupancy</span><b>'+parked+'/50 ('+occ+'%)</b></div><div class="analytic-row"><span>Active Monthly Passes</span><b>'+activePasses+'</b></div><div class="analytic-row"><span>Upcoming Bookings</span><b>'+bookings.filter(b=>b.status==='Booked').length+'</b></div>';
  let buckets=[{label:'Morning (6-12)',min:6,max:12,c:0},{label:'Afternoon (12-18)',min:12,max:18,c:0},{label:'Evening (18-24)',min:18,max:24,c:0},{label:'Night (0-6)',min:0,max:6,c:0}];
  vehicles.forEach(v=>{ let h=new Date(v.entry).getHours(); let b=buckets.find(x=>h>=x.min && h<x.max); if(b) b.c++; });
  let maxC=Math.max(1, ...buckets.map(b=>b.c));
  let chart=document.getElementById('hourChart');
  if(chart){ chart.innerHTML='<h3 style="font-size:15px;margin-bottom:8px">###Peak Hours – When Do Most Vehicles Arrive?</h3>'+buckets.map(b=>'<div class="hour-bar"><div class="hour-label"><span>'+b.label+'</span><b>'+b.c+' vehicles</b></div><div class="hour-track"><div class="hour-fill" style="width:'+Math.round(b.c/maxC*100)+'%"></div></div></div>').join(''); }
  let peak=buckets.slice().sort((a,b)=>b.c-a.c)[0];
  let peakEl=document.getElementById('peakHourText'); if(peakEl) peakEl.textContent='🔥 Peak Time: '+peak.label+' ('+peak.c+' vehicles)';
}

// ---------- REPORTS DOWNLOAD ----------
function vehiclesToCSV(list){
  let rows=[['Ticket','Plate','Owner','Type','Slot','Entry','Exit','Status','Charges','Payment Method']];
  list.forEach(v=>{ rows.push([v.id, v.plate, v.owner, v.type, v.slot, new Date(v.entry).toLocaleString(), v.exit?new Date(v.exit).toLocaleString():'-', v.status, v.charges||0, v.paymentMethod|| (v.status==='Exited'?'Cash':'-')]); });
  return rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n');
}
function downloadFile(name, content){
  let blob=new Blob([content],{type:'text/csv'}); let a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href), 1000);
}
function downloadCSV(){ downloadFile('parking-full-report.csv', vehiclesToCSV(vehicles)); }
function downloadTodayCSV(){ let t=new Date().toDateString(); let list=vehicles.filter(v=>new Date(v.entry).toDateString()===t || (v.exit && new Date(v.exit).toDateString()===t)); downloadFile('parking-today-report.csv', vehiclesToCSV(list)); }
function downloadShiftReport(){
  let admin=getCurrentAdminName();
  let rev=vehicles.filter(v=>v.status==='Exited').reduce((s,v)=>s+(v.charges||0),0);
  let txt='SHIFT REPORT - Admin: '+admin+'\nDate: '+new Date().toLocaleString()+'\nTotal Vehicles: '+vehicles.length+'\nCurrently Parked: '+vehicles.filter(v=>v.status==='Parked').length+'\nTotal Revenue: Rs. '+rev+'\n\n';
  txt += vehiclesToCSV(vehicles);
  downloadFile('shift-report-'+admin+'.csv', txt);
  let el=document.getElementById('shiftReportText'); if(el) el.textContent='✅ Shift report download ho gayi - Admin: '+admin+' • Revenue: Rs. '+rev;
}

let vehicles = loadVehiclesForCurrentAdmin();
if(vehicles.length===0){
  // Only send demo data on very first run - new admins start empty with 50 free slots
  let hasAnyData = false;
  try{ for(let i=0;i<localStorage.length;i++){ if(localStorage.key(i) && localStorage.key(i).indexOf('parking_data_')===0){ hasAnyData=true; break; } } }catch(e){}
  let hasOld = false;
  try{ hasOld = !!JSON.parse(localStorage.getItem('parking_v2') || 'null'); }catch(e){}
  if(!hasAnyData && !hasOld){
    let now = new Date();
    let mk = (id,plate,owner,type,slot,hrs,phone)=>{ let e=new Date(now.getTime()-hrs*3600000); return {id,plate,owner,type,slot,entry:e.toISOString(),exit:null,charges:0,status:'Parked',phone} };
    vehicles=[mk('PKT-1001','LEA-123','XYZ','Car',5,2,'0300-1111111'),mk('PKT-1002','GG-456','Ayesha Khan','Bike',12,1,'0300-2222222'),mk('PKT-1003','LXR-789','Ali Raza','Truck',32,3,'0300-3333333'),mk('PKT-1004','LEB-321','Fatima Noor','Electric Car',45,1.5,'0300-4444444'),mk('PKT-1005','GG-999','Hamza Ali','Car',8,4,'0300-5555555'),mk('PKT-1006','LEA-555','Sara Ahmed','Bike',15,0.5,'0300-6666666'),mk('PKT-1007','LHR-777','Usman Malik','Bus',40,2,'0300-7777777'),mk('PKT-1008','GG-111','Maheen','Car',3,1,'0300-8888888')];
    save();
  }
}
function save(){ try{localStorage.setItem(getVehiclesKey(), JSON.stringify(vehicles));}catch(e){} }
function rates(t){ if(t==='Bike') return 50; if(t==='Car') return 100; if(t==='Truck') return 200; if(t==='Bus') return 250; if(t==='Electric Car') return 120; if(t==='Emergency') return 0; return 100; }
function fmt(d){ return new Date(d).toLocaleString('en-PK',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}); }
function showPage(id,btn){ document.querySelectorAll('.section').forEach(s=>s.classList.remove('active')); document.getElementById(id).classList.add('active'); document.querySelectorAll('nav button').forEach(b=>b.classList.remove('active')); if(btn) btn.classList.add('active'); renderAll(); }
function showMsg(id,txt,ok){ let el=document.getElementById(id); el.textContent=txt; el.className='alert show '+(ok?'success':'error'); setTimeout(()=>{el.className='alert'},4000); }
function isVIPSlot(s){ return s>=21 && s<=23; }
function freeSlot(allowVIP){ for(let i=2;i<=50;i++){ if(isVIPSlot(i) && !allowVIP) continue; if(!vehicles.some(v=>v.slot===i && v.status==='Parked') && !isSlotBooked(i)) return i; } if(!vehicles.some(v=>v.slot===1 && v.status==='Parked') && !isSlotBooked(1)) return 1; return null; }
function isSlotFree(s){ return !vehicles.some(v=>v.slot===s && v.status==='Parked') && !isSlotBooked(s); }
function recommendSlot(type, allowVIP){ if(type==='Emergency'){ if(isSlotFree(1)) return 1; return freeSlot(allowVIP); } if(type==='Electric Car'){ for(let i=44;i<=50;i++){ if(isSlotFree(i)) return i; } } if(type==='Truck'||type==='Bus'){ for(let i=31;i<=43;i++){ if(isSlotFree(i)) return i; } } if(type==='Bike'){ for(let i=2;i<=20;i++){ if(isSlotFree(i)) return i; } } if(type==='Car'){ if(allowVIP){ for(let i=21;i<=23;i++){ if(isSlotFree(i)) return i; } } for(let i=2;i<=30;i++){ if(isVIPSlot(i) && !allowVIP) continue; if(isSlotFree(i)) return i; } } return freeSlot(allowVIP); }
function updateSlotReco(){ let sel=document.getElementById('vtype'); let el=document.getElementById('slotReco'); if(!sel||!el) return; let t=sel.value; let s=recommendSlot(t); if(!s){ el.innerHTML='⚠️ Parking Full! Koi slot khaali nahi.'; return; } let note=t==='Emergency'?'Priority Slot 1 - FREE':t==='Electric Car'?'Electric Charging Area (44-50)':(t==='Truck'||t==='Bus')?'Large Slot Area (31-43)':t==='Bike'?'Small Slot Area (2-20)':'Standard Slot (2-30)'; el.innerHTML='💡 Recommended Slot: <b>Slot '+s+'</b> • '+note; }
function normPhone(s){ return (s||'').replace(/\D/g,''); }
function receiptUrl(v){ try{ let data={id:v.id,plate:v.plate,owner:v.owner,type:v.type,slot:v.slot,entry:v.entry,exit:v.exit||null,charges:v.charges||0,status:v.status,charged:!!v.charged}; let b64=btoa(unescape(encodeURIComponent(JSON.stringify(data)))); let base=(window.location.href||'').split('?')[0].split('#')[0]; return base+'?receipt='+encodeURIComponent(b64); }catch(e){ return v.id+' | '+v.plate+' | Slot '+v.slot; } }
function qrUrl(v){ return 'https://api.qrserver.com/v1/create-qr-code/?size=120x120&data='+encodeURIComponent(receiptUrl(v)); }
function getPromoDiscountAmount(subtotal, promo){ if(!promo) return 0; if(promo.type==='percent') return Math.round(subtotal*promo.value/100); if(promo.type==='flat') return Math.min(promo.value, subtotal); return 0; }
function calcBill(v, charged){ let entry=new Date(v.entry); let now=v.exit?new Date(v.exit):new Date(); let hrs=Math.max(1, Math.ceil((now-entry)/3600000)); let isMonthly = !!v.monthlyPass; try{ if(!isMonthly && getActivePass(v.plate, v.type)) isMonthly=true; }catch(e){} let base=isMonthly?0:hrs*rates(v.type); if(v.type==='Emergency') base=0; let extra=(v.type==='Electric Car' && charged && !isMonthly)?50:0; let subtotal=base+extra; let discount=0; let promoCode=''; if(v.discount!=null && v.discount>0){ discount=v.discount; promoCode=v.promoCode||''; } else if(typeof currentPromo!=='undefined' && currentPromo && v && typeof currentExit!=='undefined' && currentExit && currentExit.id===v.id){ discount=getPromoDiscountAmount(subtotal, currentPromo); promoCode=currentPromo.code; } else if(v.promoCode && v.discount){ discount=v.discount; promoCode=v.promoCode; } let total=Math.max(0, subtotal-discount); return {hrs:hrs, base:base, extra:extra, discount:discount, promoCode:promoCode, total:total, entry:entry, now:now}; }
function openReceiptWindow(inner){ doPrint(inner); }
function doPrint(inner){ let pa=document.getElementById('printArea'); if(!pa) return; pa.innerHTML='<div class="receipt-box">'+inner+'</div>'; document.body.classList.add('printing'); setTimeout(function(){ window.print(); setTimeout(function(){ document.body.classList.remove('printing'); pa.innerHTML=''; }, 400); }, 120); }
let qrReceiptData=null;
function decodeReceiptParam(){ try{ let p=new URLSearchParams(window.location.search); let r=p.get('receipt'); if(!r) return null; let json=decodeURIComponent(escape(atob(decodeURIComponent(r)))); return JSON.parse(json); }catch(e){ return null; } }
function showQRReceipt(){ let data=decodeReceiptParam(); if(!data) return; qrReceiptData=data; let v={id:data.id,plate:data.plate,owner:data.owner,type:data.type,slot:data.slot,entry:data.entry,exit:data.exit||null,charges:data.charges||0,charged:!!data.charged,status:data.status||'Parked'}; let isExit=v.status==='Exited'; let b=calcBill(v, !!v.charged); let inner=receiptInner(v, isExit, b, !!v.charged); let overlay=document.getElementById('qrReceiptOverlay'); let content=document.getElementById('qrReceiptContent'); if(overlay&&content){ content.innerHTML='<div class="receipt-box">'+inner+'</div>'; overlay.style.display='flex'; } }
function printQRReceipt(){ if(!qrReceiptData) return; let d=qrReceiptData; let v={id:d.id,plate:d.plate,owner:d.owner,type:d.type,slot:d.slot,entry:d.entry,exit:d.exit||null,charges:d.charges||0,charged:!!d.charged,status:d.status||'Parked'}; let b=calcBill(v, !!v.charged); doPrint(receiptInner(v, v.status==='Exited', b, !!v.charged)); }
function closeQRReceipt(){ let o=document.getElementById('qrReceiptOverlay'); if(o) o.style.display='none'; try{ let url=window.location.href.split('?')[0]; window.history.replaceState({},'',url); }catch(e){} qrReceiptData=null; }
function receiptInner(v, isExit, b, charged){ let rows='<tr><td>Ticket ID</td><td><b>'+v.id+'</b></td></tr><tr><td>Owner</td><td><b>'+v.owner+'</b></td></tr><tr><td>Vehicle</td><td><b>'+v.plate+' - '+v.type+'</b></td></tr><tr><td>Slot</td><td><b>'+v.slot+'</b></td></tr><tr><td>Entry</td><td><b>'+fmt(b.entry)+'</b></td></tr>'; if(isExit){ rows+='<tr><td>Exit</td><td><b>'+fmt(b.now)+'</b></td></tr><tr><td>Total Hours</td><td><b>'+b.hrs+' hour(s)</b></td></tr><tr><td>Rate</td><td><b>Rs. '+rates(v.type)+' / hr</b></td></tr>'; if(b.extra) rows+='<tr><td>Charging Fee</td><td><b>Rs. 50</b></td></tr>'; if(b.discount) rows+='<tr><td>Discount '+(b.promoCode?'('+b.promoCode+')':'')+'</td><td><b>- Rs. '+b.discount+'</b></td></tr>'; if(v.monthlyPass) rows+='<tr><td>Monthly Pass</td><td><b>🎫 FREE - Monthly Member</b></td></tr>'; rows+='<tr><td>Payment</td><td><b>'+(v.paymentMethod||'Cash')+'</b></td></tr>'; rows+='<tr><td>Total Paid</td><td><b>Rs. '+b.total+'</b></td></tr>'; } else { rows+='<tr><td>Rate</td><td><b>'+(v.type==='Emergency'?'FREE - Emergency Priority':'Rs. '+rates(v.type)+' / hr')+'</b></td></tr><tr><td>Status</td><td><b>Parked - Pay on Exit</b></td></tr>'; } return '<h2>🅿️ Smart Parking</h2><p class=c>Digital Parking Receipt</p><table>'+rows+'</table><img src="'+qrUrl(v)+'"><p class=c style="font-size:12px;color:#888">Thank you! Drive Safe.</p>'; }
function printReceiptFor(id){ let v=vehicles.find(x=>x.id===id); if(!v) return; let isExit=v.status==='Exited'; let b=calcBill(v, !!v.charged); openReceiptWindow(receiptInner(v, isExit, b, !!v.charged)); }
function printExitBill(){ if(!currentExit) return; let v=currentExit; let b=calcBill(v, currentExitCharged); openReceiptWindow(receiptInner(v, true, b, currentExitCharged)); }
function parkVehicle(){
  let owner=document.getElementById('owner').value.trim();
  let plate=document.getElementById('plate').value.trim().toUpperCase();
  let type=document.getElementById('vtype').value;
  let phone=document.getElementById('phone').value.trim();
  if(!owner||!plate){ showMsg('parkMsg','Please enter Owner Name and Vehicle Plate.',false); return; }
  if(vehicles.some(v=>v.plate===plate && v.type===type && v.status==='Parked')){ showMsg('parkMsg','This vehicle ('+plate+' - '+type+') is already parked!',false); return; }
  let activePassEarly = getActivePass(plate, type);
  let allowVIP = !!activePassEarly;
  let slot=null;
  let slotInputVal=(document.getElementById('slotInput').value||'').replace(/[^0-9]/g,'');
  let wantedSlot=slotInputVal?parseInt(slotInputVal):null;
  let myBooking = wantedSlot ? bookings.find(b=>b.slot===wantedSlot && b.plate===plate && b.status==='Booked') : null;
  if(myBooking){ slot=wantedSlot; }
  else if(wantedSlot && isSlotFree(wantedSlot)){
    if(isVIPSlot(wantedSlot) && !allowVIP){ showMsg('parkMsg','Slot '+wantedSlot+' This is a VIP slot reserved exclusively for Monthly Pass holders. Please select another parking slot.',false); return; }
    slot=wantedSlot;
  }
  else { slot=recommendSlot(type, allowVIP); }
  if(!slot){ showMsg('parkMsg','Parking Full! No slot available.',false); return; }
  let id='PKT-'+(1000+vehicles.length+1+Math.floor(Math.random()*10));
  let entry=new Date();
  let activePass = activePassEarly;
  let rec={id,plate,owner,type,slot,entry:entry.toISOString(),exit:null,charges:0,status:'Parked',phone, monthlyPass: !!activePass, paymentMethod: activePass ? 'Monthly Pass' : ''};
  vehicles.unshift(rec); save();
  document.getElementById('slotInput').value='Slot '+slot;
  document.getElementById('ticketBox').innerHTML='<div class="bill"><div><span>Ticket ID</span><b>'+id+'</b></div><div><span>Monthly Pass</span><b>'+(activePass?'🎫 Active - FREE':'No')+'</b></div><div><span>Owner</span><b>'+owner+'</b></div><div><span>Vehicle</span><b>'+plate+' - '+type+'</b></div><div><span>Slot</span><b>'+slot+'</b></div><div><span>Entry Time</span><b>'+fmt(entry)+'</b></div><div><span>Rate</span><b>'+(type==='Emergency'?'FREE - Emergency Priority':'Rs. '+rates(type)+' / hour')+'</b></div></div><div class="qr-box"><img src="'+qrUrl(rec)+'"></div><p style="margin-top:10px;color:#16a34a;font-weight:700">✅ Vehicle Parked Successfully!</p><button class="btn2" onclick="printReceiptFor(\''+id+'\')">🖨️ Print Receipt</button>'; updateSlotReco();
  showMsg('parkMsg', activePass ? '🎫 Monthly Pass - FREE Parking! Slot '+slot+' | Ticket '+id : 'Vehicle parked! Slot '+slot+' | Ticket '+id,true);
  document.getElementById('owner').value=''; document.getElementById('plate').value=''; document.getElementById('slotInput').value=''; try{ document.getElementById('passHint').innerHTML=''; }catch(e){}
  try{ let bk=bookings.find(b=>b.slot===slot && b.plate===plate && b.status==='Booked'); if(bk){ bk.status='Parked'; saveBookings(); } }catch(e){}
  renderAll();
}
let currentExit=null;
let currentExitCharged=false;
let currentPaymentMethod='Cash';
let currentPromo=null;
let slotFilter='All';
const PROMOS={STUDENT10:{type:'percent',value:10},VIP20:{type:'percent',value:20},NEW50:{type:'flat',value:50}};
function setSlotFilter(f){ slotFilter=f; renderSlots(); }
function liveDuration(entry){ let ms=new Date()-new Date(entry); if(ms<0) ms=0; let mins=Math.floor(ms/60000); let h=Math.floor(mins/60); let m=mins%60; if(h===0 && m===0) return 'Abhi abhi'; if(h===0) return m+'m'; return h+'h '+m+'m'; }
function applyPromo(){ let inp=document.getElementById('promoInput'); let msg=document.getElementById('promoMsg'); let code=(inp?inp.value.trim().toUpperCase():''); if(!code){ if(msg){ msg.textContent='Write Promo Code.'; msg.className='alert show error'; } return; } if(!PROMOS[code]){ currentPromo=null; if(msg){ msg.textContent='Wrong promo code! Try STUDENT10, VIP20, NEW50.'; msg.className='alert show error'; } renderExitBill(); return; } if(!currentExit){ if(msg){ msg.textContent='Search for the vehicle first, then apply the promo code.'; msg.className='alert show error'; } return; } currentPromo={code:code, type:PROMOS[code].type, value:PROMOS[code].value}; if(msg){ msg.textContent='✅ Promo '+code+' applied! '+(currentPromo.type==='percent'?currentPromo.value+'% OFF':'Rs. '+currentPromo.value+' OFF'); msg.className='alert show success'; setTimeout(()=>{ msg.className='alert'; },3000); } renderExitBill(); }
function setPaymentMethod(m){ currentPaymentMethod=m; renderExitBill(); }
function searchExit(){
  let q=document.getElementById('searchExit').value.trim().toUpperCase();
  if(!q){ showMsg('exitMsg','Enter Plate, Ticket ID or Phone',false); return; }
  let qPhone=normPhone(q);
  let matches=vehicles.filter(x=>((x.plate===q||x.id===q||(qPhone && normPhone(x.phone)===qPhone)) && x.status==='Parked'));
  if(!matches.length){ showMsg('exitMsg','Vehicle not found or already exited.',false); document.getElementById('billBox').innerHTML='<p>Not found. Check All Records.</p>'; return; }
  if(matches.length>1){ let list=matches.map(m=>'<button class="btn2" style="margin:4px 4px 0 0" onclick="setCurrentExitById(\''+m.id+'\')">'+m.plate+' - '+m.type+' • Slot '+m.slot+' • '+m.id+'</button>').join(''); document.getElementById('billBox').innerHTML='<p style="font-weight:700">Two vehicles with the same plate number are currently parked. Which one would you like to check out?</p>'+list; return; }
  let v=matches[0];
  currentExit=v;
  currentExitCharged=false; currentPromo=null; try{ let pi=document.getElementById('promoInput'); if(pi) pi.value=''; }catch(e){}
  renderExitBill();
}
function setCurrentExitById(id){ let v=vehicles.find(x=>x.id===id && x.status==='Parked'); if(!v) return; currentExit=v; currentExitCharged=false; renderExitBill(); }
function renderExitBill(){
  if(!currentExit) return;
  let v=currentExit;
  let entry=new Date(v.entry); let now=new Date(); let hrs=Math.max(1, Math.ceil((now-entry)/3600000));
  let isMonthly = !!getActivePass(v.plate, v.type);
  let base=isMonthly?0:hrs*rates(v.type); if(v.type==='Emergency') base=0; let extra=(v.type==='Electric Car' && currentExitCharged && !isMonthly)?50:0; let subtotal=base+extra; let discount=isMonthly?0:getPromoDiscountAmount(subtotal, currentPromo); let total=Math.max(0, subtotal-discount);
  v._calcDiscount=discount;
  let chargeQ = '';
  if(v.type==='Electric Car'){
    chargeQ = '<div style="margin-top:12px;padding:12px;background:#fff7ed;border:1px dashed #f97316;border-radius:10px"><b>Car Charged?</b><div style="display:flex;gap:8px"><button class="btn2" style="background:'+(currentExitCharged?'#16a34a':'#0f172a')+'" onclick="setCharging(true)">✅ Yes, Charged (+ Rs. 50)</button><button class="btn3" style="background:'+(!currentExitCharged?'#16a34a':'#e2e8f0')+'" onclick="setCharging(false)">❌ No, Not Charged</button></div><p style="font-size:13px;margin-top:8px">Selected: <b>'+(currentExitCharged?'Yes - Charging Rs. 50 added':'No - No charging fee')+'</b></p></div>';
  }
  let overstayHtml = hrs>=6 ? '<div style="padding:10px;background:#fee2e2;border:1px solid #f87171;border-radius:9px;font-weight:700;color:#991b1b;margin-bottom:10px">⚠️ Overstay! This vehicle has been parked for '+hrs+' hours (6+ hours).</div>' : '';
  let emergHtml = v.type==='Emergency' ? '<div style="padding:10px;background:#dbeafe;border:1px solid #93c5fd;border-radius:9px;font-weight:700;color:#1e40af;margin-bottom:10px">🚑 Emergency Vehicle - FREE Priority Parking</div>' : '';
  let monthlyHtml = isMonthly ? '<div style="padding:10px;background:#dcfce7;border:1px solid #86efac;border-radius:9px;font-weight:700;color:#166534;margin-bottom:10px">🎫 Monthly Pass - FREE • No charges</div>' : '';
  let payHtml = isMonthly ? '' : '<div style="margin-top:12px"><b>Payment Method</b><div class="pay-row"><div class="pay-opt '+(currentPaymentMethod==='Cash'?'selected':'')+'" onclick="setPaymentMethod(\'Cash\')">💵 Cash</div><div class="pay-opt '+(currentPaymentMethod==='JazzCash'?'selected':'')+'" onclick="setPaymentMethod(\'JazzCash\')">📱 JazzCash</div><div class="pay-opt '+(currentPaymentMethod==='EasyPaisa'?'selected':'')+'" onclick="setPaymentMethod(\'EasyPaisa\')">📱 EasyPaisa</div><div class="pay-opt '+(currentPaymentMethod==='Card'?'selected':'')+'" onclick="setPaymentMethod(\'Card\')">💳 Card</div></div><p style="font-size:13px;margin-top:6px">Selected: <b>'+currentPaymentMethod+'</b></p></div>';
  document.getElementById('billBox').innerHTML=overstayHtml+emergHtml+monthlyHtml+'<div class="bill"><div><span>Ticket</span><b>'+v.id+'</b></div><div><span>Vehicle</span><b>'+v.plate+' - '+v.type+'</b></div><div><span>Owner</span><b>'+v.owner+'</b></div><div><span>Slot</span><b>'+v.slot+'</b></div><div><span>Entry</span><b>'+fmt(entry)+'</b></div><div><span>Exit</span><b>'+fmt(now)+'</b></div><div><span>Total Hours</span><b>'+hrs+' hour(s)</b></div><div><span>Rate</span><b>'+(v.type==='Emergency'?'FREE':'Rs. '+rates(v.type)+' / hr')+'</b></div>'+(extra?'<div><span>Charging Fee</span><b>Rs. 50</b></div>':'')+(discount?'<div><span>Discount '+(currentPromo?('('+currentPromo.code+')'):'')+'</span><b>- Rs. '+discount+'</b></div>':'')+'<div><span>Total Bill</span><b>Rs. '+total+'</b></div></div>'+chargeQ+payHtml+'<div class="qr-box"><img src="'+qrUrl(v)+'"></div><div style="display:flex;gap:8px;margin-top:12px"><button class="btn" style="margin-top:0" onclick="payExit('+total+','+hrs+')">Pay Rs. '+total+' & Exit</button><button class="btn2" onclick="printExitBill()">🖨️ Print Receipt</button></div>';
}
function setCharging(val){ currentExitCharged = !!val; renderExitBill(); }
function payExit(total,hrs){
  if(!currentExit) return;
  let exitedId = currentExit.id; let exitedSlot = currentExit.slot;
  currentExit.charged = currentExitCharged; currentExit.status='Exited'; currentExit.exit=new Date().toISOString(); currentExit.charges=total; currentExit.discount=currentExit._calcDiscount||0; currentExit.promoCode=currentPromo?currentPromo.code:''; currentExit.paymentMethod = getActivePass(currentExit.plate, currentExit.type) ? 'Monthly Pass' : currentPaymentMethod; currentPromo=null; try{ let pi=document.getElementById('promoInput'); if(pi) pi.value=''; }catch(e){}
  save(); document.getElementById('billBox').innerHTML='<p style="color:#16a34a;font-weight:800;font-size:16px">✅ Payment Successful! Vehicle Exited.</p><p style="margin-top:8px">Slot '+exitedSlot+' is now free. Total Paid: Rs. '+total+' • Payment: '+currentPaymentMethod+'</p><div style="display:flex;gap:8px;margin-top:12px"><button class="btn2" onclick="undoExit(\''+exitedId+'\')">↩ Undo Exit - Park Again</button><button class="btn2" onclick="printReceiptFor(\''+exitedId+'\')">🖨️ Print Receipt</button></div>';
  currentExit=null; renderAll();
}
function undoExit(id){
  let v = vehicles.find(x=>x.id===id);
  if(!v || v.status!=='Exited') return;
  let occupied = vehicles.some(x=>x.id!==id && x.slot===v.slot && x.status==='Parked');
  if(occupied){
    let ns = freeSlot();
    if(!ns){ alert('No free slot to restore this vehicle.'); return; }
    v.slot = ns;
  }
  v.status='Parked'; v.exit=null; v.charges=0;
  save(); renderAll();
  document.getElementById('billBox').innerHTML='<p style="color:#16a34a;font-weight:800;font-size:16px">↩ Exit reversed! Vehicle is Parked again.</p><p style="margin-top:8px">'+v.plate+' - Slot '+v.slot+' • Entry: '+fmt(v.entry)+'</p>';
}
function renderSlots(){
  let g=document.getElementById('slotsGrid'); if(!g) return; g.innerHTML='';
  let parkedCount=vehicles.filter(v=>v.status==='Parked').length;
  let zoneEl=document.getElementById('slotZoneInfo');
  if(zoneEl){ zoneEl.textContent='Showing: '+slotFilter+' • Available: '+(50-parkedCount)+' • Occupied: '+parkedCount+' • VIP Slots 21-23 Only for Monthly Pass holders.'; }
  let banner=document.getElementById('waitingBanner');
  if(banner){ try{ let wl=loadWaiting(); let avail=50-parkedCount; if(wl.length && avail>0){ banner.innerHTML='<div style="padding:10px;background:#dcfce7;border:1px solid #86efac;border-radius:9px;font-weight:700;color:#166534">⏳ There is '+wl.length+' vehicle on the waiting list and '+avail+' available parking slots. Give the first vehicle in the queue the "Park Now" option..</div>'; } else if(wl.length){ banner.innerHTML='<div style="padding:10px;background:#fef3c7;border-radius:9px;font-weight:700;color:#92400e">⏳ Waiting List: '+wl.length+' Vehicles Currently Waiting..</div>'; } else { banner.innerHTML=''; } }catch(e){ banner.innerHTML=''; } }
  for(let i=1;i<=50;i++){
    let v=vehicles.find(x=>x.slot===i && x.status==='Parked');
    let booked = !v && isSlotBooked(i) ? bookings.find(b=>b.slot===i && b.status==='Booked') : null;
    let kind = v?'Occupied':(booked?'Booked':(isVIPSlot(i)?'VIP':'Available'));
    if(slotFilter!=='All'){
      if(slotFilter==='Available' && kind!=='Available' && kind!=='VIP') continue;
      if(slotFilter==='Occupied' && kind!=='Occupied') continue;
      if(slotFilter==='Booked' && kind!=='Booked') continue;
      if(slotFilter==='VIP' && !isVIPSlot(i)) continue;
    }
    if(booked){ let d=document.createElement('div'); d.className='slot booked'; d.innerHTML='Slot '+i+'<small>Reserved<br>'+booked.plate+'</small>'; d.onclick=()=>{ document.getElementById('slotDetail').innerHTML='<div class="card"><b>Slot '+i+' - Reserved</b><p style="margin-top:6px">'+booked.owner+' | '+booked.plate+' | '+booked.type+'<br>'+booked.date+' • '+booked.time+'</p><button class="btn2" style="margin-top:10px" onclick="parkBookedVehicle(\''+booked.id+'\')">🚗 Park Now</button></div>'; }; g.appendChild(d); continue; }
    let d=document.createElement('div');
    if(v){ d.className='slot '+(v.type==='Electric Car'?'elec':'occ'); d.innerHTML='Slot '+i+'<small>'+v.plate+'</small><small class="live-timer">⏱ '+liveDuration(v.entry)+'</small>'; d.onclick=()=>{ document.getElementById('slotDetail').innerHTML='<div class="card"><b>Slot '+i+' - Occupied'+(isVIPSlot(i)?' • VIP':'')+'</b><p style="margin-top:6px">'+v.owner+' | '+v.plate+' | '+v.type+'<br>Entry: '+fmt(v.entry)+' • Parked for: <b>'+liveDuration(v.entry)+'</b><br>Ticket: '+v.id+'</p><button class="btn2" style="margin-top:10px" onclick="quickExit(\''+v.id+'\')">Exit This Vehicle</button></div>'; }; }
    else { let isElec=(i>=44&&i<=50); let isEmer=(i===1); let isVip=isVIPSlot(i); d.className='slot '+(isVip?'vip':(isElec?'elec':(isEmer?'emerg':'free'))); d.innerHTML='Slot '+i+'<small>'+(isVip?'VIP - Pass Only':(isElec?'Electric':(isEmer?'Emergency':'Available')))+'</small>'; d.onclick=()=>{ if(isVip){ let plateNow=(document.getElementById('plate').value||'').trim().toUpperCase(); let typeNow=document.getElementById('vtype').value; let hasPass=plateNow && getActivePass(plateNow, typeNow); if(!hasPass){ document.getElementById('slotDetail').innerHTML='<div class="card"><b>Slot '+i+' - VIP Reserved</b><p style="margin-top:6px">This slot is reserved exclusively for Monthly Pass holders. Enter the plate number of a vehicle with an active Monthly Pass first, then select this slot.</p></div>'; return; } } document.getElementById('slotInput').value='Slot '+i; showPage('park',document.querySelectorAll('nav button')[1]); document.getElementById('slotDetail').innerHTML=''; }; }
    g.appendChild(d);
  }
  if(g.innerHTML==='') g.innerHTML='<p style="color:#64748b">No parking slots found matching this filter.</p>';
}
function quickExit(q){ document.getElementById('searchExit').value=q; showPage('exit',document.querySelectorAll('nav button')[2]); searchExit(); }
function renderRecords(){
  let q=(document.getElementById('searchRec').value||'').toUpperCase();
  let f=document.getElementById('filterRec').value;
  let body=document.getElementById('recordsBody'); body.innerHTML='';
  vehicles.filter(v=>{
    let matchQ=!q||v.plate.includes(q)||v.owner.toUpperCase().includes(q)||v.id.includes(q)||normPhone(v.phone).includes(normPhone(q));
    let matchF=f==='All'||v.status===f||v.type===f;
    return matchQ&&matchF;
  }).forEach(v=>{
    let tr=document.createElement('tr');
    let hrsP = v.status==='Parked' ? Math.floor((new Date()-new Date(v.entry))/3600000) : 0; let overBadge = (v.status==='Parked' && hrsP>=6) ? ' <span class="badge overstay">Overstay '+hrsP+'h</span>' : ''; let durBadge = v.status==='Parked' ? ' <span class="live-timer">⏱ '+liveDuration(v.entry)+'</span>' : '';
    tr.innerHTML='<td><b>'+v.id+'</b></td><td>'+v.plate+'</td><td>'+v.owner+'</td><td>'+v.type+'</td><td>'+v.slot+'</td><td>'+fmt(v.entry)+durBadge+'</td><td>'+(v.exit?fmt(v.exit):'-')+'</td><td><span class="badge '+(v.status==='Parked'?'parked':'exited')+'">'+v.status+'</span>'+overBadge+'</td><td>Rs. '+(v.charges||0)+'</td><td>'+(v.paymentMethod|| (v.status==='Exited'?'Cash':'-'))+'</td><td>'+(v.status==='Parked'?'<button class="btn2" onclick="quickExit(\''+v.id+'\')">Exit</button>':'<button class="btn2" onclick="undoExit(\''+v.id+'\')">↩ Undo</button>')+' <button class="btn2" onclick="printReceiptFor(\''+v.id+'\')">🧾 Receipt</button> <button class="btn3" onclick="delRec(\''+v.id+'\')">Delete</button></td>';
    body.appendChild(tr);
  });
  if(body.innerHTML==='') body.innerHTML='<tr><td colspan="11" style="text-align:center;padding:20px">No records found</td></tr>';
}
function delRec(id){ vehicles=vehicles.filter(v=>v.id!==id); save(); renderAll(); }
function addDemo(){ let types=['Car','Bike','Truck','Bus','Electric Car']; let names=['Bilal','Zainab','Danish','Hira','Saad']; let n=names[Math.floor(Math.random()*names.length)]; let plate='LEA-'+Math.floor(100+Math.random()*900); let slot=freeSlot(); if(!slot){alert('Parking Full');return;} vehicles.unshift({id:'PKT-'+(2000+vehicles.length),plate,owner:n,type:types[Math.floor(Math.random()*types.length)],slot,entry:new Date().toISOString(),exit:null,charges:0,status:'Parked',phone:'0300-0000000'}); save(); renderAll(); }
function resetAll(){ if(confirm('Reset all data for this admin only?')){ vehicles=[]; try{ localStorage.setItem(getVehiclesKey(), JSON.stringify([])); }catch(e){} renderAll(); } }

function selectPrice(el, name, rate){
  document.querySelectorAll('.price').forEach(p=>p.classList.remove('selected'));
  el.classList.add('selected');
}


// ---------- NEW FEATURES: WAITING LIST, HISTORY, HANDOVER, REVENUE CHART ----------
function getWaitingKey(){ return 'parking_waiting_' + getCurrentAdminName(); }
function loadWaiting(){ try{ let a=JSON.parse(localStorage.getItem(getWaitingKey())||'[]'); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
function saveWaiting(list){ try{ localStorage.setItem(getWaitingKey(), JSON.stringify(list)); }catch(e){} }
function addToWaiting(){
  let owner=(document.getElementById('waitOwner').value||'').trim();
  let plate=(document.getElementById('waitPlate').value||'').trim().toUpperCase();
  let type=document.getElementById('waitType').value;
  let phone=(document.getElementById('waitPhone').value||'').trim();
  let msg=document.getElementById('waitMsg');
  if(!owner||!plate){ if(msg){ msg.textContent='Enter the Owner Name and Vehicle Plate Number.'; msg.className='alert show error'; setTimeout(()=>{msg.className='alert'},3000); } return; }
  let list=loadWaiting();
  if(list.some(w=>w.plate===plate)){ if(msg){ msg.textContent='This vehicle plate number is already on the Waiting List.'; msg.className='alert show error'; setTimeout(()=>{msg.className='alert'},3000); } return; }
  if(vehicles.some(v=>v.plate===plate && v.status==='Parked')){ if(msg){ msg.textContent='This vehicle is already parked.'; msg.className='alert show error'; setTimeout(()=>{msg.className='alert'},3000); } return; }
  list.push({id:'WAIT-'+(1000+list.length+Date.now()%1000), owner, plate, type, phone, time:new Date().toISOString()});
  saveWaiting(list);
  document.getElementById('waitOwner').value=''; document.getElementById('waitPlate').value=''; document.getElementById('waitPhone').value='';
  if(msg){ msg.textContent='Successfully added to the Waiting List! Queue Number: '+(list.length); msg.className='alert show success'; setTimeout(()=>{msg.className='alert'},3000); }
  renderWaiting(); renderSlots();
}
function removeWaiting(id){ let list=loadWaiting().filter(w=>w.id!==id); saveWaiting(list); renderWaiting(); renderSlots(); }
function parkFromWaiting(id){
  let list=loadWaiting(); let w=list.find(x=>x.id===id); if(!w) return;
  let avail=50-vehicles.filter(v=>v.status==='Parked').length;
  if(avail<=0){ alert('Parking Full! No parking slots are currently available.'); return; }
  document.getElementById('owner').value=w.owner; document.getElementById('plate').value=w.plate; document.getElementById('vtype').value=w.type; document.getElementById('phone').value=w.phone||''; document.getElementById('slotInput').value='';
  saveWaiting(list.filter(x=>x.id!==id)); renderWaiting();
  showPage('park', document.querySelectorAll('nav button')[1]);
  showMsg('parkMsg','The waiting list is full. Click "Park Now" to automatically assign an available parking slot.',true);
  try{ checkPassHint(); updateSlotReco(); }catch(e){}
}
function renderWaiting(){
  let el=document.getElementById('waitingList'); if(!el) return;
  let list=loadWaiting();
  if(!list.length){ el.innerHTML='<p style="color:#64748b;font-size:13px">Waiting List is empty.</p>'; return; }
  el.innerHTML='<p style="font-weight:700;font-size:13px;margin-bottom:8px">⏳ Waiting: '+list.length+' log</p>';
  list.forEach((w,i)=>{
    let div=document.createElement('div'); div.className='wait-row';
    div.innerHTML='<span><b>#'+(i+1)+' '+w.plate+'</b> - '+w.type+'<br><small style="color:#64748b">'+w.owner+' • '+fmt(w.time)+'</small></span><span style="display:flex;gap:6px"><button class="btn2" onclick="parkFromWaiting(\''+w.id+'\')">🚗 Park Now</button><button class="btn3" onclick="removeWaiting(\''+w.id+'\')">Remove</button></span>';
    el.appendChild(div);
  });
}
function searchHistory(){
  let plate=(document.getElementById('historyPlate').value||'').trim().toUpperCase();
  let box=document.getElementById('historyBox'); if(!box) return;
  if(!plate){ box.innerHTML='<p style="color:#991b1b">Plate likho pehle.</p>'; return; }
  let list=vehicles.filter(v=>v.plate===plate);
  if(!list.length){ box.innerHTML='<p style="color:#64748b">No history found for this vehicle plate number.: <b>'+plate+'</b></p>'; return; }
  let visits=list.length; let paid=list.reduce((s,v)=>s+(v.charges||0),0); let parked=list.filter(v=>v.status==='Parked').length;
  let rows=list.slice(0,10).map(v=>'<div class="history-row"><b>'+v.id+'</b> • '+v.type+' • Slot '+v.slot+' • <span class="badge '+(v.status==='Parked'?'parked':'exited')+'">'+v.status+'</span><br><small style="color:#64748b">'+v.owner+' • Entry: '+fmt(v.entry)+(v.exit?' • Exit: '+fmt(v.exit):'')+' • Rs. '+(v.charges||0)+(v.discount?' • Discount -Rs. '+v.discount:'')+'</small></div>').join('');
  box.innerHTML='<div style="padding:12px;background:#f8fafc;border-radius:10px"><b>'+plate+'</b> — Total Visits: <b>'+visits+'</b> • Currently Parked: <b>'+parked+'</b> • Total Paid: <b>Rs. '+paid+'</b></div><div style="margin-top:8px">'+rows+'</div>';
}
function showHandover(){
  let box=document.getElementById('handoverBox'); if(!box) return;
  let admin=getCurrentAdminName(); let today=new Date().toDateString();
  let todayIn=vehicles.filter(v=>new Date(v.entry).toDateString()===today);
  let todayOut=vehicles.filter(v=>v.exit && new Date(v.exit).toDateString()===today);
  let todayRev=todayOut.reduce((s,v)=>s+(v.charges||0),0);
  let todayDisc=todayOut.reduce((s,v)=>s+(v.discount||0),0);
  let parked=vehicles.filter(v=>v.status==='Parked').length;
  let waiting=loadWaiting().length;
  let passes=monthlyPasses.filter(p=>new Date(p.expiry)>=new Date() && p.status==='Active').length;
  let upcoming=bookings.filter(b=>b.status==='Booked').length;
  box.innerHTML='<div class="handover-box"><b>🔄 Shift Handover — '+admin+'</b><br>Date: '+new Date().toLocaleString()+'<br>Today Entries: <b>'+todayIn.length+'</b><br>Today Exits: <b>'+todayOut.length+'</b><br>Today Revenue: <b>Rs. '+todayRev+'</b> (Discount: -Rs. '+todayDisc+')<br>Currently Parked: <b>'+parked+'/50</b><br>Waiting List: <b>'+waiting+'</b> • Active Passes: <b>'+passes+'</b> • Upcoming Bookings: <b>'+upcoming+'</b><br><span style="font-size:13px;color:#64748b">Shift Completed! Please hand over this summary to the next administrator.</span><br><button class="btn2" style="margin-top:10px" onclick="downloadShiftReport()">⬇️ Download This Shift Report</button></div>';
}
function renderRevenueChart(){
  let el=document.getElementById('revenueChart'); if(!el) return;
  let days=[]; for(let i=6;i>=0;i--){ let d=new Date(); d.setDate(d.getDate()-i); days.push(d); }
  let data=days.map(d=>{ let ds=d.toDateString(); let rev=vehicles.filter(v=>v.exit && new Date(v.exit).toDateString()===ds).reduce((s,v)=>s+(v.charges||0),0); let cnt=vehicles.filter(v=>v.exit && new Date(v.exit).toDateString()===ds).length; return {label:d.toLocaleDateString('en-PK',{weekday:'short',day:'2-digit',month:'short'}), rev, cnt}; });
  let max=Math.max(1, ...data.map(x=>x.rev));
  let total=data.reduce((s,x)=>s+x.rev,0);
  el.innerHTML=data.map(x=>'<div class="rev-bar"><div class="rev-label"><span>'+x.label+'</span><b>Rs. '+x.rev+' • '+x.cnt+' exits</b></div><div class="rev-track"><div class="rev-fill" style="width:'+Math.round(x.rev/max*100)+'%"></div></div></div>').join('');
  let tot=document.getElementById('revenueChartTotal'); if(tot) tot.textContent='Last 7 Days Total: Rs. '+total;
}

function renderAll(){
  let parked=vehicles.filter(v=>v.status==='Parked');
  let avail=50-parked.length;
  let rev=vehicles.filter(v=>v.status==='Exited').reduce((s,v)=>s+(v.charges||0),0);
  document.getElementById('statAvail').textContent=avail;
  document.getElementById('statOcc').textContent=parked.length;
  document.getElementById('statRev').textContent='Rs. '+rev;
  document.getElementById('statToday').textContent=vehicles.length;
  document.getElementById('repRev').textContent='Rs. '+rev;
  document.getElementById('repTotal').textContent=vehicles.length;
  document.getElementById('repParked').textContent=parked.length;
  let counts={}; vehicles.forEach(v=>counts[v.type]=(counts[v.type]||0)+1);
  let top=Object.keys(counts).sort((a,b)=>counts[b]-counts[a])[0]||'Car';
  document.getElementById('repTop').textContent=top;
  let lowEl=document.getElementById('lowAlert'); if(lowEl){ if(avail===0){ lowEl.style.display='block'; lowEl.className='low-alert danger'; lowEl.textContent='🚨 Parking Full! Koi slot khaali nahi.'; } else if(avail<=5){ lowEl.style.display='block'; lowEl.className='low-alert warn'; lowEl.textContent='⚠️ Low Availability! Sirf '+avail+' slots bachay hain.'; } else { lowEl.style.display='none'; } }
  document.getElementById('repText').textContent='Total '+vehicles.length+' vehicles have used this parking. '+parked.length+' are currently parked and '+avail+' slots are free. Total revenue collected is Rs. '+rev+'. Most popular vehicle type is '+top+'.';
  let bars=document.getElementById('typeBars'); bars.innerHTML='';
  ['Car','Bike','Truck','Bus','Electric Car','Emergency'].forEach(t=>{ let c=counts[t]||0; let pct=vehicles.length?Math.round(c/vehicles.length*100):0; bars.innerHTML+='<div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;font-size:13px"><b>'+t+'</b><span>'+c+' ('+pct+'%)</span></div><div style="height:8px;background:#e2e8f0;border-radius:10px;overflow:hidden;margin-top:4px"><div style="width:'+pct+'%;height:100%;background:#f97316"></div></div></div>'; });
  let rec=document.getElementById('recentList'); rec.innerHTML='';
  vehicles.slice(0,5).forEach(v=>{ let oh=v.status==='Parked'?Math.floor((new Date()-new Date(v.entry))/3600000):0; let ob=(v.status==='Parked' && oh>=6)?' <span class="badge overstay">Overstay</span>':''; let lt=v.status==='Parked'?' <span class="live-timer">⏱ '+liveDuration(v.entry)+'</span>':''; rec.innerHTML+='<div style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:13px"><b>'+v.plate+'</b> - '+v.type+' • Slot '+v.slot+' • <span class="badge '+(v.status==='Parked'?'parked':'exited')+'">'+v.status+'</span>'+ob+lt+'<br><small style="color:#64748b">'+v.owner+' • '+fmt(v.entry)+'</small></div>'; });
  try{ updateSlotReco(); }catch(e){}
  try{ renderAnalytics(); renderPasses(); renderBookings(); updateBookingSlots(); updatePassPrice(); }catch(e){}
  try{ renderWaiting(); renderRevenueChart(); }catch(e){}
  renderSlots(); renderRecords();
}
try{ let bd=document.getElementById('bookDate'); if(bd && !bd.value) bd.value=new Date().toISOString().slice(0,10); }catch(e){}
try{ loadDarkMode(); loadPasses(); loadBookings(); }catch(e){}
setInterval(()=>{ try{ if(document.getElementById('appWrap').style.display!=='none'){ let active=document.querySelector('.section.active'); if(active && (active.id==='slots' || active.id==='records' || active.id==='dashboard')) renderAll(); } }catch(e){} },30000);
setInterval(()=>{ let el=document.getElementById('clock'); if(el) el.textContent=new Date().toLocaleString('en-PK',{weekday:'short',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'}); },1000);
renderAll();
checkAuthOnLoad();
setTimeout(function(){ try{ showQRReceipt(); }catch(e){} }, 80);
