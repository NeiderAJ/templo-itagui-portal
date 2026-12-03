"use strict";
/** Portal del Templo de Itagüí | interfaz móvil accesible | TypeScript sin dependencias runtime. */
const API = 'https://fgnyqfdhruiyfxqodtnp.supabase.co/functions/v1/templo-auth';
const STORAGE_KEY = 'templo-itagui-member-session-v1';
const app = document.querySelector('#app');
if (!app)
    throw new Error('No se encontró la aplicación');
const nowBogota = () => new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date());
const state = {
    mode: 'login', tab: 'inicio', members: [], member: null,
    token: localStorage.getItem(STORAGE_KEY) || '',
    activities: [], attendances: new Map(), announcements: [], pending: new Map(),
    loading: true, busy: false, loadError: null, selectedMonth: nowBogota().slice(0, 7),
    selectedDate: null, selectedMember: '', demoBanner: false,
};
const html = (value) => String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const fDate = (date, options) => new Intl.DateTimeFormat('es-CO', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    ...options, timeZone: 'America/Bogota',
}).format(new Date(date + 'T12:00:00-05:00'));
const ucfirst = (s) => s ? s[0].toUpperCase() + s.slice(1) : '';
const icon = (name, size = 20) => {
    const paths = {
        home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
        calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>',
        check: '<path d="m5 12 5 5L20 7"/>',
        announcement: '<path d="m3 11 16-7v16L3 13zM7 14v6h4l-1-5"/>',
        logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
        arrow: '<path d="m9 18 6-6-6-6"/>',
        shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
        info: '<circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7h.01"/>',
        sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
        lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
        clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
        refresh: '<path d="M20 6v5h-5M4 18v-5h5"/><path d="M5 10a7 7 0 0 1 12-4l3 5M4 13l3 5a7 7 0 0 0 12-4"/>',
    };
    return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths.info}</svg>`;
};
const seal = `<span class="seal" aria-hidden="true">${icon('sun', 27)}</span>`;
const msg = (message, kind = 'info') => {
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.setAttribute('role', 'status');
    el.textContent = message;
    document.body.appendChild(el);
    window.setTimeout(() => el.remove(), 5200);
};
async function request(path, options = {}, bearer = state.token) {
    const headers = new Headers(options.headers);
    headers.set('Accept', 'application/json');
    if (options.body)
        headers.set('Content-Type', 'application/json');
    if (bearer)
        headers.set('Authorization', 'Bearer ' + bearer);
    let response;
    try {
        response = await fetch(API + path, { ...options, headers, cache: 'no-store', redirect: 'error' });
    }
    catch {
        throw new Error('No hay conexión con el servicio. Revisa tu internet e inténtalo otra vez.');
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        if (response.status === 401 && path !== '/login') {
            localStorage.removeItem(STORAGE_KEY);
            state.token = '';
            state.mode = 'login';
            state.member = null;
            render();
        }
        throw new Error(typeof data.error === 'string' ? data.error : 'No fue posible completar la solicitud.');
    }
    return data;
}
function demoData() {
    const demo = [
        ['2026-12-01', 'Círculo Mágico del Amor'], ['2026-12-02', 'Círculo Mágico de Luz'],
        ['2026-12-03', 'Práctica de Triangulación'], ['2026-12-05', 'Ritual 1° Emanación del Amor'],
        ['2026-12-08', 'Círculo Mágico de la Vida'], ['2026-12-10', 'Círculo Mágico de Comunión'],
        ['2026-12-24', 'Sagrado Ritual de Navidad'],
    ].map(([date, title], idx) => ({
        id: `demo-${idx}`, date: date, title: title, status: (date <= nowBogota() ? 'Realizada' : 'Programada'),
        venue: 'Templo de Itagüí', can_register: date <= nowBogota(), counts_for_attendance: true,
    }));
    state.mode = 'demo';
    state.tab = 'inicio';
    state.member = { id: 'demo', name: 'Integrante (demostración)' };
    state.activities = demo;
    state.attendances = new Map();
    state.pending = new Map();
    state.announcements = [{ id: 'demo-anuncio', title: 'Bienvenidos al nuevo portal',
            body: 'Aquí aparecerán los avisos publicados por el Comité del Templo.', priority: 1 }];
    state.demoBanner = true;
    render();
}
function header() {
    return `<header class="topbar"><div class="brand">${seal}<div><strong>Templo de Itagüí</strong><span>Portal de la comunidad</span></div></div>
    <div class="top-actions"><span class="member-chip" title="Sesión actual">${html(state.member?.name || 'Invitado')}</span>
      <button type="button" class="icon-button" data-action="logout" title="${state.mode === 'demo' ? 'Salir de la demostración' : 'Cerrar sesión'}" aria-label="Cerrar sesión">${icon('logout')}</button></div></header>`;
}
const navConfig = [
    { id: 'inicio', name: 'Inicio', symbol: 'home' },
    { id: 'calendario', name: 'Calendario', symbol: 'calendar' },
    { id: 'asistencias', name: 'Asistencias', symbol: 'check' },
    { id: 'anuncios', name: 'Anuncios', symbol: 'announcement' },
];
function nav() {
    return navConfig.map(t => `<button type="button" class="nav-item ${state.tab === t.id ? 'active' : ''}" data-action="tab" data-tab="${t.id}" aria-current="${state.tab === t.id ? 'page' : 'false'}">${icon(t.symbol)}<span>${t.name}</span></button>`).join('');
}
function intro() {
    return `<section class="intro"><div class="eyebrow">DICIEMBRE 2026 · ITAGÜÍ</div><h1>Un espacio para encontrarnos</h1>
    <p>Consulta nuestras actividades, mantente informado y registra tu asistencia con facilidad.</p>
    <div class="hero-decoration" aria-hidden="true">✧</div></section>`;
}
function statCards() {
    const available = state.activities.filter(a => a.can_register);
    const present = available.filter(a => state.pending.get(a.id) ?? state.attendances.get(a.id) ?? false).length;
    const percentage = available.length ? Math.round(100 * present / available.length) : 0;
    const upcoming = state.activities.filter(a => a.date >= nowBogota() && a.status !== 'Cancelada').length;
    return `<div class="stats"><div class="stat"><span>Asistencias registradas</span><strong>${present}</strong><small>De ${available.length} actividades disponibles</small></div>
    <div class="stat"><span>Mi participación</span><strong>${percentage}<span class="percent-sign">%</span></strong><small>Durante el período actual</small></div>
    <div class="stat"><span>Próximas actividades</span><strong>${upcoming}</strong><small>Desde hoy en adelante</small></div></div>`;
}
function activityRow(a, compact = false) {
    const day = Number(a.date.slice(-2));
    const shortMonth = ucfirst(fDate(a.date, { month: 'short', weekday: undefined, year: undefined, day: undefined }).replace('.', ''));
    const badge = a.status === 'Cancelada' ? 'Cancelada' : a.status === 'Realizada' ? 'Realizada' : 'Programada';
    return `<div class="activity-row ${compact ? 'compact' : ''}"><div class="date-square"><strong>${day}</strong><span>${html(shortMonth)}</span></div>
    <div class="event-text"><strong>${html(a.title)}</strong><span>${html(ucfirst(fDate(a.date, { year: undefined, month: undefined, day: undefined })))}</span></div>
    <span class="status ${a.status.toLowerCase()}">${html(badge)}</span></div>`;
}
function renderHome() {
    const upcoming = state.activities.filter(a => a.date >= nowBogota() && a.status !== 'Cancelada').slice(0, 4);
    return `${intro()}${statCards()}<section class="section-head"><div><span class="eyebrow">AGENDA</span><h2>Próximos encuentros</h2></div><button type="button" data-action="tab" data-tab="calendario" class="text-button">Ver calendario ${icon('arrow', 16)}</button></section>
    <div class="panel">${upcoming.length ? upcoming.map(a => activityRow(a)).join('') : '<div class="empty">No hay encuentros próximos en el calendario.</div>'}</div>
    <div class="quick-actions"><button class="quick" data-action="tab" data-tab="asistencias">${icon('check', 22)}<div><strong>Registrar asistencia</strong><span>Marca tus actividades del mes</span></div>${icon('arrow', 18)}</button>
    <button class="quick" data-action="tab" data-tab="anuncios">${icon('announcement', 22)}<div><strong>Ver anuncios</strong><span>Comunicados de la comunidad</span></div>${icon('arrow', 18)}</button></div>`;
}
function monthShift(month, delta) {
    const [y, m] = month.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1 + delta, 1));
    return date.toISOString().slice(0, 7);
}
function renderCalendar() {
    const [year, month] = state.selectedMonth.split('-').map(Number);
    const title = new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, 1)));
    const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const offset = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
    const events = state.activities.filter(a => a.date.startsWith(state.selectedMonth));
    const counts = new Map();
    for (const activity of events)
        counts.set(Number(activity.date.slice(-2)), (counts.get(Number(activity.date.slice(-2))) || 0) + 1);
    const cells = Array.from({ length: offset }, () => '<span class="cal-empty" aria-hidden="true"></span>');
    for (let day = 1; day <= days; day++) {
        const value = `${state.selectedMonth}-${String(day).padStart(2, '0')}`;
        const selected = state.selectedDate === value;
        const current = nowBogota() === value;
        cells.push(`<button type="button" class="cal-day ${current ? 'today' : ''} ${selected ? 'selected' : ''} ${counts.has(day) ? 'has-events' : ''}" data-action="date" data-date="${value}" aria-pressed="${selected}">${day}${counts.has(day) ? `<i aria-label="${counts.get(day)} actividades"></i>` : ''}</button>`);
    }
    const chosen = state.selectedDate && state.selectedDate.startsWith(state.selectedMonth) ? events.filter(a => a.date === state.selectedDate) : events;
    return `<section class="page-heading"><span class="eyebrow">COMUNIDAD</span><h1>Calendario de actividades</h1><p>Selecciona un día para consultar sus encuentros.</p></section>
  <div class="panel calendar-panel"><div class="month-control"><button class="icon-button" data-action="month" data-delta="-1" aria-label="Mes anterior">${icon('arrow')}</button><h2>${html(ucfirst(title))}</h2><button class="icon-button" data-action="month" data-delta="1" aria-label="Mes siguiente">${icon('arrow')}</button></div>
    <div class="calendar-grid"><div class="weekday">L</div><div class="weekday">M</div><div class="weekday">M</div><div class="weekday">J</div><div class="weekday">V</div><div class="weekday">S</div><div class="weekday">D</div>${cells.join('')}</div></div>
    <div class="section-head"><div><span class="eyebrow">PROGRAMACIÓN</span><h2>${state.selectedDate && state.selectedDate.startsWith(state.selectedMonth) ? html(ucfirst(fDate(state.selectedDate))) : 'Actividades del mes'}</h2></div>
    ${state.selectedDate ? '<button class="text-button" data-action="clearDate">Ver todas</button>' : ''}</div>
    <div class="panel">${chosen.length ? chosen.map(a => activityRow(a)).join('') : '<div class="empty">No hay actividades para la fecha seleccionada.</div>'}</div>`;
}
function renderAttendances() {
    const allowed = state.activities.filter(a => a.can_register);
    const confirmed = allowed.filter(a => state.pending.get(a.id) ?? state.attendances.get(a.id) ?? false).length;
    const dirty = [...state.pending.keys()].filter(key => state.pending.get(key) !== Boolean(state.attendances.get(key))).length;
    return `<section class="page-heading"><span class="eyebrow">REGISTRO PERSONAL</span><h1>Mis asistencias</h1><p>Marca únicamente los encuentros a los que realmente asististe. Puedes corregirlos después.</p></section>
    <div class="attendance-summary"><div><span>Tu participación</span><strong>${allowed.length ? Math.round(100 * confirmed / allowed.length) : 0}%</strong><small>${confirmed} de ${allowed.length} actividades</small></div><div class="progress-track"><span style="width:${allowed.length ? Math.round(100 * confirmed / allowed.length) : 0}%"></span></div></div>
    <div class="panel checklist">${allowed.length ? allowed.map(a => {
        const on = state.pending.get(a.id) ?? state.attendances.get(a.id) ?? false;
        return `<label class="attendance-option"><input type="checkbox" data-activity="${html(a.id)}" ${on ? 'checked' : ''} ${state.busy ? 'disabled' : ''}/><span class="custom-check">${icon('check', 17)}</span>
        <span class="attendance-copy"><strong>${html(a.title)}</strong><small>${html(ucfirst(fDate(a.date)))}</small></span></label>`;
    }).join('') : '<div class="empty">Todavía no hay actividades habilitadas para registrar asistencia.</div>'}</div>
    <div class="sticky-save"><div><strong>${dirty} ${dirty === 1 ? 'cambio pendiente' : 'cambios pendientes'}</strong><small>${state.mode === 'demo' ? 'Demostración: no se guardarán datos' : 'Podrás corregir tus registros más adelante'}</small></div><button type="button" class="primary-button" data-action="save" ${!dirty || state.busy ? 'disabled' : ''}>${state.busy ? 'Guardando…' : 'Guardar cambios'}</button></div>`;
}
function renderAnnouncements() {
    return `<section class="page-heading"><span class="eyebrow">COMUNICACIÓN</span><h1>Anuncios del Templo</h1><p>Información y comunicados de nuestra comunidad.</p></section>
    <div class="announcements">${state.announcements.length ? state.announcements.map(a => `<article class="announcement panel"><div class="announcement-icon">${icon('announcement', 22)}</div><div><h2>${html(a.title)}</h2><p>${html(a.body)}</p>${a.published_at ? `<small>${html(ucfirst(fDate(a.published_at.slice(0, 10))))}</small>` : ''}</div></article>`).join('') :
        `<div class="empty-card">${icon('announcement', 32)}<h2>Sin anuncios por ahora</h2><p>Cuando el Comité publique novedades, aparecerán aquí.</p></div>`}</div>`;
}
function renderLogin() {
    const currentName = state.selectedMember;
    app.innerHTML = `<div class="login-layout"><div class="login-left"><div class="login-brand">${seal}<span>Templo de Itagüí</span></div><div class="login-intro"><span class="eyebrow light">BIENVENIDOS</span><h1>Un espacio para nuestra comunidad</h1><p>Actividades, anuncios y registro de asistencia en un solo lugar.</p></div><div class="login-footer">Pensado para utilizarse con facilidad desde tu celular.</div></div>
  <main class="login-right"><div class="login-card"><div class="login-mobile-brand">${seal}<strong>Templo de Itagüí</strong></div><div class="eyebrow">ACCESO DE INTEGRANTES</div><h2>Qué gusto verte de nuevo</h2><p>Selecciona tu nombre e ingresa tu PIN personal de cuatro números.</p>
    <form id="login-form"><label for="member">Tu nombre</label><select id="member" name="member" ${state.loading ? 'disabled' : ''} required><option value="">${state.loading ? 'Cargando integrantes…' : 'Selecciona tu nombre'}</option>${state.members.map(m => `<option value="${html(m.id)}" ${m.id === currentName ? 'selected' : ''}>${html(m.name)}</option>`).join('')}</select>
    <label for="pin">PIN personal</label><input id="pin" name="pin" type="password" inputmode="numeric" maxlength="4" minlength="4" pattern="[0-9]{4}" autocomplete="current-password" placeholder="••••" required />
    <button class="primary-button full" type="submit" ${state.busy || state.loading ? 'disabled' : ''}>${state.busy ? 'Verificando…' : 'Ingresar al portal'} ${icon('arrow', 18)}</button></form>
    <div class="login-help">${icon('shield', 18)}<span>Tu PIN es personal. Si lo olvidaste, comunícate con el Comité de Estadística.</span></div>
    ${state.loadError ? `<p class="alert-error" role="alert">${html(state.loadError)}</p><button class="text-button" data-action="retry">Intentar de nuevo ${icon('refresh', 16)}</button>` : ''}
    <button class="demo-button" type="button" data-action="demo">Explorar una demostración ${icon('arrow', 17)}</button>
    </div></main></div>`;
}
function renderPortal() {
    const page = state.tab === 'inicio' ? renderHome() : state.tab === 'calendario' ? renderCalendar() : state.tab === 'asistencias' ? renderAttendances() : renderAnnouncements();
    app.innerHTML = `${header()}<div class="workspace"><aside class="sidebar"><div class="sidebar-title">MENÚ PRINCIPAL</div><nav aria-label="Navegación principal">${nav()}</nav><div class="sidebar-foot">${icon('shield', 18)}<span>Acceso personal protegido</span></div></aside><main class="content" id="maincontent">
    ${state.demoBanner ? '<div class="demo-banner">Vista de demostración: los datos son ilustrativos y ningún cambio se guardará.</div>' : ''}
    ${page}<footer class="footer"><span>Templo de Itagüí · Portal de la comunidad</span><span>Hecho para todos los integrantes</span></footer></main></div><nav class="bottom-nav" aria-label="Navegación móvil">${nav()}</nav>`;
}
function render() { if (state.mode === 'login')
    renderLogin();
else
    renderPortal(); }
async function loadMembers() {
    state.loading = true;
    state.loadError = null;
    render();
    try {
        const data = await request('/members', {}, '');
        state.members = data.members;
        state.members.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    }
    catch (e) {
        state.loadError = e instanceof Error ? e.message : 'No fue posible cargar integrantes';
    }
    finally {
        state.loading = false;
        render();
    }
}
async function loadPortal() {
    state.loadError = null;
    try {
        const [acts, atts, an] = await Promise.all([
            request('/activities'),
            request('/attendances'),
            request('/announcements'),
        ]);
        state.activities = acts.activities;
        state.attendances = new Map(atts.attendances.map(r => [r.activity_id, Boolean(r.attended)]));
        state.announcements = an.announcements;
        state.pending = new Map();
        state.mode = 'portal';
        render();
    }
    catch (e) {
        state.loadError = e instanceof Error ? e.message : 'No fue posible cargar el portal';
        msg(state.loadError, 'error');
    }
}
async function begin() {
    if (!state.token) {
        await loadMembers();
        return;
    }
    state.loading = true;
    render();
    try {
        const me = await request('/me');
        state.member = me.member;
        await loadPortal();
    }
    catch {
        state.token = '';
        localStorage.removeItem(STORAGE_KEY);
        state.member = null;
        state.mode = 'login';
        await loadMembers();
    }
}
function logout() {
    const token = state.token;
    if (token)
        void request('/logout', { method: 'POST' }, token).catch(() => undefined);
    state.token = '';
    localStorage.removeItem(STORAGE_KEY);
    state.mode = 'login';
    state.member = null;
    state.pending.clear();
    state.demoBanner = false;
    state.tab = 'inicio';
    void loadMembers();
}
async function saveAttendance() {
    const changes = [...state.pending.entries()].filter(([id, v]) => v !== Boolean(state.attendances.get(id)));
    if (!changes.length)
        return;
    if (state.mode === 'demo') {
        msg('Estás en una demostración. Ninguna asistencia ha sido guardada.', 'info');
        return;
    }
    state.busy = true;
    render();
    let count = 0;
    try {
        for (const [activity_id, attended] of changes) {
            await request('/attendances', { method: 'PUT', body: JSON.stringify({ activity_id, attended }) });
            state.attendances.set(activity_id, attended);
            state.pending.delete(activity_id);
            count++;
        }
        msg(`${count} ${count === 1 ? 'asistencia actualizada' : 'asistencias actualizadas'} correctamente`, 'success');
    }
    catch (e) {
        msg((e instanceof Error ? e.message : 'No se guardaron todos los cambios') + '. Revisa tus registros.', 'error');
    }
    finally {
        state.busy = false;
        render();
    }
}
app.addEventListener('change', (e) => {
    const target = e.target;
    if (target instanceof HTMLSelectElement && target.id === 'member')
        state.selectedMember = target.value;
    if (target instanceof HTMLInputElement && target.dataset.activity) {
        state.pending.set(target.dataset.activity, target.checked);
        render();
    }
});
app.addEventListener('submit', (e) => {
    if (!(e.target instanceof HTMLFormElement) || e.target.id !== 'login-form')
        return;
    e.preventDefault();
    if (state.busy)
        return;
    const select = document.getElementById('member');
    const pinInput = document.getElementById('pin');
    const member_id = select?.value || '';
    const pin = pinInput?.value || '';
    if (!member_id || !/^\d{4}$/.test(pin)) {
        msg('Selecciona tu nombre y escribe un PIN de cuatro dígitos.', 'error');
        return;
    }
    state.busy = true;
    const button = e.target.querySelector('button[type=submit]');
    if (button)
        button.disabled = true;
    void (async () => {
        try {
            const response = await request('/login', { method: 'POST', body: JSON.stringify({ member_id, pin }) }, '');
            if (!response.token)
                throw new Error('No fue posible iniciar sesión');
            state.token = response.token;
            state.member = response.member;
            localStorage.setItem(STORAGE_KEY, response.token);
            await loadPortal();
        }
        catch (err) {
            msg(err instanceof Error ? err.message : 'El PIN no pudo verificarse', 'error');
        }
        finally {
            state.busy = false;
            render();
        }
    })();
});
app.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof Element))
        return;
    const btn = target.closest('[data-action]');
    if (!btn)
        return;
    const action = btn.dataset.action;
    if (action === 'demo') {
        demoData();
        return;
    }
    if (action === 'logout') {
        logout();
        return;
    }
    if (action === 'retry') {
        void loadMembers();
        return;
    }
    if (action === 'tab') {
        const tab = btn.dataset.tab;
        if (tab && navConfig.some(t => t.id === tab)) {
            state.tab = tab;
            render();
            window.scrollTo({ top: 0, behavior: 'instant' });
        }
        return;
    }
    if (action === 'save') {
        void saveAttendance();
        return;
    }
    if (action === 'month') {
        state.selectedMonth = monthShift(state.selectedMonth, Number(btn.dataset.delta) || 0);
        state.selectedDate = null;
        render();
        return;
    }
    if (action === 'date') {
        state.selectedDate = btn.dataset.date || null;
        render();
        return;
    }
    if (action === 'clearDate') {
        state.selectedDate = null;
        render();
        return;
    }
});
void begin();
if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => { void navigator.serviceWorker.register('./sw.js').catch(() => undefined); });
}