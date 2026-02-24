'use strict';

var PRIO_COLORS = {high:'var(--red)', med:'var(--amber)', low:'var(--green)'};

function renderTasks(){
  var today = fmtDateKey(new Date());
  var all   = S.tasks;
  var done  = all.filter(function(t){ return t.done; }).length;
  var late  = all.filter(function(t){ return !t.done && t.due && t.due < today; }).length;

  $('sTot').textContent  = all.length;
  $('sDone').textContent = done;
  $('sLate').textContent = late;

  var list = all.filter(function(t){
    var f = S.taskFilter;
    if(f === 'all')     return true;
    if(f === 'done')    return t.done;
    if(f === 'pending') return !t.done;
    if(f === 'overdue') return !t.done && t.due && t.due < today;
    if(f === 'high')    return t.priority === 'high';
    return true;
  });

  var el    = $('taskList');
  var empty = $('taskEmpty');

  if(list.length === 0){ el.innerHTML = ''; empty.classList.add('show'); return; }
  empty.classList.remove('show');

  el.innerHTML = list.map(function(t){
    var isLate = !t.done && t.due && t.due < today;
    var dueStr = t.due ? new Date(t.due + 'T00:00:00').toLocaleDateString('en-IN',{month:'short',day:'numeric'}) : '';
    return '<div class="task-item' + (t.done ? ' done' : '') + '">' +
      '<div class="prio-bar" style="background:' + (PRIO_COLORS[t.priority]||'var(--muted)') + '"></div>' +
      '<div class="task-check' + (t.done ? ' on' : '') + '" onclick="toggleTask(\'' + t.id + '\',event)">' + (t.done ? '&#10003;' : '') + '</div>' +
      '<div style="flex:1;min-width:0">' +
        '<div class="task-title">' + t.title + '</div>' +
        (dueStr ? '<div class="task-due' + (isLate ? ' late' : '') + '">' + (isLate ? 'Overdue &mdash; ' : 'Due ') + dueStr + '</div>' : '') +
      '</div>' +
      '<button class="btn-del" onclick="delTask(\'' + t.id + '\')">&#215;</button>' +
    '</div>';
  }).join('');
}

function setFilter(f, btn){
  S.taskFilter = f;
  document.querySelectorAll('#page-tasks .pill').forEach(function(p){ p.classList.remove('on'); });
  btn.classList.add('on');
  renderTasks();
}

function saveTask(){
  var title = $('tTitle').value.trim();
  if(!title){ toast('Task name required'); return; }
  S.tasks.unshift({
    id: uid(), title: title,
    due: $('tDue').value || null,
    priority: $('tPrio').value,
    done: false, createdAt: Date.now()
  });
  persist();
  closeModal('taskModal');
  renderTasks();
  $('tTitle').value = ''; $('tDue').value = ''; $('tPrio').value = 'med';
  toast('Task added');
  haptic('success');
}

function toggleTask(id, e){
  var t = S.tasks.find(function(x){ return x.id === id; });
  if(!t) return;
  t.done = !t.done;
  if(t.done){
    haptic('success');
    confettiBurst(e ? e.clientX : 180, e ? e.clientY : 300);
    toast('Done! Nice one');
  } else {
    haptic();
  }
  persist();
  renderTasks();
}

function delTask(id){
  S.tasks = S.tasks.filter(function(t){ return t.id !== id; });
  persist();
  renderTasks();
  toast('Removed');
}