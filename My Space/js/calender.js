'use strict';

var CAL_HEADERS = '<div class="cal-dow">Mo</div><div class="cal-dow">Tu</div><div class="cal-dow">We</div><div class="cal-dow">Th</div><div class="cal-dow">Fr</div><div class="cal-dow">Sa</div><div class="cal-dow">Su</div>';

function renderCalendar(){
  var grid = document.getElementById('calGrid');
  var monthLbl = document.getElementById('calMonthLbl');
  var selLbl = document.getElementById('selDayLbl');
  if(!grid || !monthLbl) return; // guard against null

  monthLbl.textContent = MONTHS[S.calMonth] + ' ' + S.calYear;

  var first       = new Date(S.calYear, S.calMonth, 1);
  var startDow    = first.getDay() === 0 ? 6 : first.getDay() - 1;
  var daysInMonth = new Date(S.calYear, S.calMonth+1, 0).getDate();
  var today       = fmtDateKey(new Date());

  var html = CAL_HEADERS;
  for(var i = 0; i < startDow; i++){
    html += '<div class="cal-cell other"></div>';
  }
  for(var d = 1; d <= daysInMonth; d++){
    var key = S.calYear + '-' +
      String(S.calMonth + 1).padStart(2, '0') + '-' +
      String(d).padStart(2, '0');
    var cls = 'cal-cell';
    if(key === today)      cls += ' today';
    if(key === S.selDate)  cls += ' sel';
    if(S.events[key] && S.events[key].length > 0) cls += ' has-ev';
    html += '<div class="' + cls + '" data-date="' + key + '">' + d + '</div>';
  }
  grid.innerHTML = html;

  if(selLbl && S.selDate){
    var selD = new Date(S.selDate + 'T12:00:00');
    selLbl.textContent = selD.toLocaleDateString('en-IN', {weekday:'long', month:'long', day:'numeric'});
  }

  renderEventList();
}

// Event delegation - ONE listener on the grid instead of per-cell onclick
// This survives innerHTML rewrites and works even if cells have 0 height briefly
document.addEventListener('DOMContentLoaded', function(){
  document.addEventListener('click', function(e){
    var cell = e.target.closest && e.target.closest('.cal-cell');
    if(cell && cell.dataset.date && !cell.classList.contains('other')){
      selectDate(cell.dataset.date);
    }
  });
});

function selectDate(key){
  S.selDate = key;
  renderCalendar();
}

function renderEventList(){
  var evs   = S.events[S.selDate] || [];
  var el    = document.getElementById('eventList');
  var empty = document.getElementById('calEmpty');
  if(!el) return;
  if(evs.length === 0){
    el.innerHTML = '';
    if(empty) empty.classList.add('show');
    return;
  }
  if(empty) empty.classList.remove('show');
  el.innerHTML = evs.map(function(ev){
    return '<div class="event-item">' +
      '<div class="ev-dot" style="background:' + (ev.color || '#6c5ce7') + '"></div>' +
      '<div style="flex:1">' +
        '<div class="ev-title">' + ev.title + '</div>' +
        (ev.time ? '<div class="ev-time">' + ev.time + '</div>' : '') +
        (ev.note ? '<div class="ev-time">' + ev.note + '</div>' : '') +
      '</div>' +
      '<button class="btn-del" onclick="delEvent(\'' + S.selDate + '\',\'' + ev.id + '\')">&#215;</button>' +
    '</div>';
  }).join('');
}

function calMove(dir){
  S.calMonth += dir;
  if(S.calMonth < 0)  { S.calMonth = 11; S.calYear--; }
  if(S.calMonth > 11) { S.calMonth = 0;  S.calYear++; }
  renderCalendar();
}

function openEventModal(){
  var evDate = document.getElementById('evDate');
  var evTitle = document.getElementById('evTitle');
  var evTime = document.getElementById('evTime');
  var evNote = document.getElementById('evNote');
  if(evDate)  evDate.value  = S.selDate || '';
  if(evTitle) evTitle.value = '';
  if(evTime)  evTime.value  = '';
  if(evNote)  evNote.value  = '';
  openModal('eventModal');
}

function saveEvent(){
  var title = document.getElementById('evTitle').value.trim();
  var date  = document.getElementById('evDate').value;
  if(!title){ toast('Event name required'); return; }
  if(!date){  toast('Please pick a date'); return; }
  S.selDate = date;
  if(!S.events[date]) S.events[date] = [];
  S.events[date].push({
    id:    uid(),
    title: title,
    time:  document.getElementById('evTime').value  || null,
    color: document.getElementById('evColor').value || '#6c5ce7',
    note:  document.getElementById('evNote').value.trim() || null
  });
  persist();
  closeModal('eventModal');
  renderCalendar();
  toast('Event saved');
  haptic('success');
}

function delEvent(date, id){
  if(!S.events[date]) return;
  S.events[date] = S.events[date].filter(function(e){ return e.id !== id; });
  persist();
  renderCalendar();
  toast('Removed');
}