'use strict';

var _addClassOpen = false;
var CLASS_COLORS = ['#6c5ce7','#d63089','#00c896','#00d4ff','#f0a500','#e84040'];
var DAY_FULL = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
// S.ttDay uses Mon=0..Sun=6, map to JS day
var DOW_MAP  = [1,2,3,4,5,6,0]; // index=ttDay, value=JS getDay()

function renderTimetable(){
  var today = new Date();
  var todayDow = today.getDay() === 0 ? 6 : today.getDay() - 1;

  var bar = $('dayBar');
  bar.innerHTML = DAY_SHORT.map(function(d, i){
    var dt = new Date(today);
    dt.setDate(today.getDate() + (i - todayDow));
    var on = i === S.ttDay;
    return '<div class="day-chip' + (on ? ' on' : '') + '" onclick="selectDay(' + i + ')">' +
      '<span class="d-num">' + dt.getDate() + '</span>' + d +
    '</div>';
  }).join('');

  renderClassList();
}

function renderClassList(){
  var classes = (S.timetable[S.ttDay] || []).slice().sort(function(a,b){ return a.from.localeCompare(b.from); });
  var el = $('classList');
  var empty = $('classEmpty');

  if(classes.length === 0){
    el.innerHTML = '';
    empty.classList.add('show');
    return;
  }
  empty.classList.remove('show');
  el.innerHTML = classes.map(function(c){
    return '<div class="class-card">' +
      '<div class="class-bar" style="background:' + c.color + '"></div>' +
      '<div style="flex:1;min-width:0">' +
        '<div class="class-subject">' + c.subject + '</div>' +
        '<div class="class-meta">' + (c.teacher||'') + (c.room ? ' &middot; ' + c.room : '') + '</div>' +
        '<div class="class-time">' + c.from + ' &ndash; ' + c.to + '</div>' +
      '</div>' +
      '<button class="btn-del" onclick="delClass(\'' + c.id + '\')">&#215;</button>' +
    '</div>';
  }).join('');
}

function selectDay(i){
  S.ttDay = i;
  // if form is open, update the day label
  if(_addClassOpen) updateAddFormDayLabel();
  renderTimetable();
}

function updateAddFormDayLabel(){
  var lbl = $('addClassDayLbl');
  if(!lbl) return;
  // S.ttDay: Mon=0..Sun=6 → DAY_SHORT is Mon,Tue,Wed,Thu,Fri,Sat,Sun
  lbl.textContent = 'Every ' + DAY_SHORT[S.ttDay];
}

function toggleAddClass(){
  _addClassOpen = !_addClassOpen;
  var form = $('addClassForm');
  form.classList.toggle('open', _addClassOpen);
  if(_addClassOpen){
    $('cSubject').value = ''; $('cTeacher').value = ''; $('cRoom').value = '';
    $('cFrom').value = ''; $('cTo').value = '';
    updateAddFormDayLabel();
  }
}

function pickClassColor(el){
  document.querySelectorAll('#classColorRow .c-dot').forEach(function(d){ d.classList.remove('on'); });
  el.classList.add('on');
  S.classColor = el.dataset.c;
}

function initClassColorRow(){
  var row = $('classColorRow');
  if(!row) return;
  row.innerHTML = CLASS_COLORS.map(function(c, i){
    return '<div class="c-dot' + (i===0 ? ' on' : '') + '" style="background:' + c + '" data-c="' + c + '" onclick="pickClassColor(this)"></div>';
  }).join('');
}

function saveClass(){
  var subject = $('cSubject').value.trim();
  var from    = $('cFrom').value;
  var to      = $('cTo').value;
  if(!subject || !from || !to){ toast('Subject and times required'); return; }
  if(!S.timetable[S.ttDay]) S.timetable[S.ttDay] = [];
  S.timetable[S.ttDay].push({
    id: uid(), subject: subject,
    teacher: $('cTeacher').value.trim(),
    room:    $('cRoom').value.trim(),
    from: from, to: to, color: S.classColor
  });
  persist();
  toggleAddClass();
  renderClassList();
  toast('Class saved for every ' + DAY_SHORT[S.ttDay]);
  haptic('success');
}

function delClass(id){
  S.timetable[S.ttDay] = (S.timetable[S.ttDay]||[]).filter(function(c){ return c.id !== id; });
  persist();
  renderClassList();
  toast('Removed');
}