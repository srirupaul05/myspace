'use strict';

function renderCountdown(){
  var el    = $('cdList');
  var empty = $('cdEmpty');
  var items = S.countdown || [];

  if(items.length === 0){ el.innerHTML = ''; empty.classList.add('show'); return; }
  empty.classList.remove('show');

  var now = new Date();
  el.innerHTML = items.map(function(c){
    var target = new Date(c.target);
    var diff   = target - now;
    var inner  = '';
    if(diff <= 0){
      inner = '<div class="cd-expired">This event has passed</div>';
    } else {
      var s    = Math.floor(diff/1000);
      var days = Math.floor(s/86400); s %= 86400;
      var hrs  = Math.floor(s/3600);  s %= 3600;
      var mins = Math.floor(s/60);
      var secs = s % 60;
      inner = '<div class="cd-blocks">' +
        '<div class="cd-block"><div class="cd-n">' + days + '</div><div class="cd-l">Days</div></div>' +
        '<div class="cd-block"><div class="cd-n">' + String(hrs).padStart(2,'0')  + '</div><div class="cd-l">Hrs</div></div>' +
        '<div class="cd-block"><div class="cd-n">' + String(mins).padStart(2,'0') + '</div><div class="cd-l">Min</div></div>' +
        '<div class="cd-block"><div class="cd-n">' + String(secs).padStart(2,'0') + '</div><div class="cd-l">Sec</div></div>' +
      '</div>';
    }
    return '<div class="cd-card">' +
      '<div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:0">' +
        '<div>' +
          '<div class="cd-name">' + c.name + '</div>' +
          '<div class="cd-target">' + target.toLocaleDateString('en-IN',{weekday:'short',month:'short',day:'numeric',year:'numeric'}) + (c.showTime && c.time ? ' at ' + c.time : '') + '</div>' +
        '</div>' +
        '<button class="btn-del" onclick="delCountdown(\'' + c.id + '\')">&#215;</button>' +
      '</div>' +
      inner +
    '</div>';
  }).join('');
}

function saveCountdown(){
  var name = $('cdName').value.trim();
  var date = $('cdDate').value;
  var time = $('cdTime').value;
  if(!name || !date){ toast('Name and date required'); return; }
  var target = date + (time ? 'T' + time + ':00' : 'T00:00:00');
  S.countdown.push({ id:uid(), name:name, target:target, time:time||null, showTime:!!time });
  persist();
  closeModal('cdModal');
  nav('countdown');
  $('cdName').value = ''; $('cdDate').value = ''; $('cdTime').value = '';
  toast('Timer added');
  haptic('success');
}

function delCountdown(id){
  S.countdown = S.countdown.filter(function(c){ return c.id !== id; });
  persist();
  renderCountdown();
  toast('Removed');
}