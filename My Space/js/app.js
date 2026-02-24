'use strict';

// ── ALARM SOUND (base64 WAV embedded) ────────────────────────────────────────
// loaded from alarm_sound.js
var _audioCtx = null;
var _alarmBuf  = null;
var _alarmSrc  = null;
var _alarmLoop = null;

function loadAlarmAudio(){
  if(typeof ALARM_B64 === 'undefined') return;
  try{
    var ctx = new (window.AudioContext || window.webkitAudioContext)();
    _audioCtx = ctx;
    // decode base64 WAV to ArrayBuffer
    var b64 = ALARM_B64;
    var bin = atob(b64);
    var buf = new ArrayBuffer(bin.length);
    var view = new Uint8Array(buf);
    for(var i=0;i<bin.length;i++) view[i] = bin.charCodeAt(i);
    ctx.decodeAudioData(buf, function(decoded){
      _alarmBuf = decoded;
    });
  }catch(e){}
}

function playAlarmSound(){
  if(!_audioCtx || !_alarmBuf) return;
  try{
    if(_audioCtx.state === 'suspended') _audioCtx.resume();
    var src = _audioCtx.createBufferSource();
    src.buffer = _alarmBuf;
    src.connect(_audioCtx.destination);
    src.start(0);
    _alarmSrc = src;
  }catch(e){}
}

function startAlarmSound(){
  playAlarmSound();
  _alarmLoop = setInterval(playAlarmSound, 1100);
}
function stopAlarmSound(){
  clearInterval(_alarmLoop); _alarmLoop = null;
  if(_alarmSrc){ try{ _alarmSrc.stop(); }catch(e){} _alarmSrc = null; }
}

// ── APP START ─────────────────────────────────────────────────────────────────
var _clockInt = null;
var _cdInt    = null;
var _lastAlarmKey = '';

function startApp(){
  var today = new Date();
  // timetable day: Mon=0..Sun=6
  S.ttDay = today.getDay() === 0 ? 6 : today.getDay() - 1;
  S.selDate   = fmtDateKey(today);
  S.calYear   = today.getFullYear();
  S.calMonth  = today.getMonth();

  // header
  $('headerName').textContent = S.currentUser.displayName.split(' ')[0];
  $('adminBtn').style.display = S.isAdmin ? 'flex' : 'none';

  // clock
  if(_clockInt) clearInterval(_clockInt);
  _clockInt = setInterval(tickClock, 1000);
  tickClock();

  // countdown live updates
  if(_cdInt) clearInterval(_cdInt);
  _cdInt = setInterval(function(){ if(S.activePage === 'countdown') renderCountdown(); }, 1000);

  // load alarm audio
  loadAlarmAudio();

  // PWA service worker
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('sw.js').catch(function(){});
  }

  nav('timetable');

  // greeting toast
  var h = today.getHours();
  var g = h < 12 ? 'Good morning' : (h < 17 ? 'Good afternoon' : 'Good evening');
  setTimeout(function(){ toast(g + ', ' + S.currentUser.displayName.split(' ')[0]); }, 600);
}

// ── CLOCK ─────────────────────────────────────────────────────────────────────
function tickClock(){
  var now = new Date();
  var H = now.getHours(), M = now.getMinutes(), Sec = now.getSeconds();
  var ampm = H >= 12 ? 'PM' : 'AM';
  var hh = H % 12 || 12;

  $('clockHM').textContent  = String(hh).padStart(2,'0') + ':' + String(M).padStart(2,'0');
  $('clockSec').textContent = String(Sec).padStart(2,'0');
  $('clockAmpm').textContent = ampm;
  $('clockDate').textContent = now.toLocaleDateString('en-IN', {weekday:'long', day:'numeric', month:'long', year:'numeric'});

  // also update header mini clock if visible
  if($('headerDate')) $('headerDate').textContent = now.toLocaleDateString('en-IN',{weekday:'short',month:'short',day:'numeric'});

  // alarm check - only trigger once per minute
  var key = H + ':' + M;
  if(Sec === 0 && key !== _lastAlarmKey){
    _lastAlarmKey = key;
    S.alarms.forEach(function(a){
      if(!a.on) return;
      if(a.days.length > 0 && !a.days.includes(now.getDay())) return;
      if(a.hour === H && a.min === M) triggerAlarm(a);
    });
  }

  // update next alarm strip
  updateNextAlarmStrip();
}

function updateNextAlarmStrip(){
  var now = new Date();
  var nowMin = now.getHours()*60 + now.getMinutes();
  var active = S.alarms.filter(function(a){ return a.on; });
  var best = null, bestDiff = Infinity;
  active.forEach(function(a){
    var aMin = a.hour*60 + a.min;
    var diff = aMin > nowMin ? aMin - nowMin : aMin + 1440 - nowMin;
    if(diff < bestDiff){ bestDiff = diff; best = a; }
  });
  var strip = $('clockAlarmStrip');
  if(strip){
    if(best){
      strip.textContent = 'Next: ' + fmtTime12(best.hour, best.min) + '  ' + best.label;
      strip.classList.add('show');
    } else {
      strip.classList.remove('show');
    }
  }
}

// ── ALARM TRIGGER ─────────────────────────────────────────────────────────────
function triggerAlarm(a){
  startAlarmSound();
  haptic('heavy');
  $('aBannerTime').textContent  = fmtTime12(a.hour, a.min);
  $('aBannerLabel').textContent = a.label;
  $('alarmBanner').classList.add('open');
}
function dismissAlarm(){
  stopAlarmSound();
  $('alarmBanner').classList.remove('open');
  toast('Alarm dismissed');
  haptic('success');
}

// ── NAVIGATION ────────────────────────────────────────────────────────────────
var PAGE_NAMES = ['timetable','tasks','alarms','calendar','notes','countdown'];

function nav(page){
  S.activePage = page;
  document.querySelectorAll('.page').forEach(function(p){ p.classList.remove('on'); });
  document.querySelectorAll('.nav-btn').forEach(function(b, i){
    b.classList.toggle('on', PAGE_NAMES[i] === page);
  });
  var pg = $('page-' + page);
  if(pg) pg.classList.add('on');
  renderPage(page);
}

function renderPage(p){
  if(p === 'timetable') renderTimetable();
  else if(p === 'tasks')     renderTasks();
  else if(p === 'alarms')    renderAlarms();
  else if(p === 'calendar')  renderCalendar();
  else if(p === 'notes')     renderNotes();
  else if(p === 'countdown') renderCountdown();
}