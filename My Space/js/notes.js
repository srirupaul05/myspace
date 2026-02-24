'use strict';

var NOTE_COLORS = ['#6c5ce7','#d63089','#00c896','#00d4ff','#f0a500','#e84040','#444466'];

function renderNotes(){
  var all  = S.notes  || [];
  var cats = S.noteCategories || [];

  // cat bar
  var bar = $('catBar');
  bar.innerHTML =
    '<button class="cat-pill scrollable-x' + (S.noteCat==='all' ? ' on' : '') + '" ' +
      'style="' + (S.noteCat==='all' ? 'background:var(--accent);border-color:transparent' : '') + '" ' +
      'onclick="setNoteCat(\'all\')">All<span class="badge-count">' + all.length + '</span></button>' +
    cats.map(function(c){
      var cnt = all.filter(function(n){ return n.catId === c.id; }).length;
      var on  = S.noteCat === c.id;
      return '<button class="cat-pill' + (on ? ' on' : '') + '" ' +
        'style="' + (on ? 'background:' + c.color + ';border-color:' + c.color : '') + '" ' +
        'onclick="setNoteCat(\'' + c.id + '\')">' + c.name + '<span class="badge-count">' + cnt + '</span></button>';
    }).join('') +
    '<button class="cats-edit-btn" onclick="openManageCats()">Edit</button>';

  // filtered notes
  var notes = all
    .filter(function(n){ return S.noteCat === 'all' || n.catId === S.noteCat; })
    .sort(function(a,b){ return b.updatedAt - a.updatedAt; });

  var grid  = $('notesGrid');
  var empty = $('notesEmpty');

  if(notes.length === 0){ grid.innerHTML = ''; empty.classList.add('show'); return; }
  empty.classList.remove('show');

  grid.innerHTML = notes.map(function(n){
    var imgA   = (n.attachments||[]).find(function(a){ return a.type === 'image'; });
    var hasPdf = (n.attachments||[]).some(function(a){ return a.type === 'pdf'; });
    var catObj = cats.find(function(c){ return c.id === n.catId; });
    var date   = new Date(n.updatedAt).toLocaleDateString('en-IN',{month:'short',day:'numeric'});
    return '<div class="note-card" onclick="openNoteEditor(\'' + n.id + '\')">' +
      '<button class="note-del" onclick="event.stopPropagation();delNote(\'' + n.id + '\')">&#215;</button>' +
      '<div class="note-strip" style="background:' + n.color + '"></div>' +
      (imgA ? '<img class="note-thumb" src="' + imgA.data + '" alt="">' : '') +
      '<div class="note-body-wrap">' +
        '<div class="note-title">' + (n.title || 'Untitled') + '</div>' +
        (n.body ? '<div class="note-preview">' + n.body + '</div>' : '') +
        '<div class="note-foot">' +
          '<span class="note-date">' + date + '</span>' +
          '<span style="font-size:10px">' +
            (hasPdf ? '<span style="color:var(--sub)">PDF</span> ' : '') +
            (catObj ? '<span style="color:' + catObj.color + ';font-weight:700">' + catObj.name + '</span>' : '') +
          '</span>' +
        '</div>' +
      '</div>' +
    '</div>';
  }).join('');
}

function setNoteCat(id){ S.noteCat = id; renderNotes(); }

// ── EDITOR ────────────────────────────────────────────────────────────────────
function openNoteEditor(id){
  S.editNoteId = id;
  var note = id ? (S.notes||[]).find(function(n){ return n.id===id; }) : null;
  $('edTitle').value = note ? (note.title||'') : '';
  $('edBody').value  = note ? (note.body||'')  : '';
  S.noteColor = note ? (note.color||'#6c5ce7') : '#6c5ce7';
  S.noteAttachments = note ? JSON.parse(JSON.stringify(note.attachments||[])) : [];

  // color dots
  var row = $('edColorRow');
  row.innerHTML = NOTE_COLORS.map(function(c){
    var isWhite = c === '#444466';
    return '<div class="c-dot' + (c===S.noteColor?' on':'') + '" ' +
      'style="background:' + c + ';width:22px;height:22px" data-c="' + c + '" onclick="pickNoteColor(this)"></div>';
  }).join('');

  // cat selector
  var sel = $('edCatSel');
  sel.innerHTML = '<option value="">No category</option>' +
    (S.noteCategories||[]).map(function(c){ return '<option value="' + c.id + '">' + c.name + '</option>'; }).join('');
  if(note && note.catId) sel.value = note.catId;

  renderAttachList();

  var ed = $('noteEditor');
  ed.style.display = 'flex';
  requestAnimationFrame(function(){ ed.classList.add('open'); });
}

function closeNoteEditor(){
  var ed = $('noteEditor');
  ed.classList.remove('open');
  setTimeout(function(){ ed.style.display = 'none'; }, 350);
  S.editNoteId = null;
  S.noteAttachments = [];
}

function saveNote(){
  var title = $('edTitle').value.trim();
  var body  = $('edBody').value.trim();
  var catId = $('edCatSel').value || null;
  if(!title && !body && S.noteAttachments.length === 0){ toast('Note is empty'); return; }
  if(!S.notes) S.notes = [];
  if(S.editNoteId){
    var idx = S.notes.findIndex(function(n){ return n.id === S.editNoteId; });
    if(idx > -1) Object.assign(S.notes[idx], {title:title, body:body, color:S.noteColor, catId:catId, attachments:S.noteAttachments, updatedAt:Date.now()});
  } else {
    S.notes.unshift({id:uid(), title:title, body:body, color:S.noteColor, catId:catId, attachments:S.noteAttachments, createdAt:Date.now(), updatedAt:Date.now()});
  }
  persist();
  toast(S.editNoteId ? 'Note updated' : 'Note saved');
  haptic('success');
  closeNoteEditor();
  renderNotes();
}

function delNote(id){
  S.notes = (S.notes||[]).filter(function(n){ return n.id !== id; });
  persist();
  renderNotes();
  toast('Deleted');
}

function pickNoteColor(el){
  document.querySelectorAll('#edColorRow .c-dot').forEach(function(d){ d.classList.remove('on'); });
  el.classList.add('on');
  S.noteColor = el.dataset.c;
}

// ── ATTACHMENTS ───────────────────────────────────────────────────────────────
function renderAttachList(){
  var el = $('attachList');
  el.innerHTML = (S.noteAttachments||[]).map(function(a, i){
    var preview = a.type==='image' ? '<img class="attach-img-prev" src="' + a.data + '" alt="">' : '';
    return '<div class="attach-item">' +
      '<span style="font-size:18px">' + (a.type==='image' ? '&#128247;' : '&#128196;') + '</span>' +
      '<div style="flex:1;min-width:0"><div class="attach-name">' + a.name + '</div>' +
      '<div class="attach-size">' + a.size + '</div>' + preview + '</div>' +
      '<button class="btn-del" onclick="delAttach(' + i + ')">&#215;</button>' +
    '</div>';
  }).join('');
}

function delAttach(i){
  S.noteAttachments.splice(i, 1);
  renderAttachList();
}

function onImgPick(e){
  var f = e.target.files[0]; if(!f) return;
  if(f.size > 5*1024*1024){ toast('Image too large (max 5MB)'); return; }
  var r = new FileReader();
  r.onload = function(ev){
    S.noteAttachments.push({type:'image', name:f.name, size:fmtSize(f.size), mimeType:f.type, data:ev.target.result});
    renderAttachList(); toast('Image attached');
  };
  r.readAsDataURL(f); e.target.value = '';
}

function onPdfPick(e){
  var f = e.target.files[0]; if(!f) return;
  if(f.size > 10*1024*1024){ toast('PDF too large (max 10MB)'); return; }
  var r = new FileReader();
  r.onload = function(ev){
    S.noteAttachments.push({type:'pdf', name:f.name, size:fmtSize(f.size), mimeType:'application/pdf', data:ev.target.result});
    renderAttachList(); toast('PDF attached');
  };
  r.readAsDataURL(f); e.target.value = '';
}

// ── CATEGORIES ────────────────────────────────────────────────────────────────
function openManageCats(){ renderCatManage(); openModal('manageCatsModal'); }

function renderCatManage(){
  var el = $('catManageList');
  el.innerHTML = (S.noteCategories||[]).map(function(c){
    var cnt = (S.notes||[]).filter(function(n){ return n.catId===c.id; }).length;
    return '<div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--border)">' +
      '<div style="width:11px;height:11px;border-radius:50%;background:' + c.color + ';flex-shrink:0"></div>' +
      '<div style="flex:1;font-weight:600;font-size:14px">' + c.name + '</div>' +
      '<div style="font-size:11px;color:var(--muted);margin-right:6px">' + cnt + '</div>' +
      '<button class="btn-del" onclick="delCat(\'' + c.id + '\')">&#215;</button>' +
    '</div>';
  }).join('');
}

function addCat(){
  var name = $('newCatName').value.trim();
  if(!name){ toast('Enter a name'); return; }
  if(!S.noteCategories) S.noteCategories = [];
  S.noteCategories.push({id:uid(), name:name, color:$('newCatColor').value});
  $('newCatName').value = '';
  persist(); renderCatManage(); renderNotes(); toast('Category added');
}

function delCat(id){
  S.noteCategories = (S.noteCategories||[]).filter(function(c){ return c.id !== id; });
  (S.notes||[]).forEach(function(n){ if(n.catId===id) n.catId=null; });
  persist(); renderCatManage();
  if(S.noteCat === id) S.noteCat = 'all';
  renderNotes(); toast('Removed');
}