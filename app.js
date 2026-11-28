// app.js – Liiketoimintalogiikka, validoinnit ja käyttöliittymän ohjaus

const BUFFER_MINUTES = 30; // Vaadittu siirtymäaika keikkojen välillä (min)
let state = loadState(); // Ladataan alkutila data.js-tiedostosta

// --- 1. APUFUNKTIOT AIKOJEN LASKENTAAN ---

// Muuttaa kellonajan ("08:30") minuuteiksi (510)
function timeToMinutes(timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
}

// Laskee vuoron keston tunteina (esim. 2.5)
function getShiftDurationHours(start, end) {
    return (timeToMinutes(end) - timeToMinutes(start)) / 60;
}

// Laskee työntekijän senhetkiset päivän työtunnit
function getWorkerTotalHours(workerId) {
    return state.shifts
        .filter(s => s.workerId === workerId)
        .reduce((sum, s) => sum + getShiftDurationHours(s.start, s.end), 0);
}

// Tarkistaa, onko työntekijällä päällekkäinen vuoro (huomioiden 30 min siirtymäajan)
function getScheduleConflict(workerId, targetShift) {
    const targetStart = timeToMinutes(targetShift.start) - BUFFER_MINUTES;
    const targetEnd = timeToMinutes(targetShift.end) + BUFFER_MINUTES;

    const workerShifts = state.shifts.filter(
        s => s.workerId === workerId && s.id !== targetShift.id
    );

    for (const existing of workerShifts) {
        const exStart = timeToMinutes(existing.start);
        const exEnd = timeToMinutes(existing.end);

        // Jos aikavälit leikkaavat toisensa siirtymäaika huomioiden
        if (targetStart < exEnd && targetEnd > exStart) {
            return existing; // Palauttaa ristiriidan aiheuttavan vuoron
        }
    }
    return null; // Ei ristiriitaa
}

// --- 2. ÄLYKÄS SIJAISSUOSITUS-ALGORITMI ---

function findBestSubstitute(shift) {
    const shiftHours = getShiftDurationHours(shift.start, shift.end);
    const candidates = [];

    for (const worker of state.workers) {
        // 1. Ei voi olla sairas
        if (worker.status !== 'active') continue;

        // 2. Ei saa olla aikatauluristiriitaa (ml. 30 min siirtymäaika)
        if (getScheduleConflict(worker.id, shift) !== null) continue;

        // 3. Ei saa ylittää enimmäistyöaikaa
        const currentHours = getWorkerTotalHours(worker.id);
        if (currentHours + shiftHours > worker.maxHours) continue;

        // Pisteytys: Aluevastaavuus tuo lisäpisteitä, pienempi tuntikuorma on parempi
        let score = 0;
        const reasons = [];

        if (worker.homeArea === shift.area) {
            score += 10;
            reasons.push(`Sama alue (${shift.area})`);
        }

        // Vähennetään pisteitä nykyisten tuntien mukaan (tasaa kuormitusta)
        score -= currentHours;
        reasons.push(`Kuorma ${currentHours.toFixed(1)} / ${worker.maxHours} h`);

        candidates.push({
            worker,
            score,
            reasonText: reasons.join(' · ')
        });
    }

    // Järjestetään parhaat pisteet saanut ensimmäiseksi
    candidates.sort((a, b) => b.score - a.score);
    return candidates.length > 0 ? candidates[0] : null;
}

// --- 3. TOIMINNOT (TYÖNKULUT JA POIKKEUSTILANTEET) ---

function addLog(message, type = 'info') {
    const now = new Date();
    const timeStr = now.toTimeString().slice(0, 5);
    state.logs.unshift({ time: timeStr, type, message });
    saveState(state);
}

// Vuoron jako työntekijälle (sisältää validoinnin)
function assignShift(shiftId, workerId) {
    const shift = state.shifts.find(s => s.id === shiftId);
    const worker = state.workers.find(w => w.id === workerId);
    if (!shift || !worker) return;

    if (worker.status === 'sick') {
        alert(`Virhe: ${worker.name} on merkitty sairaaksi eikä voi ottaa vuoroja.`);
        return;
    }

    const conflict = getScheduleConflict(workerId, shift);
    if (conflict) {
        alert(
            `Aikatauluristiriita! Työntekijällä ${worker.name} on jo vuoro "${conflict.customer}" klo ${conflict.start}–${conflict.end}.\n\n` +
            `Vuorojen välissä tulee olla vähintään ${BUFFER_MINUTES} min siirtymäaika.`
        );
        return;
    }

    const newTotal = getWorkerTotalHours(workerId) + getShiftDurationHours(shift.start, shift.end);
    if (newTotal > worker.maxHours) {
        alert(`Työaikaraja ylittyy! ${worker.name} enimmäistyöaika on ${worker.maxHours} h (uusi yhteensä: ${newTotal.toFixed(1)} h).`);
        return;
    }

    shift.workerId = worker.id;
    shift.status = 'confirmed';
    addLog(`Vuoro "${shift.customer}" (${shift.start}–${shift.end}) vahvistettu työntekijälle ${worker.name}.`, 'success');
    renderAll();
}

// Poikkeustilanne: Työntekijän sairauspoissaolo tai paluu töihin
function toggleSickStatus(workerId) {
    const worker = state.workers.find(w => w.id === workerId);
    if (!worker) return;

    if (worker.status === 'active') {
        worker.status = 'sick';
        // Etsitään kaikki kyseisen työntekijän vuorot ja vapautetaan ne kriittisiksi
        const affectedShifts = state.shifts.filter(s => s.workerId === worker.id);
        affectedShifts.forEach(s => {
            s.workerId = null;
            s.status = 'urgent';
        });

        addLog(
            `POIKKEUS: ${worker.name} merkitty sairaaksi. ${affectedShifts.length} vuoroa vapautettu ja merkitty kiireellisiksi.`,
            'danger'
        );
    } else {
        worker.status = 'active';
        addLog(`${worker.name} palautettu aktiiviseksi työntekijäksi.`, 'info');
    }

    renderAll();
}

// Uuden siivousvuoron lisääminen lomakkeelta
function handleAddShift(event) {
    event.preventDefault();
    const customer = document.getElementById('inputCustomer').value.trim();
    const area = document.getElementById('inputArea').value;
    const start = document.getElementById('inputStart').value;
    const end = document.getElementById('inputEnd').value;

    if (timeToMinutes(end) <= timeToMinutes(start)) {
        alert('Päättymisajan täytyy olla alkamisajan jälkeen.');
        return;
    }

    const newId = 'S' + (100 + state.shifts.length + 1);
    state.shifts.push({
        id: newId,
        customer,
        area,
        start,
        end,
        workerId: null,
        status: 'open'
    });

    addLog(`Uusi siivousvuoro luotu: "${customer}" (${area}, ${start}–${end}).`, 'info');
    event.target.reset();
    renderAll();
}

// Demotilan nollaus
function handleResetDemo() {
    if (confirm('Palautetaanko demoympäristö alkutilanteeseen? Kaikki tehdyt muutokset nollataan.')) {
        state = resetState();
        renderAll();
    }
}

// --- 4. KÄYTTÖLIITTYMÄN PIIRTÄMINEN (DOM-PÄIVITYKSET) ---

function renderAll() {
    renderSummary();
    renderWorkers();
    renderShifts();
    renderLogs();
}

function renderSummary() {
    const total = state.shifts.length;
    const urgent = state.shifts.filter(s => s.status === 'urgent').length;
    const open = state.shifts.filter(s => s.status === 'open').length;
    const activeWorkers = state.workers.filter(w => w.status === 'active').length;

    document.getElementById('statTotal').textContent = total;
    document.getElementById('statUrgent').textContent = urgent;
    document.getElementById('statOpen').textContent = open;
    document.getElementById('statWorkers').textContent = `${activeWorkers} / ${state.workers.length}`;
}

function renderWorkers() {
    const container = document.getElementById('workersList');
    container.innerHTML = '';

    state.workers.forEach(worker => {
        const hours = getWorkerTotalHours(worker.id);
        const isSick = worker.status === 'sick';
        const percent = Math.min(100, (hours / worker.maxHours) * 100);

        const card = document.createElement('div');
        card.className = `worker-card ${isSick ? 'worker-sick' : ''}`;
        card.innerHTML = `
            <div class="worker-header">
                <div>
                    <strong>${worker.name}</strong>
                    <span class="badge area-badge">${worker.homeArea}</span>
                </div>
                <span class="status-pill ${isSick ? 'pill-danger' : 'pill-ok'}">
                    ${isSick ? 'Sairauspoissaolo' : 'Aktiivinen'}
                </span>
            </div>
            <div class="worker-hours">
                <span>Työkuorma: <strong>${hours.toFixed(1)} h</strong> / ${worker.maxHours} h</span>
                <div class="progress-bar"><div class="progress-fill" style="width: ${percent}%"></div></div>
            </div>
            <button class="btn btn-sm ${isSick ? 'btn-outline' : 'btn-danger-outline'}" onclick="toggleSickStatus('${worker.id}')">
                ${isSick ? 'Palauta töihin' : 'Merkitse sairaaksi (Poikkeus)'}
            </button>
        `;
        container.appendChild(card);
    });
}

function renderShifts() {
    const container = document.getElementById('shiftsList');
    container.innerHTML = '';

    // Järjestetään vuorot: kiireelliset (urgent) ja avoimet (open) ensin, sitten alkamisajan mukaan
    const sortedShifts = [...state.shifts].sort((a, b) => {
        const priority = { urgent: 1, open: 2, confirmed: 3 };
        if (priority[a.status] !== priority[b.status]) {
            return priority[a.status] - priority[b.status];
        }
        return timeToMinutes(a.start) - timeToMinutes(b.start);
    });

    sortedShifts.forEach(shift => {
        const assignedWorker = state.workers.find(w => w.id === shift.workerId);
        const isUnassigned = !assignedWorker;
        const recommendation = isUnassigned ? findBestSubstitute(shift) : null;

        let statusBadge = '<span class="status-pill pill-ok">Vahvistettu</span>';
        if (shift.status === 'open') statusBadge = '<span class="status-pill pill-warn">Avoin vuoro</span>';
        if (shift.status === 'urgent') statusBadge = '<span class="status-pill pill-danger">KRIITTINEN: Vaatii sijaisen</span>';

        // Pudotusvalikko manuaaliseen jakoon
        const activeWorkers = state.workers.filter(w => w.status === 'active');
        const optionsHtml = activeWorkers.map(w =>
            `<option value="${w.id}" ${w.id === shift.workerId ? 'selected' : ''}>${w.name} (${w.homeArea})</option>`
        ).join('');

        let recommendationHtml = '';
        if (isUnassigned) {
            if (recommendation) {
                recommendationHtml = `
                    <div class="recommendation-box">
                        <div>
                            <strong>Suositeltu sijainen:</strong> ${recommendation.worker.name} 
                            <span class="rec-reason">(${recommendation.reasonText})</span>
                        </div>
                        <button class="btn btn-sm btn-primary" onclick="assignShift('${shift.id}', '${recommendation.worker.id}')">
                            Hyväksy suositus
                        </button>
                    </div>
                `;
            } else {
                recommendationHtml = `
                    <div class="recommendation-box rec-none">
                        <strong>Ei vapaata sijaista:</strong> Kaikilla aktiivisilla työntekijöillä on päällekkäinen vuoro, alle 30 min siirtymäaika tai tuntiraja täynnä.
                    </div>
                `;
            }
        }

        const card = document.createElement('div');
        card.className = `shift-card shift-${shift.status}`;
        card.innerHTML = `
            <div class="shift-main">
                <div class="shift-time">
                    <span class="time-text">${shift.start}–${shift.end}</span>
                    <span class="badge area-badge">${shift.area}</span>
                </div>
                <div class="shift-details">
                    <div class="shift-title">${shift.customer}</div>
                    <div class="shift-meta">Vastuuhenkilö: <strong>${assignedWorker ? assignedWorker.name : 'Ei määritetty'}</strong></div>
                </div>
                <div class="shift-actions">
                    ${statusBadge}
                    <select class="worker-select" onchange="if(this.value) assignShift('${shift.id}', this.value)">
                        <option value="">-- Vaihda / Valitse tekijä --</option>
                        ${optionsHtml}
                    </select>
                </div>
            </div>
            ${recommendationHtml}
        `;
        container.appendChild(card);
    });
}

function renderLogs() {
    const container = document.getElementById('logsList');
    container.innerHTML = state.logs.map(log => `
        <div class="log-entry log-${log.type}">
            <span class="log-time">[${log.time}]</span>
            <span class="log-msg">${log.message}</span>
        </div>
    `).join('');
}

// Käynnistetään sovellus, kun sivu on latautunut
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('addShiftForm').addEventListener('submit', handleAddShift);
    document.getElementById('resetBtn').addEventListener('click', handleResetDemo);
    renderAll();
});