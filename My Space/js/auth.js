'use strict';

function initAuth(){
  // auto login if session exists
  var sess = getSession();
  if(sess){
    var users = getUsers();
    var valid = users.find(function(u){ return u.username === sess.username; });
    if(valid){ bootApp(valid); return; }
  }
  showAuthScreen();
}

function showAuthScreen(){
  var users = getUsers();
  $('authScreen').style.display = 'flex';
  $('app').style.display = 'none';

  if(users.length === 0){
    // first user - show signup directly, no invite needed
    $('authTabs').style.display = 'flex';
    $('authTabs').style.justifyContent = 'center';
    switchAuthTab('signup');
    $('inviteWrap').style.display = 'none';
    $('signupHint').textContent = 'You will be the admin of this app.';
    // hide login tab for first user
    document.querySelectorAll('.auth-tab')[0].style.display = 'none';
  } else {
    renderUserList(users);
    $('userSelectSection').style.display = 'block';
  }
}

function renderUserList(users){
  $('userList').innerHTML = users.map(function(u, i){
    var c = AV_COLORS[i % AV_COLORS.length];
    var initials = u.displayName.slice(0,2).toUpperCase();
    return '<div class="user-row" onclick="selectUser(\'' + u.username + '\')">' +
      '<div class="user-avatar" style="background:linear-gradient(135deg,' + c[0] + ',' + c[1] + ')">' + initials + '</div>' +
      '<div><div class="user-dname">' + u.displayName + (i===0 ? ' <span class="badge badge-admin">admin</span>' : '') + '</div>' +
      '<div class="user-uname">@' + u.username + '</div></div>' +
      '<div class="user-arrow">&#8250;</div>' +
    '</div>';
  }).join('');
}

function selectUser(username){
  $('userSelectSection').style.display = 'none';
  $('authTabs').style.display = 'flex';
  $('backLink').style.display = 'block';
  switchAuthTab('login');
  var inp = $('loginUser');
  inp.value = username; inp.readOnly = true; inp.style.opacity = '.55';
  $('loginPass').focus();
}

function backToList(){
  var users = getUsers();
  renderUserList(users);
  $('userSelectSection').style.display = 'block';
  $('authTabs').style.display = 'none';
  $('backLink').style.display = 'none';
  var inp = $('loginUser');
  inp.readOnly = false; inp.style.opacity = '1'; inp.value = '';
  $('loginPass').value = '';
  $('authErr').textContent = '';
}

function showNewSignup(){
  $('userSelectSection').style.display = 'none';
  $('authTabs').style.display = 'flex';
  $('backLink').style.display = 'block';
  // show both tabs for existing user flow
  document.querySelectorAll('.auth-tab').forEach(function(t){ t.style.display = ''; });
  switchAuthTab('signup');
}

function switchAuthTab(tab){
  document.querySelectorAll('.auth-tab').forEach(function(b, i){
    b.classList.toggle('on', (tab === 'login' ? i===0 : i===1));
  });
  $('loginPanel').style.display  = tab === 'login'  ? 'flex' : 'none';
  $('signupPanel').style.display = tab === 'signup' ? 'flex' : 'none';
  $('loginPanel').classList.toggle('on',  tab === 'login');
  $('signupPanel').classList.toggle('on', tab === 'signup');
  $('authErr').textContent = '';
}

function toggleEye(inputId, btn){
  var inp = $(inputId);
  inp.type = inp.type === 'password' ? 'text' : 'password';
  btn.textContent = inp.type === 'password' ? '👁' : '🙈';
}

function doLogin(){
  var username = $('loginUser').value.trim().toLowerCase();
  var pass     = $('loginPass').value;
  var err      = $('authErr');
  if(!username || !pass){ err.textContent = 'Fill in all fields'; return; }
  var users = getUsers();
  var u = users.find(function(x){ return x.username === username; });
  if(!u){ err.textContent = 'User not found'; return; }
  if(u.password !== pass){ err.textContent = 'Wrong password'; $('loginPass').value = ''; return; }
  setSession(u);
  bootApp(u);
}

function doSignup(){
  var name     = $('signupName').value.trim();
  var username = $('signupUser').value.trim().toLowerCase().replace(/\s+/g,'');
  var pass     = $('signupPass').value;
  var invite   = $('signupInvite').value.trim().toUpperCase();
  var err      = $('authErr');

  if(!name || !username || !pass){ err.textContent = 'Fill in all fields'; return; }
  if(username.length < 3){ err.textContent = 'Username min 3 chars'; return; }
  if(pass.length < 4){ err.textContent = 'Password min 4 chars'; return; }
  var users = getUsers();
  if(users.length > 0 && invite !== getInvite()){ err.textContent = 'Invalid invite code'; return; }
  if(users.find(function(x){ return x.username === username; })){ err.textContent = 'Username taken'; return; }

  var newUser = {username:username, displayName:name, password:pass, joinedAt:new Date().toISOString()};
  users.push(newUser);
  saveUsers(users);
  initUserData(username);
  setSession(newUser);
  bootApp(newUser);
}

function bootApp(user){
  loadUserState(user);
  S.currentUser = user;
  S.isAdmin = isAdmin(user.username);
  $('authScreen').classList.add('out');
  setTimeout(function(){
    $('authScreen').style.display = 'none';
    $('authScreen').classList.remove('out');
    $('app').style.display = 'flex';
    startApp();
  }, 400);
}

function logout(){
  persist();
  clearSession();
  S.currentUser = null;
  $('app').style.display = 'none';
  // reset auth UI
  $('authTabs').style.display = 'none';
  $('loginPanel').style.display = 'none';
  $('signupPanel').style.display = 'none';
  $('backLink').style.display = 'none';
  $('authErr').textContent = '';
  $('loginUser').readOnly = false; $('loginUser').style.opacity = '1'; $('loginUser').value = ''; $('loginPass').value = '';
  document.querySelectorAll('.auth-tab').forEach(function(t){ t.style.display = ''; });
  showAuthScreen();
}

// ── ADMIN ─────────────────────────────────────────────────────────────────────
function openAdmin(){
  if(!S.isAdmin){ toast('Admin only'); return; }
  renderAdmin();
  $('adminPanel').classList.add('open');
}
function closeAdmin(){ $('adminPanel').classList.remove('open'); }

function renderAdmin(){
  $('inviteCodeVal').textContent = getInvite();
  var users = getUsers();
  $('adminUserList').innerHTML = users.map(function(u, i){
    return '<div class="card-row" style="margin-bottom:8px">' +
      '<div style="flex:1">' +
        '<div style="font-weight:700;font-size:14px">' + u.displayName + (i===0 ? ' <span class="badge badge-admin">admin</span>' : '') + '</div>' +
        '<div style="font-size:12px;color:var(--sub)">@' + u.username + '</div>' +
      '</div>' +
      (i > 0 ? '<button class="btn btn-danger btn-sm" onclick="revokeUser(\'' + u.username + '\')">Remove</button>' : '') +
    '</div>';
  }).join('');
}

function copyInvite(){
  var code = getInvite();
  if(navigator.clipboard){
    navigator.clipboard.writeText(code).then(function(){ toast('Code copied: ' + code); }).catch(function(){ toast('Code: ' + code); });
  } else {
    toast('Code: ' + code);
  }
}

function regenInvite(){
  setInvite(genCode());
  renderAdmin();
  toast('New invite code generated');
}

function revokeUser(username){
  if(!confirm('Remove @' + username + '? This cannot be undone.')) return;
  var users = getUsers().filter(function(u){ return u.username !== username; });
  saveUsers(users);
  localStorage.removeItem(KEYS.data(username));
  renderAdmin();
  toast('@' + username + ' removed');
}