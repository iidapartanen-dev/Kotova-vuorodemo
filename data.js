// data.js – Kuvitteellinen testidata ja selaimen localStorage-tilanhallinta

const STORAGE_KEY = 'kotova_erp_demo_v1';

const INITIAL_DATA = {
    workers: [
        {
            id: 'W1',
            name: 'Aino Virtanen',
            homeArea: 'Pitäjänmäki',
            status: 'active', // 'active' | 'sick'
            maxHours: 8
        },
        {
            id: 'W2',
            name: 'Mikko Korhonen',
            homeArea: 'Leppävaara',
            status: 'active',
            maxHours: 8
        },
        {
            id: 'W3',
            name: 'Sofia Lindqvist',
            homeArea: 'Kallio',
            status: 'active',
            maxHours: 8
        },
        {
            id: 'W4',
            name: 'Jani Nieminen',
            homeArea: 'Töölö',
            status: 'active',
            maxHours: 7.5
        }
    ],
    shifts: [
        {
            id: 'S101',
            customer: 'Asunto Oy Mäkipuisto (rappusiivous)',
            area: 'Pitäjänmäki',
            start: '08:00',
            end: '10:30',
            workerId: 'W1',
            status: 'confirmed' // 'confirmed' | 'open' | 'urgent'
        },
        {
            id: 'S102',
            customer: 'Perhe Lehtonen (kotisiivous)',
            area: 'Pitäjänmäki',
            start: '11:30',
            end: '14:00',
            workerId: 'W1',
            status: 'confirmed'
        },
        {
            id: 'S103',
            customer: 'Toimisto Oy Keskus',
            area: 'Leppävaara',
            start: '08:30',
            end: '11:30',
            workerId: 'W2',
            status: 'confirmed'
        },
        {
            id: 'S104',
            customer: 'Perhe Mäkelä (ikkunanpesu + ylläpito)',
            area: 'Kallio',
            start: '09:00',
            end: '12:00',
            workerId: 'W3',
            status: 'confirmed'
        },
        {
            id: 'S105',
            customer: 'Perhe Salonen (kotisiivous)',
            area: 'Töölö',
            start: '13:00',
            end: '15:30',
            workerId: 'W4',
            status: 'confirmed'
        },
        {
            id: 'S106',
            customer: 'Uusi tilaus: Perhe Hämäläinen',
            area: 'Pitäjänmäki',
            start: '14:30',
            end: '16:30',
            workerId: null,
            status: 'open'
        }
    ],
    logs: [
        {
            time: '07:15',
            type: 'info',
            message: 'Järjestelmä alustettu. Päivän työlista ladattu (6 kohdetta).'
        }
    ]
};

// Lataa tila selaimen muistista tai palauttaa oletusdatan
function loadState() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        try {
            return JSON.parse(saved);
        } catch (e) {
            console.error('Virhe datan lukemisessa, palautetaan oletusdata.', e);
        }
    }
    return JSON.parse(JSON.stringify(INITIAL_DATA));
}

// Tallentaa nykyisen tilan selaimeen
function saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// Palauttaa alkutilanteen (testausta varten)
function resetState() {
    const fresh = JSON.parse(JSON.stringify(INITIAL_DATA));
    saveState(fresh);
    return fresh;
}