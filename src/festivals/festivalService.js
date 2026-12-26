import { festivalRecords } from './festivalData.js';

const apiBase = (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_FESTIVAL_API_BASE || (import.meta.env.DEV ? 'http://localhost:5000' : '')).replace(/\/$/, '');
const LIVE_FESTIVAL_API = 'https://api.dharun.dev/v1/festivals';
const liveYearCache = new Map();
const FAVORITES_KEY = 'indian-diversity-festival-favorites';
const REMINDERS_KEY = 'indian-diversity-festival-reminders';

function getOccurrencesForYear(festival, year) {
  return (festival.dates || []).filter((occurrence) => occurrence.year === Number(year));
}

function matchesMonth(festival, year, month) {
  if (month === undefined || month === null || month === '') return true;
  const monthStart = `${year}-${String(Number(month) + 1).padStart(2, '0')}-01`;
  const monthEnd = new Date(Date.UTC(Number(year), Number(month) + 1, 0)).toISOString().slice(0, 10);
  return getOccurrencesForYear(festival, year).some((occurrence) => occurrence.startDate <= monthEnd && occurrence.endDate >= monthStart);
}

function categoryForKind(kind = '') {
  const value = kind.toLowerCase();
  if (value === 'national') return 'National Festival';
  if (value === 'tamil') return 'Regional Festival';
  if (value === 'islamic' || value === 'christian' || value === 'sikh' || value === 'jain' || value === 'buddhist' || value === 'hindu') return 'Religious Festival';
  return 'Cultural Observance';
}

function normalizeLiveFestival(item, year, state) {
  const date = item.date || item.startDate;
  if (!date || !item.name) return null;
  const endDate = item.endDate || date;
  const kind = item.kind || item.religion || 'cultural';
  const normalizedKind = String(kind).toLowerCase();
  const displayTag = normalizedKind === 'national' ? 'National' : normalizedKind === 'tamil' ? 'Cultural' : ['hindu', 'islamic', 'christian', 'sikh', 'jain', 'buddhist'].includes(normalizedKind) ? 'Religious' : 'Cultural';
  const slug = String(item.name).toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const description = item.rule ? `Calendar date calculated using this observance rule: ${item.rule}.` : `${item.name} is listed in the live Indian festival calendar.`;
  return {
    id: `live-${date}-${slug}`,
    name: item.name,
    slug,
    dates: [{ year: Number(date.slice(0, 4)) || Number(year), startDate: date, endDate }],
    states: state ? [state] : ['Pan India'],
    regions: state ? [state] : ['Pan India'],
    category: categoryForKind(kind),
    traditionType: normalizedKind === 'national' ? 'Civic' : normalizedKind === 'tamil' ? 'Cultural' : 'Religious',
    scale: 'Major',
    tags: [displayTag, 'Live'],
    shortDescription: description,
    description,
    significance: item.rule || 'See the cited calendar source for the observance rule.',
    history: 'This date is supplied by the live festival calendar. Regional customs may vary.',
    traditions: [],
    rituals: [],
    traditionalFoods: [],
    traditionalClothing: [],
    dances: [],
    music: [],
    duration: endDate === date ? 'One day' : `${date} to ${endDate}`,
    bestPlaces: state ? [state] : ['Across India'],
    relatedFestivals: [],
    relatedStates: state ? [state] : ['Pan India'],
    images: [],
    sources: [{ title: 'India API — Festival calendar', url: 'https://api.dharun.dev/docs/festivals' }],
    isLiveCalendarEntry: true
  };
}

async function getLiveYear(year, state = '') {
  const key = `${year}:${state}`;
  if (liveYearCache.has(key)) return liveYearCache.get(key);
  const params = new URLSearchParams();
  if (state) params.set('state', state);
  const url = `${LIVE_FESTIVAL_API}/${year}${params.size ? `?${params}` : ''}`;
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Live festival calendar returned ${response.status}`);
  const body = await response.json();
  if (!Array.isArray(body.data)) throw new Error('Live festival calendar returned an unexpected response.');
  const records = body.data
    .map((item) => normalizeLiveFestival(item, year, state))
    .filter(Boolean);
  liveYearCache.set(key, records);
  return records;
}

function filterLocal(records, filters = {}) {
  const query = (filters.search || '').trim().toLocaleLowerCase();
  const requestedTag = filters.tag || '';
  const favoriteIds = filters.favoriteIds ? new Set(filters.favoriteIds) : null;
  return records.filter((festival) => {
    const year = filters.year ? Number(filters.year) : null;
    if (year && !getOccurrencesForYear(festival, year).length) return false;
    if (year && !matchesMonth(festival, year, filters.month)) return false;
    if (filters.state && !festival.states.includes(filters.state) && !festival.regions.includes(filters.state)) return false;
    if (filters.category && festival.category !== filters.category) return false;
    if (filters.type && festival.traditionType !== filters.type) return false;
    if (filters.scale && festival.scale !== filters.scale) return false;
    if (requestedTag && !festival.tags.includes(requestedTag)) return false;
    if (favoriteIds && !favoriteIds.has(festival.id)) return false;
    if (!query) return true;
    const searchable = [festival.name, festival.category, festival.traditionType, ...festival.states, ...festival.regions, ...festival.tags].join(' ').toLocaleLowerCase();
    return searchable.includes(query);
  });
}

async function request(path, options) {
  const response = await fetch(`${apiBase}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options
  });
  if (!response.ok) throw new Error(`Festival service returned ${response.status}`);
  if (response.status === 204) return null;
  return response.json();
}

function queryString(filters = {}) {
  const params = new URLSearchParams();
  for (const key of ['year', 'month', 'state', 'category', 'type', 'scale', 'tag', 'search']) {
    if (filters[key] !== undefined && filters[key] !== null && filters[key] !== '') params.set(key === 'search' ? 'q' : key, filters[key]);
  }
  return params.toString();
}

export const festivalService = {
  async list(filters = {}) {
    const year = Number(filters.year || new Date().getFullYear());
    let managedRecords = [];
    if (apiBase) {
      try {
        const managed = await request(`/api/festivals?${queryString(filters)}`);
        managedRecords = managed.festivals || [];
      } catch { /* Continue with the live calendar when the managed content API is unavailable. */ }
    }
    try {
      const liveRecords = await getLiveYear(year, filters.state || '');
      const merged = new Map();
      [...liveRecords, ...managedRecords].forEach((festival) => merged.set(festival.slug || festival.id, festival));
      return filterLocal([...merged.values()], { ...filters, month: filters.month });
    } catch {
      if (managedRecords.length) return filterLocal(managedRecords, filters);
      return filterLocal(festivalRecords, filters);
    }
  },

  async getById(id) {
    if (apiBase) {
      try { const data = await request(`/api/festivals/${encodeURIComponent(id)}`); if (data.festival) return data.festival; } catch { /* Try local and live sources. */ }
    }
    const local = festivalRecords.find((festival) => festival.id === id || festival.slug === id);
    if (local) return local;
    const match = /^live-(\\d{4})-/.exec(id);
    if (match) {
      const records = await getLiveYear(Number(match[1]));
      return records.find((festival) => festival.id === id) || null;
    }
    return null;
  },

  async getByDate(date, state = '') {
    let managedRecords = [];
    if (apiBase) {
      try {
        const params = new URLSearchParams(state ? { state } : {});
        const data = await request(`/api/festivals/date/${encodeURIComponent(date)}${params.size ? `?${params}` : ''}`);
        managedRecords = data.festivals || [];
      } catch { /* Fall back to the live calendar. */ }
    }
    try {
      const liveRecords = await getLiveYear(Number(date.slice(0, 4)), state);
      const merged = new Map();
      [...liveRecords, ...managedRecords].forEach((festival) => merged.set(festival.slug || festival.id, festival));
      return [...merged.values()].filter((festival) => (festival.dates || []).some((occurrence) => occurrence.startDate <= date && occurrence.endDate >= date));
    } catch {
      if (managedRecords.length) return managedRecords;
      return festivalRecords.filter((festival) => (!state || festival.states.includes(state) || festival.regions.includes(state)) && festival.dates.some((occurrence) => occurrence.startDate <= date && occurrence.endDate >= date));
    }
  },

  async getUpcoming(fromDate, limit = 5, filters = {}) {
    let managedUpcoming = [];
    if (apiBase) {
      try {
        const params = new URLSearchParams({ fromDate, limit: String(limit), ...filters });
        const data = await request(`/api/festivals/upcoming?${params}`);
        managedUpcoming = data.upcoming || [];
      } catch { /* Fall back to the live calendar. */ }
    }
    const startYear = Number(fromDate.slice(0, 4));
    try {
      const records = (await Promise.all([startYear, startYear + 1].map((year) => getLiveYear(year, filters.state || '')))).flat();
      const liveUpcoming = records.flatMap((festival) => festival.dates
        .filter((occurrence) => occurrence.endDate >= fromDate)
        .map((occurrence) => ({ festival, occurrence })));
      const merged = new Map();
      [...liveUpcoming, ...managedUpcoming].forEach((item) => merged.set(`${item.festival.slug || item.festival.id}:${item.occurrence.startDate}`, item));
      return [...merged.values()].sort((a, b) => a.occurrence.startDate.localeCompare(b.occurrence.startDate)).slice(0, limit);
    } catch {
      if (managedUpcoming.length) return managedUpcoming.slice(0, limit);
      return festivalRecords
        .filter((festival) => !filters.state || festival.states.includes(filters.state) || festival.regions.includes(filters.state))
        .flatMap((festival) => festival.dates.filter((occurrence) => occurrence.endDate >= fromDate).map((occurrence) => ({ festival, occurrence })))
        .sort((a, b) => a.occurrence.startDate.localeCompare(b.occurrence.startDate))
        .slice(0, limit);
    }
  },
};
