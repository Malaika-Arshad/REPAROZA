(() => {
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const models = window.REPAROZA_MODELS || [];
  const get = key => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };
  const set = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const user = () => get('reparozaUser');
  const bookings = () => get('reparozaBookings') || [];
  const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const toast = message => { const el=$('toast'); if(!el)return; el.textContent=message; el.classList.add('show'); clearTimeout(window.__toast); window.__toast=setTimeout(()=>el.classList.remove('show'),2800); };
  const file = location.pathname.split('/').pop() || 'index.html';
  const protectedPage = ['booking.html','dashboard.html','confirmation.html'].includes(file);
  const repairInfo = {
    'Screen replacement': {price:'PKR 4,500–18,000',time:'Usually 2–4 hours'},
    'Battery replacement': {price:'PKR 2,500–8,500',time:'Usually 1–2 hours'},
    'Charging port repair': {price:'PKR 1,500–5,000',time:'Usually 2–4 hours'},
    'Camera repair': {price:'PKR 2,500–9,000',time:'Usually 2–4 hours'},
    'Speaker & microphone': {price:'PKR 1,200–4,500',time:'Usually 1–3 hours'},
    'Software support': {price:'PKR 800–2,500',time:'Usually 1–2 hours'},
    'Water damage inspection': {price:'PKR 500–2,000',time:'Inspection: 1–2 hours; repair may take 1–3 days'},
    'General diagnostics': {price:'PKR 500–1,500',time:'Usually 1–2 hours'}
  };
  const estimateFor = service => repairInfo[service] || {price:'Select a service to see the price',time:'Estimated repair time will appear here.'};

  // Require an account before booking or opening personal repair records.
  if (protectedPage && !user()) {
    const next = file + location.search;
    location.replace('login.html?next=' + encodeURIComponent(next));
    return;
  }

  // Responsive navigation and signed-in account indicator.
  if ($('menuToggle')) $('menuToggle').addEventListener('click', () => $('mainNav').classList.toggle('open'));
  const accountMenu = $('accountMenu');
  const accountDropdown = $('accountDropdown');
  if (user()) {
    if ($('loginNav')) {
      const accountInitials = user().name.trim().split(/\\s+/).filter(Boolean).slice(0, 2).map(part => part.charAt(0).toUpperCase()).join('');
      $('loginNav').textContent = accountInitials || 'U';
      $('loginNav').classList.add('account-avatar');
      $('loginNav').title = user().name + ' · My account';
      $('loginNav').setAttribute('aria-label', user().name + ' · My account');
      $('loginNav').href = 'dashboard.html';
      $('loginNav').setAttribute('aria-haspopup', 'true');
      $('loginNav').setAttribute('aria-expanded', 'false');
      $('loginNav').addEventListener('click', event => {
        event.preventDefault();
        const isOpen = accountDropdown && !accountDropdown.hidden;
        if (accountDropdown) accountDropdown.hidden = isOpen;
        $('loginNav').setAttribute('aria-expanded', String(!isOpen));
      });
    }
    if ($('accountName')) $('accountName').textContent = user().name;
    // Ask for confirmation before ending the customer's session.
    const logoutDialog = document.createElement('div');
    logoutDialog.className = 'logout-confirm-backdrop';
    logoutDialog.id = 'logoutConfirmDialog';
    logoutDialog.hidden = true;
    logoutDialog.innerHTML = `
      <section class="logout-confirm-box" role="dialog" aria-modal="true" aria-labelledby="logoutConfirmTitle" aria-describedby="logoutConfirmMessage">
        <h2 id="logoutConfirmTitle">Are you sure you want to log out?</h2>
        <div class="logout-confirm-actions">
          <button type="button" class="logout-no" id="logoutNo">No</button>
          <button type="button" class="logout-yes" id="logoutYes">Yes</button>
        </div>
      </section>`;
    document.body.appendChild(logoutDialog);
    const closeLogoutDialog = () => {
      logoutDialog.hidden = true;
      if ($('accountLogout')) $('accountLogout').focus();
    };
    if ($('accountLogout')) $('accountLogout').addEventListener('click', () => {
      if (accountDropdown) accountDropdown.hidden = true;
      if ($('loginNav')) $('loginNav').setAttribute('aria-expanded', 'false');
      logoutDialog.hidden = false;
      $('logoutNo').focus();
    });
    $('logoutNo').addEventListener('click', closeLogoutDialog);
    $('logoutYes').addEventListener('click', () => {
      localStorage.removeItem('reparozaUser');
      location.href = 'index.html';
    });
    logoutDialog.addEventListener('click', event => {
      if (event.target === logoutDialog) closeLogoutDialog();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !logoutDialog.hidden) closeLogoutDialog();
    });
    document.addEventListener('click', event => {
      if (accountMenu && !accountMenu.contains(event.target) && accountDropdown) {
        accountDropdown.hidden = true;
        if ($('loginNav')) $('loginNav').setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && accountDropdown) {
        accountDropdown.hidden = true;
        if ($('loginNav')) $('loginNav').setAttribute('aria-expanded', 'false');
      }
    });
  }

  const brands = [...new Set(models.map(m => m.brand))];
  function imageMarkup(model) {
    const genericPhoto = 'assets/phone-photo-fallback.png';
    const src = model.photo || genericPhoto;
    return `<img src="${src}" alt="${safe(model.brand+' '+model.name)}" loading="lazy" onerror="this.onerror=null;this.src='${genericPhoto}'">`;
  }
  function modelCard(model, selected=false) {
    return `<article class="model-card ${selected?'selected':''} ${model.available===false?'unavailable':''}" data-key="${model.key}" tabindex="0" role="button" aria-label="${model.available===false?'Unavailable':'Select'} ${safe(model.brand+' '+model.name)}">${imageMarkup(model)}<h3>${safe(model.name)}</h3><small>${safe(model.brand)}</small><span class="choose">${model.available===false?'Not available right now':selected?'✓ Selected':'Select this model'}</span></article>`;
  }

  // Full model catalogue with brand filters and live search.
  if ($('phoneGrid')) {
    let activeBrand = 'All';
    const filters = $('brandFilters');
    filters.innerHTML = ['All',...brands].map(b=>`<button class="brand-filter ${b==='All'?'active':''}" data-brand="${safe(b)}">${safe(b)}</button>`).join('');
    const render = () => {
      const term = ($('modelSearch').value || '').toLowerCase();
      const shown = models.filter(m => (activeBrand==='All'||m.brand===activeBrand) && (m.name+' '+m.brand).toLowerCase().includes(term));
      $('phoneGrid').innerHTML = shown.map(m=>modelCard(m)).join('') || '<p>No matching models found. Try another search.</p>';
      $('modelCount').textContent = `Showing ${shown.length} phone models across ${activeBrand==='All'?'all brands':activeBrand}.`;
      document.querySelectorAll('#phoneGrid .model-card').forEach(card => {
        const choose=()=>{const m=models.find(x=>x.key===card.dataset.key);location.href='booking.html?brand='+encodeURIComponent(m.brand)+'&model='+encodeURIComponent(m.name)};
        card.addEventListener('click',choose);card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}});
      });
    };
    filters.addEventListener('click',e=>{const b=e.target.closest('[data-brand]');if(!b)return;activeBrand=b.dataset.brand;filters.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));render();});
    $('modelSearch').addEventListener('input',render); render();
  }

  // Booking: brand selection reveals only that brand's actual model choices with product images.
  if ($('brandSelect')) {
    $('brandSelect').innerHTML += brands.map(b=>`<option>${safe(b)}</option>`).join('');
    const brandSelect=$('brandSelect'), modelSearch=$('modelSearchBooking'), modelGrid=$('bookingModels');
    let selectedKey='';
    function showChosenPhone(phone) {
      const card=[...modelGrid.querySelectorAll('.model-card')].find(c=>c.dataset.key===String(phone.key));
      const picture=card&&card.querySelector('img');
      const box=document.createElement('div'); box.className='chosen-phone';
      if(picture){const img=document.createElement('img');img.src=picture.getAttribute('src');img.alt=phone.brand+' '+phone.name;box.appendChild(img);}
      const text=document.createElement('div');
      text.innerHTML=`<small>SELECTED PHONE</small><strong>${safe(phone.name)}</strong><span>${safe(phone.brand)}</span><a href="phones.html">Change phone</a>`;
      box.appendChild(text);
      brandSelect.closest('.form-grid').classList.add('hidden');
      const choice=document.querySelector('.phone-choice'); choice.classList.add('hidden');
      choice.before(box); $('bookingNextStep').classList.add('hidden');
      const intro=document.querySelector('.page-hero p'); if(intro) intro.textContent='Your phone is selected. Fill in the repair details below.';
    }
    function renderModels() {
      const brand=brandSelect.value, term=(modelSearch.value||'').toLowerCase();
      const list=models.filter(m=>(!brand||m.brand===brand)&&(m.name+' '+m.brand).toLowerCase().includes(term));
      modelGrid.innerHTML=list.length?list.map(m=>modelCard(m,m.key===selectedKey)).join(''):'<p>No models found for this search.</p>';
      modelGrid.querySelectorAll('.model-card').forEach(card=>{
        const select=()=>{const m=models.find(x=>x.key===card.dataset.key);if(m.available===false){$('bookingError').textContent=m.brand+' '+m.name+' is not available for booking right now. Please choose another model.';$('bookingError').classList.remove('hidden');return;}selectedKey=card.dataset.key;$('bookingError').classList.add('hidden');$('selectedModel').value=m.brand+' '+m.name;$('selectedLabel').textContent='Selected phone: '+m.brand+' '+m.name+' ✓ Scroll down — your repair form is now unlocked below.';$('bookingDetails').classList.remove('hidden');$('bookingNextStep').classList.remove('hidden');$('bookingDetails').querySelectorAll('input,select,textarea,button').forEach(el=>el.disabled=false);renderModels();$('bookingNextStep').scrollIntoView({behavior:'smooth',block:'center'});};
        card.addEventListener('click',select);card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select();}});
      });
    }
    $('bookingDetails').querySelectorAll('input,select,textarea,button').forEach(el=>el.disabled=true);
    brandSelect.addEventListener('change',()=>{selectedKey='';$('selectedModel').value='';$('selectedLabel').textContent='No phone model selected yet. Select a model to unlock the repair details.';$('bookingDetails').classList.add('hidden');$('bookingNextStep').classList.add('hidden');$('bookingDetails').querySelectorAll('input,select,textarea,button').forEach(el=>el.disabled=true);$('bookingError').classList.add('hidden');modelSearch.value='';renderModels();});
    modelSearch.addEventListener('input',renderModels);
    if(params.get('brand')) brandSelect.value=params.get('brand');
    renderModels();
    if(params.get('model')) {
      const found=models.find(m=>m.name.toLowerCase()===params.get('model').toLowerCase() && (!params.get('brand')||m.brand===params.get('brand')));
      if(found && found.available!==false){selectedKey=found.key;$('selectedModel').value=found.brand+' '+found.name;$('selectedLabel').textContent='Selected phone: '+found.brand+' '+found.name+' ✓ Your repair form is unlocked below — scroll down to continue.';$('bookingDetails').classList.remove('hidden');$('bookingNextStep').classList.remove('hidden');$('bookingDetails').querySelectorAll('input,select,textarea,button').forEach(el=>el.disabled=false);renderModels();showChosenPhone(found);}else if(found){$('bookingError').textContent=found.brand+' '+found.name+' is not available for booking right now. Please choose another model.';$('bookingError').classList.remove('hidden');}
    }
    if(params.get('service')) $('serviceSelect').value=params.get('service').replaceAll('%20',' ');
    const updateEstimate=()=>{const info=estimateFor($('serviceSelect').value);if($('estimatePrice'))$('estimatePrice').textContent=info.price;if($('estimateTime'))$('estimateTime').textContent=info.time;};
    $('serviceSelect').addEventListener('change',updateEstimate);updateEstimate();
    const updateAddress=()=>{const doorstep=$('visitType').value==='Doorstep pickup & delivery';$('addressField').classList.toggle('hidden',!doorstep);$('customerAddress').required=doorstep;};
    $('visitType').addEventListener('change',updateAddress);updateAddress();
    $('visitDate').min=new Date().toISOString().slice(0,10);
    $('bookingForm').addEventListener('submit',e=>{
      e.preventDefault();
      const error=$('bookingError');error.classList.add('hidden');
      if(!user()){location.href='login.html?next='+encodeURIComponent('booking.html'+location.search);return;}
      if(!selectedKey){error.textContent='Please select your exact phone model from the pictures.';error.classList.remove('hidden');return;}
      const m=models.find(x=>x.key===selectedKey);
      if(!m || m.available===false){error.textContent=(m?m.brand+' '+m.name:'This phone model')+' is not available for booking. Please select an available model.';error.classList.remove('hidden');return;}
      if($('visitType').value==='Doorstep pickup & delivery'&&!$('customerAddress').value.trim()){error.textContent='Please enter your pickup address for doorstep service.';error.classList.remove('hidden');return;}const estimate=estimateFor($('serviceSelect').value);const record={id:'RPZ-'+Math.floor(10000+Math.random()*89999),name:user().name,email:user().email,model:m.brand+' '+m.name,brand:m.brand,service:$('serviceSelect').value,date:$('visitDate').value,phone:$('customerPhone').value,address:$('customerAddress').value.trim(),visit:$('visitType').value,details:$('issueDetails').value,price:estimate.price,repairTime:estimate.time,status:'Request received',created:new Date().toISOString()};
      const all=bookings();all.unshift(record);set('reparozaBookings',all);sessionStorage.setItem('reparozaLastBooking',record.id);
      location.href='confirmation.html?id='+encodeURIComponent(record.id);
    });
  }

  // Preserve the original destination when switching between login and sign-up.
  if (params.get('next')) {
    document.querySelectorAll('a[href="register.html"]').forEach(a => a.href='register.html?next='+encodeURIComponent(params.get('next')));
    document.querySelectorAll('a[href="login.html"]').forEach(a => a.href='login.html?next='+encodeURIComponent(params.get('next')));
  }

  // Gmail validation and clear, live password requirements for demo accounts.
  const validGmail = email => /^[a-z0-9._%+-]+@gmail\.com$/i.test(email);
  const passwordChecks = pass => ({
    length: pass.length >= 8,
    upper: /[A-Z]/.test(pass),
    lower: /[a-z]/.test(pass),
    number: /[0-9]/.test(pass),
    special: /[^A-Za-z0-9]/.test(pass)
  });
  const strongPassword = pass => Object.values(passwordChecks(pass)).every(Boolean);
  function updatePasswordRules(input, list) {
    if (!input || !list) return;
    const update = () => {
      const checks = passwordChecks(input.value);
      list.querySelectorAll('[data-rule]').forEach(item => {
        const ok = !!checks[item.dataset.rule];
        item.classList.toggle('met', ok);
        item.setAttribute('aria-label', (ok ? 'Met: ' : 'Not met: ') + item.textContent);
      });
    };
    input.addEventListener('input', update); update();
  }
  updatePasswordRules($('registerPassword'), $('passwordRules'));
  updatePasswordRules($('resetPassword'), $('resetRules'));

  if ($('registerForm')) $('registerForm').addEventListener('submit', e => {
    e.preventDefault();
    const name=$('registerName').value.trim(), email=$('registerEmail').value.trim().toLowerCase(), phone=$('registerPhone').value.trim(), pass=$('registerPassword').value;
    const error=$('registerError'); error.classList.add('hidden');
    if (!validGmail(email)) { error.textContent='Please enter a valid Gmail address ending in @gmail.com.'; error.classList.remove('hidden'); $('registerEmail').focus(); return; }
    if (!/^03[0-9]{9}$/.test(phone)) { error.textContent='Please enter an 11-digit mobile number starting with 03.'; error.classList.remove('hidden'); return; }
    if (!strongPassword(pass)) { error.textContent='Your password must meet all five requirements shown below.'; error.classList.remove('hidden'); $('registerPassword').focus(); return; }
    let accounts=get('reparozaAccounts')||[];
    if (accounts.some(a=>a.email===email)) { error.textContent='An account already exists with this Gmail. Please log in using the same address and password.'; error.classList.remove('hidden'); return; }
    accounts.push({name,email,phone,pass}); set('reparozaAccounts',accounts); set('reparozaUser',{name,email,phone});
    const next=params.get('next')||'dashboard.html'; location.href=/^[a-z-]+\.html(\?.*)?$/.test(next)?next:'dashboard.html';
  });

  // Password reset is an in-browser prototype flow; no email is sent.
  if ($('forgotPassword')) $('forgotPassword').addEventListener('click', e => {
    e.preventDefault();
    const panel = $('resetPanel');
    panel.classList.remove('hidden');
    $('resetError').classList.add('hidden');
    $('resetEmail').focus();
    panel.scrollIntoView({behavior:'smooth', block:'nearest'});
  });
  if ($('resetSubmit')) $('resetSubmit').addEventListener('click', () => {
    const email=$('resetEmail').value.trim().toLowerCase(), fresh=$('resetPassword').value, error=$('resetError');
    error.classList.add('hidden');
    if (!validGmail(email)) { error.textContent='Enter a valid Gmail address ending in @gmail.com.'; error.classList.remove('hidden'); return; }
    if (!strongPassword(fresh)) { error.textContent='Please meet all five password requirements before continuing.'; error.classList.remove('hidden'); return; }
    const accounts=get('reparozaAccounts')||[], acc=accounts.find(x=>x.email===email);
    if (!acc) { error.textContent='No Reparoza account was found for this Gmail address in this browser. Create an account first if you have not registered here.'; error.classList.remove('hidden'); return; }
    acc.pass=fresh; set('reparozaAccounts',accounts); $('resetPanel').classList.add('hidden'); $('loginEmail').value=email; $('loginPassword').value='';
    $('loginError').textContent='Password updated successfully. You can now log in with your new password.'; $('loginError').classList.remove('hidden');
  });

  if ($('loginForm')) $('loginForm').addEventListener('submit', e => {
    e.preventDefault(); const email=$('loginEmail').value.trim().toLowerCase(), pass=$('loginPassword').value, error=$('loginError'); error.classList.add('hidden');
    if (!validGmail(email)) { error.textContent='Please enter a valid Gmail address ending in @gmail.com.'; error.classList.remove('hidden'); $('loginEmail').focus(); return; }
    if (!pass) { error.textContent='Please enter your password.'; error.classList.remove('hidden'); $('loginPassword').focus(); return; }
    const accounts=get('reparozaAccounts')||[], acc=accounts.find(a=>a.email===email);
    if (!acc) { error.textContent='No account found. Please create an account first.'; error.classList.remove('hidden'); $('loginEmail').focus(); return; }
    if (acc.pass!==pass) { error.textContent='Incorrect password. Please try again.'; error.classList.remove('hidden'); $('loginPassword').focus(); return; }
    set('reparozaUser',{name:acc.name,email:acc.email,phone:acc.phone}); const next=params.get('next')||'dashboard.html';
    location.href=/^[a-z-]+\.html(\?.*)?$/.test(next)?next:'dashboard.html';
  });

  // Dashboard shows only the current user's own bookings.
  if ($('dashboardTitle')) {
    const u=user();$('dashboardTitle').innerHTML=`Welcome, <em>${safe(u.name.split(' ')[0])}.</em>`;
    const mine=bookings().filter(b=>b.email===u.email);
    $('myBookings').innerHTML=mine.length?mine.map(b=>`<tr><td><b>${safe(b.id)}</b></td><td>${safe(b.model)}</td><td>${safe(b.service)}</td><td>${safe(b.date)}</td><td><span class="status-pill">${safe(b.status)}</span></td><td><a class="receipt-link" href="confirmation.html?id=${encodeURIComponent(b.id)}">View receipt ↗</a></td></tr>`).join(''):'<tr><td colspan="5">You have not booked a repair yet.</td></tr>';
  }

  if ($('confirmationId')) {
    const id=params.get('id')||sessionStorage.getItem('reparozaLastBooking')||'';
    const b=bookings().find(x=>x.id===id);
    if(b){$('confirmationId').textContent=b.id;$('confirmationText').textContent=`Thank you, ${b.name}. Your repair request has been saved. This is your booking receipt.`;const put=(id,value)=>{const el=$(id);if(el)el.textContent=value||'—';};put('receiptName',b.name);put('receiptEmail',b.email);put('receiptPhone',b.phone);put('receiptCreated',new Date(b.created).toLocaleString());put('receiptModel',b.model);put('receiptService',b.service);put('receiptDate',b.date);put('receiptVisit',b.visit);put('receiptAddress',b.address||'Not required');put('receiptPrice',b.price||estimateFor(b.service).price);put('receiptTime',b.repairTime||estimateFor(b.service).time);put('receiptStatus',b.status);put('receiptIssue',b.details||'No additional details provided.');}
  }

  if ($('trackForm')) $('trackForm').addEventListener('submit',e=>{
    e.preventDefault();const id=$('trackId').value.trim().toUpperCase(),phone=$('trackPhone').value.replace(/\D/g,'');
    const b=bookings().find(x=>x.id===id&&x.phone.replace(/\D/g,'')===phone);
    const result=$('trackResult');
    if(!b){result.innerHTML='<div class="error">We could not find a booking with that reference and phone number. Please check both details.</div>';return;}
    const stages=['Request received','Diagnosis','Repair in progress','Ready for collection'];const active=Math.max(0,stages.indexOf(b.status));
    result.innerHTML=`<div class="notice"><b>${safe(b.model)}</b> · ${safe(b.service)}<br>Current status: <b>${safe(b.status)}</b><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:18px">${stages.map((s,i)=>`<div style="border-top:4px solid ${i<=active?'#3159b7':'#dfe5ef'};padding-top:8px;font-size:12px">${safe(s)}</div>`).join('')}</div></div>`;
  });

  if ($('contactForm')) $('contactForm').addEventListener('submit',e=>{e.preventDefault();$('contactMessage').textContent='Thank you. Your demo message has been submitted.';e.target.reset();});
  // Toggle password visibility on login, registration, and password reset forms.
  document.addEventListener('click', e => {
    const toggle = e.target.closest('.password-toggle');
    if (!toggle) return;
    const wrap = toggle.closest('.password-wrap');
    const input = wrap && wrap.querySelector('input');
    if (!input) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    toggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    toggle.setAttribute('title', show ? 'Hide password' : 'Show password');
    toggle.setAttribute('aria-pressed', String(show));
    toggle.innerHTML = show
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A10.8 10.8 0 0112 5c6.4 0 10 7 10 7a15 15 0 01-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10 10 0 004-.8"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
  });
})();