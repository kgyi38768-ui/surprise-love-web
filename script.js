let contacts = JSON.parse(localStorage.getItem('biz_contacts') || '[]');
let currentViewingIndex = null;
let isEditing = false;
let currentFilter = { type: 'all', value: null };
let currentTab = 'all';

// Navigation
function navigateTo(pageId, pushState = true) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');
    if (pushState) history.pushState({ pageId: pageId }, "", "");
}
function goBack() { history.back(); }
window.onpopstate = function(event) { navigateTo(event.state ? event.state.pageId : 'listPage', false); };
history.replaceState({ pageId: 'listPage' }, "", "");

// Dropdowns & Menus
function toggleDropdown(e, id) { e.stopPropagation(); closeDropdowns(); document.getElementById(id).classList.toggle("show"); }
function closeDropdowns() { document.querySelectorAll('.dropdown-content').forEach(d => d.classList.remove('show')); }

function initMenus() {
    const yearMenu = document.getElementById('yearMenu');
    yearMenu.innerHTML = '<div onclick="applyFilter(\'all\', null)" class="reset-option">အားလုံး</div>';
    for(let y=2035; y>=2025; y--) {
        let div = document.createElement('div'); div.innerText = y;
        div.onclick = () => applyFilter('year', y.toString());
        yearMenu.appendChild(div);
    }
    const months = ["ဇန်နဝါရီ", "ဖေဖော်ဝါရီ", "မတ်", "ဧပြီ", "မေ", "ဇွန်", "ဇူလိုင်", "သြဂုတ်", "စက်တင်ဘာ", "အောက်တိုဘာ", "နိုဝင်ဘာ", "ဒီဇင်ဘာ"];
    const monthMenu = document.getElementById('monthMenu');
    monthMenu.innerHTML = '<div onclick="applyFilter(\'all\', null)" class="reset-option">အားလုံး</div>';
    months.forEach((m, i) => {
        let div = document.createElement('div'); div.innerText = m;
        div.onclick = () => applyFilter('month', (i+1).toString().padStart(2, '0'), m);
        monthMenu.appendChild(div);
    });

    const indexBar = document.getElementById('sideIndex');
    indexBar.innerHTML = '';
    "#ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(l => {
        const s = document.createElement('span'); s.innerText = l; s.style.cursor="pointer";
        s.onclick = () => {
            const t = document.getElementById('group-' + (l === '#' ? 'symbol' : l));
            if (t) t.scrollIntoView({ behavior: 'smooth' });
        };
        indexBar.appendChild(s);
    });
}

// Filters
function setStatusTab(tab) {
    currentTab = tab;
    document.querySelectorAll('.s-filter').forEach(el => el.classList.remove('active'));
    document.getElementById('tab-' + tab).classList.add('active');
    renderContacts();
}

function applyFilter(type, value) {
    currentFilter = { type, value };
    const statusLabel = document.getElementById('filterStatus');
    if (type !== 'all') {
        statusLabel.innerText = "🔍 စစ်ထုတ်ထားသည် (အားလုံးပြန်ပြရန်နှိပ်)";
        statusLabel.style.display = "block";
        statusLabel.onclick = () => applyFilter('all', null);
    } else { statusLabel.style.display = "none"; }
    renderContacts();
}

// Helper: Format Quantity for List
function getShortQty(c) {
    let parts = [];
    if(c.pone > 0) parts.push(c.pone + " ပိုင်း");
    if(c.tin > 0) parts.push(c.tin + " တင်း");
    if(c.khwe > 0) parts.push(c.khwe + " ခွဲ");
    if(c.pyi > 0) parts.push(c.pyi + " ပြည်");
    return parts.join("၊ ");
}

// Render List
function renderContacts() {
    const list = document.getElementById('contactList');
    const countLabel = document.getElementById('totalCountDisplay');
    const query = document.getElementById('searchBox').value.toLowerCase();
    list.innerHTML = '';
    let lastInitial = '';
    let filteredCount = 0;
    const todayStr = new Date().toISOString().split('T')[0];

    contacts.forEach((c, index) => {
        let show = true;
        if (currentFilter.type === 'year' && !c.date.startsWith(currentFilter.value)) show = false;
        if (currentFilter.type === 'today') {
            let target = todayStr;
            if(currentFilter.value === 'yesterday') {
                let d = new Date(); d.setDate(d.getDate()-1); target = d.toISOString().split('T')[0];
            }
            if(c.date !== target) show = false;
        }
        if (currentFilter.type === 'week') {
            let diff = (new Date() - new Date(c.date)) / (1000*60*60*24);
            if(diff > 7 || diff < 0) show = false;
        }
        if (query && !c.name.toLowerCase().includes(query)) show = false;
        
        const isPaid = (parseFloat(c.due || 0) <= 0);
        if (currentTab === 'paid' && !isPaid) show = false;
        if (currentTab === 'due' && isPaid) show = false;

        if (show) {
            filteredCount++;
            const initial = c.name[0]?.toUpperCase() || '#';
            if (initial !== lastInitial) {
                lastInitial = initial;
                let h = document.createElement('div'); h.className = 'group-header'; 
                h.id = 'group-' + (initial.match(/[A-Z]/) ? initial : 'symbol');
                h.innerText = initial;
                list.appendChild(h);
            }
            
            const qtyStr = getShortQty(c);
            
            let item = document.createElement('div');
            item.className = 'contact-item';
            item.innerHTML = `
                <div style="flex:1;">
                    <div class="contact-name">${c.name}</div>
                    <div class="contact-sub">
                        🏠 ${c.village || '-'} | 📅 ${c.date}<br>
                        <span class="contact-qty">📦 ${qtyStr || '0'}</span>
                    </div>
                </div>
                <div class="status-tag ${isPaid ? 'status-paid' : 'status-due'}">
                    ${isPaid ? 'ရှင်းပြီး' : 'ကျန်'}
                </div>
            `;
            item.onclick = () => showDetail(index);
            list.appendChild(item);
        }
    });
    countLabel.innerText = `စုစုပေါင်း: ${filteredCount} ယောက်`;
    if(filteredCount === 0) list.innerHTML = `<p style="text-align:center; color:#999; margin-top:50px;">မှတ်တမ်းမရှိပါ</p>`;
}

// Quantity Handlers
function toggleQty(id) {
    const all = ['pone','tin','khwe','pyi'];
    all.forEach(x => {
        const el = document.getElementById(x);
        if (x === id) {
            if (el.style.display === "block") {
                el.style.display = "none";
            } else {
                el.style.display = "block";
                if (el.innerHTML === "") {
                    for (let i = 0; i <= 100; i++) {
                        let op = document.createElement("option");
                        op.value = i;
                        op.text = i;
                        el.appendChild(op);
                    }
                }
            }
        } else { el.style.display = "none"; }
    });
}

function updateLabel(id, label) {
    const val = document.getElementById(id).value;
    document.getElementById('btn-' + id).innerText = label + " (" + val + ")";
}

// CRUD Operations
function prepareAddPage() {
    isEditing = false;
    document.getElementById('formTitle').innerText = "အသစ်ထည့်ရန်";
    document.querySelectorAll('.input-field, textarea').forEach(i => i.value = '');
    document.getElementById('dateInput').valueAsDate = new Date();
    
    // Reset quantity buttons
    ['pone','tin','khwe','pyi'].forEach(id => {
        document.getElementById('btn-'+id).innerText = (id==='pone'?'ပိုင်း':id==='tin'?'တင်း':id==='khwe'?'ခွဲ':'ပြည်');
        document.getElementById(id).value = 0;
        document.getElementById(id).style.display = "none";
    });
    navigateTo('addPage');
}

function saveContact() {
    const data = {
        name: document.getElementById('nameInput').value.trim(),
        phone: document.getElementById('phoneInput').value,
        village: document.getElementById('villageInput').value,
        date: document.getElementById('dateInput').value,
        total: document.getElementById('totalInput').value || 0,
        due: document.getElementById('dueInput').value || 0,
        oil: document.getElementById('oilInput').value,
        note: document.getElementById('noteInput').value,
        pone: parseInt(document.getElementById('pone').value) || 0,
        tin: parseInt(document.getElementById('tin').value) || 0,
        khwe: parseInt(document.getElementById('khwe').value) || 0,
        pyi: parseInt(document.getElementById('pyi').value) || 0
    };
    if (!data.name) return alert("အမည်ထည့်ပါ");
    if (isEditing) contacts[currentViewingIndex] = data;
    else contacts.push(data);
    contacts.sort((a, b) => a.name.localeCompare(b.name));
    localStorage.setItem('biz_contacts', JSON.stringify(contacts));
    renderContacts();
    goBack();
}

function showDetail(index) {
    const c = contacts[index]; currentViewingIndex = index;
    document.getElementById('dName').innerText = c.name;
    document.getElementById('dPhone').innerText = c.phone || '-';
    document.getElementById('dVillage').innerText = c.village || '-';
    document.getElementById('dDate').innerText = c.date || '-';
    document.getElementById('dTotal').innerText = Number(c.total).toLocaleString();
    document.getElementById('dDue').innerText = Number(c.due).toLocaleString();
    document.getElementById('dOil').innerText = c.oil;
    document.getElementById('dNote').innerText = c.note || '-';
    
    document.getElementById('dQtyDisplay').innerText = getShortQty(c) || "-";

    document.getElementById('clearBtnUI').style.display = (parseFloat(c.due) <= 0) ? 'none' : 'block';
    navigateTo('detailPage');
}

function editContact() {
    isEditing = true;
    const c = contacts[currentViewingIndex];
    document.getElementById('formTitle').innerText = "ပြင်ဆင်ရန်";
    document.getElementById('nameInput').value = c.name;
    document.getElementById('phoneInput').value = c.phone;
    document.getElementById('villageInput').value = c.village;
    document.getElementById('dateInput').value = c.date;
    document.getElementById('totalInput').value = c.total;
    document.getElementById('dueInput').value = c.due;
    document.getElementById('oilInput').value = c.oil;
    document.getElementById('noteInput').value = c.note;
    
    // Set Quantity Values
    const units = {pone:'ပိုင်း', tin:'တင်း', khwe:'ခွဲ', pyi:'ပြည်'};
    Object.keys(units).forEach(id => {
        const val = c[id] || 0;
        const el = document.getElementById(id);
        if(el.innerHTML === "") {
            for (let i = 0; i <= 100; i++) {
                let op = document.createElement("option"); op.value = i; op.text = i; el.appendChild(op);
            }
        }
        el.value = val;
        document.getElementById('btn-' + id).innerText = units[id] + (val > 0 ? " ("+val+")" : "");
    });
    
    navigateTo('addPage');
}

function clearDue() {
    if(confirm("ကျန်ငွေ ရှင်းပြီးသားအဖြစ် သတ်မှတ်မှာလား?")) {
        contacts[currentViewingIndex].due = 0;
        localStorage.setItem('biz_contacts', JSON.stringify(contacts));
        renderContacts();
        showDetail(currentViewingIndex);
    }
}

function deleteContact() {
    if(confirm("ဖျက်မှာလား?")) {
        contacts.splice(currentViewingIndex, 1);
        localStorage.setItem('biz_contacts', JSON.stringify(contacts));
        renderContacts();
        goBack();
    }
}

// Initialize
window.onload = () => {
    initMenus();
    renderContacts();
};
