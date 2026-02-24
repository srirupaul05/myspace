'use strict';

// ── KEYS ──────────────────────────────────────────────────────────────────────
var KEYS = {
  users:   'ms4_users',
  session: 'ms4_session',
  invite:  'ms4_invite',
  data:    function(u){ return 'ms4_data_' + u; }
};

// ── AVATAR COLORS ─────────────────────────────────────────────────────────────
var AV_COLORS = [
  ['#6c5ce7','#d63089'],
  ['#00c896','#00d4ff'],
  ['#f0a500','#d63089'],
  ['#00d4ff','#6c5ce7'],
  ['#d63089','#00c896']
];

// ── AUTH STORAGE ──────────────────────────────────────────────────────────────
function getUsers(){
  try{ return JSON.parse(localStorage.getItem(KEYS.users) || '[]'); }catch(e){ return []; }
}
function saveUsers(arr){ localStorage.setItem(KEYS.users, JSON.stringify(arr)); }

function getSession(){
  try{ return JSON.parse(localStorage.getItem(KEYS.session) || 'null'); }catch(e){ return null; }
}
function setSession(u){ localStorage.setItem(KEYS.session, JSON.stringify(u)); }
function clearSession(){ localStorage.removeItem(KEYS.session); }

function getInvite(){
  var c = localStorage.getItem(KEYS.invite);
  if(!c){ c = genCode(); localStorage.setItem(KEYS.invite, c); }
  return c;
}
function setInvite(c){ localStorage.setItem(KEYS.invite, c); }

function genCode(){
  var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var out = '';
  for(var i=0; i<6; i++) out += chars[Math.floor(Math.random()*chars.length)];
  return out;
}

function isAdmin(username){
  var users = getUsers();
  return users.length > 0 && users[0].username === username;
}

// ── USER DATA ─────────────────────────────────────────────────────────────────
function getUserData(username){
  try{ return JSON.parse(localStorage.getItem(KEYS.data(username)) || 'null'); }catch(e){ return null; }
}
function saveUserData(username, data){
  localStorage.setItem(KEYS.data(username), JSON.stringify(data));
}
function initUserData(username){
  if(getUserData(username)) return;
  saveUserData(username, {
    timetable: {0:[],1:[],2:[],3:[],4:[],5:[],6:[]},
    tasks: [], alarms: [], events: {}, notes: [], countdown: [],
    noteCategories: [
      {id:'nc1', name:'School',   color:'#6c5ce7'},
      {id:'nc2', name:'Personal', color:'#d63089'},
      {id:'nc3', name:'Ideas',    color:'#00c896'},
      {id:'nc4', name:'Other',    color:'#00d4ff'}
    ]
  });
}

// ── APP STATE ─────────────────────────────────────────────────────────────────
var S = {
  currentUser: null,
  isAdmin:     false,
  // data
  timetable:       {0:[],1:[],2:[],3:[],4:[],5:[],6:[]},
  tasks:           [],
  alarms:          [],
  events:          {},
  notes:           [],
  countdown:       [],
  noteCategories:  [],
  // UI state
  ttDay:       null,   // set on boot to today
  selDate:     '',
  calYear:     0,
  calMonth:    0,
  activePage:  'timetable',
  taskFilter:  'all',
  noteCat:     'all',
  classColor:  '#6c5ce7',
  noteColor:   '#6c5ce7',
  editNoteId:  null,
  noteAttachments: [],
  alarmDays:   []
};

function loadUserState(user){
  var d = getUserData(user.username) || {};
  if(d.timetable){ for(var i=0;i<=6;i++) S.timetable[i] = d.timetable[i] || []; }
  S.tasks          = d.tasks          || [];
  S.alarms         = d.alarms         || [];
  S.events         = d.events         || {};
  S.notes          = d.notes          || [];
  S.countdown      = d.countdown      || [];
  S.noteCategories = d.noteCategories || [];
}

function persist(){
  if(!S.currentUser) return;
  var tt = {};
  for(var i=0;i<=6;i++) tt[i] = S.timetable[i] || [];
  saveUserData(S.currentUser.username, {
    timetable:      tt,
    tasks:          S.tasks,
    alarms:         S.alarms,
    events:         S.events,
    notes:          S.notes,
    countdown:      S.countdown,
    noteCategories: S.noteCategories
  });
}

// ── UTILS ─────────────────────────────────────────────────────────────────────
var uid = function(){
  return Date.now().toString(36) + Math.random().toString(36).slice(2,6);
};
var $ = function(id){ return document.getElementById(id); };

function toast(msg, dur){
  var el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(function(){ el.classList.remove('show'); }, dur || 2500);
}

function fmtTime12(h, m){
  var ap = h >= 12 ? 'PM' : 'AM';
  var hh = h % 12 || 12;
  return String(hh).padStart(2,'0') + ':' + String(m).padStart(2,'0') + ' ' + ap;
}

function fmtDateKey(d){
  return d.getFullYear() + '-' +
    String(d.getMonth()+1).padStart(2,'0') + '-' +
    String(d.getDate()).padStart(2,'0');
}

function fmtSize(b){
  if(b < 1024)    return b + ' B';
  if(b < 1048576) return (b/1024).toFixed(1) + ' KB';
  return (b/1048576).toFixed(1) + ' MB';
}

var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
var DAY_SHORT = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
var DOW_LABELS = ['Su','Mo','Tu','We','Th','Fr','Sa'];

function haptic(type){
  try{
    if(!navigator.vibrate) return;
    if(type === 'success') navigator.vibrate([10,20,10]);
    else if(type === 'heavy') navigator.vibrate([25,10,25]);
    else navigator.vibrate(8);
  }catch(e){}
}

function ripple(el, e){
  var w = document.createElement('span');
  w.className = 'ripple-wave';
  var s = Math.max(el.offsetWidth, el.offsetHeight) * 2;
  w.style.width = w.style.height = s + 'px';
  var r = el.getBoundingClientRect();
  w.style.left = ((e ? e.clientX - r.left : el.offsetWidth/2) - s/2) + 'px';
  w.style.top  = ((e ? e.clientY - r.top  : el.offsetHeight/2) - s/2) + 'px';
  el.style.position = 'relative';
  el.style.overflow = 'hidden';
  el.appendChild(w);
  setTimeout(function(){ w.remove(); }, 560);
}

function confettiBurst(x, y){
  var cols = ['#6c5ce7','#d63089','#00c896','#00d4ff','#f0a500','#e84040'];
  for(var i=0; i<16; i++){
    var p = document.createElement('div');
    p.className = 'confetti-p';
    p.style.left = (x + (Math.random()-.5)*80) + 'px';
    p.style.top  = (y + (Math.random()-.5)*40) + 'px';
    p.style.background = cols[Math.floor(Math.random()*cols.length)];
    p.style.animationDuration = (.5 + Math.random()*.65) + 's';
    p.style.animationDelay    = (Math.random()*.12) + 's';
    document.body.appendChild(p);
    setTimeout(function(){ p.remove(); }, 1400);
  }
}

// global ripple listener
document.addEventListener('click', function(e){
  var el = e.target.closest && e.target.closest(
    '.btn,.nav-btn,.day-chip,.pill,.cat-pill,.d-tog,.c-dot,.q-lbl,.r-short,.btn-icon,.auth-tab,.user-row,.cal-arrow'
  );
  if(el){ ripple(el, e); haptic(); }
}, true);

// prevent pull-to-refresh
var _ty0 = 0;
document.addEventListener('touchstart', function(e){ _ty0 = e.touches[0].clientY; }, {passive:true});
document.addEventListener('touchmove', function(e){
  var s = e.target.closest && e.target.closest(
    '.page-scroll,.sheet,.editor-scroll,.admin-body,.wheel-scroll,.scrollable,.scrollable-x,.day-bar,.cat-bar,.pill-row'
  );
  if(!s){ e.preventDefault(); return; }
  var dy = e.touches[0].clientY - _ty0;
  if(s.scrollTop <= 0 && dy > 0){ e.preventDefault(); }
  else if(s.scrollTop + s.clientHeight >= s.scrollHeight - 1 && dy < 0){ e.preventDefault(); }
}, {passive:false});