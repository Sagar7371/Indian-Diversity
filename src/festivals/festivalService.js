import { festivalRecords } from './festivalData.js';

const apiBase = (import.meta.env.VITE_FESTIVAL_API_BASE || '').replace(/\/$/, '');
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
    try {
      const records = await getLiveYear(year, filters.state || '');
      return filterLocal(records, { ...filters, month: filters.month });
    } catch (liveError) {
      if (apiBase) {
        const query = queryString(filters);
        return request(`/api/festivals${query ? `?${query}` : ''}`);
      }
      return filterLocal(festivalRecords, filters);
    }
  },

  async getById(id) {
    const local = festivalRecords.find((festival) => festival.id === id);
    if (local) return local;
    const match = /^live-(\\d{4})-/.exec(id);
    if (match) {
      const records = await getLiveYear(Number(match[1]));
      return records.find((festival) => festival.id === id) || null;
    }
    if (apiBase) return request(`/api/festivals/${encodeURIComponent(id)}`);
    return null;
  },

  async getByDate(date, state = '') {
    try {
      const records = await getLiveYear(Number(date.slice(0, 4)), state);
      return records.filter((festival) => festival.dates.some((occurrence) => occurrence.startDate <= date && occurrence.endDate >= date));
    } catch {
      if (apiBase) return request(`/api/festivals/date/${encodeURIComponent(date)}`);
      return festivalRecords.filter((festival) => (!state || festival.states.includes(state) || festival.regions.includes(state)) && festival.dates.some((occurrence) => occurrence.startDate <= date && occurrence.endDate >= date));
    }
  },

  async search(query, filters = {}) {
    return this.list({ ...filters, search: query });
  },

  async getUpcoming(fromDate, limit = 5, filters = {}) {
    const startYear = Number(fromDate.slice(0, 4));
    const years = [startYear, startYear + 1];
    try {
      const records = (await Promise.all(years.map((year) => getLiveYear(year, filters.state || '')))).flat();
      return records.flatMap((festival) => festival.dates
        .filter((occurrence) => occurrence.endDate >= fromDate)
        .map((occurrence) => ({ festival, occurrence })))
        .sort((a, b) => a.occurrence.startDate.localeCompare(b.occurrence.startDate))
        .slice(0, limit);
    } catch {
      if (apiBase) return request(`/api/festivals/upcoming?${new URLSearchParams({ fromDate, limit: String(limit), ...filters })}`);
      return festivalRecords
        .filter((festival) => !filters.state || festival.states.includes(filters.state) || festival.regions.includes(filters.state))
        .flatMap((festival) => festival.dates.filter((occurrence) => occurrence.endDate >= fromDate).map((occurrence) => ({ festival, occurrence })))
        .sort((a, b) => a.occurrence.startDate.localeCompare(b.occurrence.startDate))
        .slice(0, limit);
    }
  },

  getFavorites() {
    try { return JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]'); } catch { return []; }
  },

  setFavorite(id, isFavorite) {
    const favorites = new Set(this.getFavorites());
    if (isFavorite) favorites.add(id); else favorites.delete(id);
    const updated = [...favorites];
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
    return updated;
  },

  getReminders() {
    try { return JSON.parse(localStorage.getItem(REMINDERS_KEY) || '[]'); } catch { return []; }
  },

  setReminder(reminder) {
    const reminders = this.getReminders().filter((item) => !(item.festivalId === reminder.festivalId && item.festivalDate === reminder.festivalDate));
    reminders.push(reminder);
    localStorage.setItem(REMINDERS_KEY, JSON.stringify(reminders));
    return reminders;
  },

  createFestival(festival) {
    return request('/api/admin/festivals', { method: 'POST', body: JSON.stringify(festival) });
  },
  updateFestival(id, festival) {
    return request(`/api/admin/festivals/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(festival) });
  },
  deleteFestival(id) {
    return request(`/api/admin/festivals/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  addYearDates(id, dates) {
    return request(`/api/admin/festivals/${encodeURIComponent(id)}/dates`, { method: 'POST', body: JSON.stringify(dates) });
  }
};
