'use strict';

var _wH = 8, _wM = 0, _wAP = 0;
var ITEM_H = 44;

function renderAlarms(){
  var now    = new Date();
  var nowMin = now.getHours()*60 + now.getMinutes();
  var active = S.alarms.filter(function(a){ return a.on; });
  var best = null, bestDiff = Infinity;
  active.forEach(function(a){
    var aMin = a.hour*60 + a.min;
    var diff = aMin > nowMin ? aMin - nowMin : aMin + 1440 - nowMin;
    if(diff < bestDiff){ bestDiff = diff; best = a; }
  });
  var nc = $('nextAlarmCard');
  if(best){
    nc.classList.add('show');
    $('nextAlarmTime').textContent = fmtTime12(best.hour, best.min);
    $('nextAlarmLbl').textContent  = best.label;
  } else {
    nc.classList.remove('show');
  }

  var el    = $('alarmList');
  var empty = $('alarmEmpty');
  if(S.alarms.length === 0){ el.innerHTML = ''; empty.classList.add('show'); return; }
  empty.classList.remove('show');

  el.innerHTML = S.alarms.map(function(a){
    var dstr = a.days.length === 7 ? 'Every day' :
               a.days.length === 0 ? 'Once' :
               a.days.map(function(d){ return DOW_LABELS[d]; }).join('  ');
    return '<div class="alarm-item">' +
      '<div style="flex:1">' +
        '<div class="alarm-time" style="color:' + (a.on ? 'var(--text)' : 'var(--muted)') + '">' + fmtTime12(a.hour, a.min) + '</div>' +
        '<div class="alarm-lbl">' + a.label + '</div>' +
        '<div class="alarm-days-txt">' + dstr + '</div>' +
      '</div>' +
      '<button class="btn-del" onclick="delAlarm(\'' + a.id + '\')" style="margin-right:10px">&#215;</button>' +
      '<button class="toggle' + (a.on ? ' on' : '') + '" onclick="toggleAlarm(\'' + a.id + '\')"></button>' +
    '</div>';
  }).join('');
}

// ── OPEN/CLOSE ────────────────────────────────────────────────────────────────
function openAlarmModal(){
  S.alarmDays = [];
  document.querySelectorAll('.d-tog').forEach(function(b){ b.classList.remove('on'); });
  $('aLabel').value = '';

  var now = new Date();
  _wAP = now.getHours() >= 12 ? 1 : 0;
  _wH  = now.getHours() % 12 || 12;
  _wM  = now.getMinutes();

  openModal('alarmModal');
  syncManualInputs();
  updateAlarmPreview();
  setTimeout(buildWheels, 100);
}
function closeAlarmModal(){ closeModal('alarmModal'); }

// ── MANUAL INPUTS ─────────────────────────────────────────────────────────────
function syncManualInputs(){
  var mH = $('mHour'), mM = $('mMin');
  if(mH) mH.value = _wH;
  if(mM) mM.value = String(_wM).padStart(2,'0');
  var amBtn = $('mAmBtn'), pmBtn = $('mPmBtn');
  if(amBtn){ amBtn.classList.toggle('on', _wAP===0); }
  if(pmBtn){ pmBtn.classList.toggle('on', _wAP===1); }
}

function onManualInput(type){
  var mH = $('mHour'), mM = $('mMin');
  if(type === 'h'){
    var v = parseInt(mH.value) || 1;
    v = Math.max(1, Math.min(12, v));
    _wH = v;
    syncWheelToManual('wHour', _wH - 1);
  } else {
    var v2 = parseInt(mM.value);
    if(isNaN(v2)) v2 = 0;
    v2 = Math.max(0, Math.min(59, v2));
    _wM = v2;
    syncWheelToManual('wMin', _wM);
  }
  updateAlarmPreview();
}

function manualStep(type, dir){
  if(type === 'h'){
    _wH = _wH + dir;
    if(_wH > 12) _wH = 1;
    if(_wH < 1)  _wH = 12;
    syncWheelToManual('wHour', _wH - 1);
  } else {
    _wM = _wM + dir;
    if(_wM > 59) _wM = 0;
    if(_wM < 0)  _wM = 59;
    syncWheelToManual('wMin', _wM);
  }
  syncManualInputs();
  updateAlarmPreview();
  haptic();
}

function setAmpm(v){
  _wAP = v;
  syncManualInputs();
  syncWheelToManual('wAmpm', _wAP);
  updateAlarmPreview();
  haptic();
}

function syncWheelToManual(id, idx){
  var el = $(id);
  if(!el) return;
  el.scrollTo({ top: idx * ITEM_H, behavior: 'smooth' });
  updateWheelHighlight(el, idx);
}

// ── SCROLL WHEELS ─────────────────────────────────────────────────────────────
function buildWheels(){
  buildOneWheel('wHour',
    Array.from({length:12}, function(_,i){ return String(i+1).padStart(2,'0'); }),
    _wH - 1, 'h'
  );
  buildOneWheel('wMin',
    Array.from({length:60}, function(_,i){ return String(i).padStart(2,'0'); }),
    _wM, 'm'
  );
  buildOneWheel('wAmpm', ['AM','PM'], _wAP, 'ap');
}

function buildOneWheel(id, items, selIdx, type){
  var el = $(id);
  if(!el) return;
  var PAD = 86;
  el.innerHTML =
    '<div style="height:' + PAD + 'px"></div>' +
    items.map(function(v){ return '<div class="wheel-item" data-v="' + v + '">' + v + '</div>'; }).join('') +
    '<div style="height:' + PAD + 'px"></div>';

  // jump to position without animation on build
  el.scrollTop = selIdx * ITEM_H;
  updateWheelHighlight(el, selIdx);

  var _t = null;
  el.addEventListener('scroll', function(){
    var idx = Math.round(el.scrollTop / ITEM_H);
    updateWheelHighlight(el, idx);
    readWheelValue(el, idx, type);
    syncManualInputs();
    updateAlarmPreview();

    clearTimeout(_t);
    _t = setTimeout(function(){
      var finalIdx = Math.round(el.scrollTop / ITEM_H);
      var maxIdx   = items.length - 1;
      finalIdx = Math.max(0, Math.min(finalIdx, maxIdx));
      el.scrollTo({ top: finalIdx * ITEM_H, behavior: 'smooth' });
      updateWheelHighlight(el, finalIdx);
      readWheelValue(el, finalIdx, type);
      syncManualInputs();
      updateAlarmPreview();
    }, 150);
  }, {passive: true});
}

function updateWheelHighlight(el, idx){
  el.querySelectorAll('.wheel-item').forEach(function(item, i){
    item.classList.toggle('sel', i === idx);
  });
}

function readWheelValue(el, idx, type){
  var picks = el.querySelectorAll('.wheel-item');
  if(idx < 0 || idx >= picks.length) return;
  var v = picks[idx].dataset.v;
  if(type === 'h')  _wH  = parseInt(v);
  if(type === 'm')  _wM  = parseInt(v);
  if(type === 'ap') _wAP = v === 'PM' ? 1 : 0;
}

function updateAlarmPreview(){
  var el = $('alarmPreviewTxt');
  if(!el) return;
  el.textContent = String(_wH).padStart(2,'0') + ':' + String(_wM).padStart(2,'0') + ' ' + (_wAP ? 'PM' : 'AM');
}

// ── REPEAT DAYS ───────────────────────────────────────────────────────────────
function setALabel(label){ $('aLabel').value = label; haptic(); }

function toggleDay(d, btn){
  if(S.alarmDays.includes(d)){
    S.alarmDays = S.alarmDays.filter(function(x){ return x !== d; });
    btn.classList.remove('on');
  } else {
    S.alarmDays.push(d);
    btn.classList.add('on');
  }
}
function daysAll(){
  S.alarmDays = [0,1,2,3,4,5,6];
  document.querySelectorAll('.d-tog').forEach(function(b){ b.classList.add('on'); });
}
function daysWeek(){
  S.alarmDays = [1,2,3,4,5];
  document.querySelectorAll('.d-tog').forEach(function(b){
    b.classList.toggle('on', ['Mo','Tu','We','Th','Fr'].includes(b.textContent.trim()));
  });
}
function daysClear(){
  S.alarmDays = [];
  document.querySelectorAll('.d-tog').forEach(function(b){ b.classList.remove('on'); });
}

// ── SAVE ──────────────────────────────────────────────────────────────────────
function saveAlarm(){
  // force-read from manual inputs as source of truth
  var mHVal = parseInt($('mHour').value) || _wH;
  var mMVal = parseInt($('mMin').value);
  if(isNaN(mMVal)) mMVal = _wM;
  mHVal = Math.max(1, Math.min(12, mHVal));
  mMVal = Math.max(0, Math.min(59, mMVal));

  var h = mHVal, m = mMVal;
  if(_wAP === 0 && h === 12) h = 0;
  else if(_wAP === 1 && h !== 12) h += 12;

  var label = $('aLabel').value.trim() || 'Alarm';
  S.alarms.push({ id:uid(), hour:h, min:m, label:label, days:[].concat(S.alarmDays), on:true });
  persist();
  closeAlarmModal();
  renderAlarms();
  toast('Alarm set for ' + fmtTime12(h, m));
  haptic('success');
}

function toggleAlarm(id){
  var a = S.alarms.find(function(x){ return x.id === id; });
  if(!a) return;
  a.on = !a.on;
  persist();
  renderAlarms();
  haptic();
}
function delAlarm(id){
  S.alarms = S.alarms.filter(function(a){ return a.id !== id; });
  persist();
  renderAlarms();
  toast('Removed');
}