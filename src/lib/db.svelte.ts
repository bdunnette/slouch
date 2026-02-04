import { browser } from '$app/environment';
import type { Skater, Attendance } from './types';

const DB_NAME = 'sloth';
const DEFAULT_REMOTE_URL = 'http://admin:admin@localhost:5984/sloth';

let db: any = null;
let currentSync: any = null;

export interface Store {
    skaters: Skater[];
    attendanceMap: Record<string, Attendance>;
    syncState: 'syncing' | 'paused' | 'error' | 'offline';
    lastChange: string | null;
    error: string | null;
}

// Svelte 5 state for data
export const store = browser ? (function() {
    let skaters = $state<Skater[]>([]);
	let attendanceMap = $state<Record<string, Attendance>>({});
    let syncState = $state<'syncing' | 'paused' | 'error' | 'offline'>('offline');
    let lastChange = $state<string | null>(null);
    let error = $state<string | null>(null);

    return {
        get skaters() { return skaters; },
		set skaters(v) { skaters = v; },
		get attendanceMap() { return attendanceMap; },
		set attendanceMap(v) { attendanceMap = v; },
		get syncState() { return syncState; },
        set syncState(v) { syncState = v; },
        get lastChange() { return lastChange; },
        set lastChange(v) { lastChange = v; },
        get error() { return error; },
        set error(v) { error = v; }
    };
})() as Store : { 
	skaters: [], 
	attendanceMap: {}, 
	syncState: 'offline', 
	lastChange: null, 
	error: null 
} as Store;

export const getRemoteUrl = () => {
	if (!browser) return DEFAULT_REMOTE_URL;
	return localStorage.getItem('sloth_remote_url') || DEFAULT_REMOTE_URL;
};

export const setRemoteUrl = async (url: string) => {
	if (!browser) return;
	localStorage.setItem('sloth_remote_url', url);
	
	if (currentSync) {
		currentSync.cancel();
		await initSync();
	}
};

export const getDB = async () => {
	if (!browser) return null;
	if (db) return db;

	const { default: PouchDB } = await import('pouchdb-browser');
	const { default: PouchDBFind } = await import('pouchdb-find');

	PouchDB.plugin(PouchDBFind);
	(window as any).PouchDB = PouchDB;
	db = new PouchDB(DB_NAME);
	return db;
};

const todayDate = () => new Date().toISOString().split('T')[0];

export const loadData = async () => {
	const localDB = await getDB();
	if (!localDB) return;

	try {
		// Load Skaters
		const skaterRes = await localDB.allDocs({
			include_docs: true,
			startkey: 'skater',
			endkey: 'skater\uffff'
		});
		store.skaters = skaterRes.rows.map((row: any) => row.doc as unknown as Skater)
			.filter((doc: any) => doc.type === 'skater')
			.sort((a: any, b: any) => b.createdAt.localeCompare(a.createdAt));

		// Load today's attendance
		const attendanceRes = await localDB.allDocs({
			include_docs: true,
			startkey: 'attendance',
			endkey: 'attendance\uffff'
		});
		
		const map: Record<string, Attendance> = {};
		const dateStr = todayDate();
		attendanceRes.rows.forEach((row: any) => {
			const doc = row.doc as Attendance;
			if (doc.type === 'attendance' && doc.date === dateStr) {
				map[doc.skaterId] = doc;
			}
		});
		store.attendanceMap = map;
	} catch (err) {
		console.error('Error loading data:', err);
	}
};

export const signIn = async (skaterId: string) => {
	const localDB = await getDB();
	if (!localDB) return;
	
	const dateStr = todayDate();
	const attendance: Attendance = {
		_id: `attendance_${dateStr}_${skaterId}`,
		type: 'attendance',
		skaterId,
		date: dateStr,
		signInTime: new Date().toISOString()
	};

	try {
		await localDB.put(attendance);
		await loadData();
	} catch (err) {
		console.error('Error signing in:', err);
	}
};

export const signOut = async (skaterId: string) => {
	const localDB = await getDB();
	if (!localDB) return;

	const current = store.attendanceMap[skaterId];
	if (!current) return;

	try {
		await localDB.put({
			...current,
			signOutTime: new Date().toISOString()
		});
		await loadData();
	} catch (err) {
		console.error('Error signing out:', err);
	}
};

export const getAttendanceHistory = async (skaterId: string): Promise<Attendance[]> => {
	const localDB = await getDB();
	if (!localDB) return [];

	try {
		const res = await localDB.find({
			selector: {
				type: 'attendance',
				skaterId: skaterId
			}
		});
		return (res.docs as unknown as Attendance[]).sort((a, b) => b.date.localeCompare(a.date));
	} catch (err) {
		console.error('Error fetching history:', err);
		return [];
	}
};

export const initSync = async () => {
	if (!browser) return;
	const localDB = await getDB();
	if (!localDB) return;

	if (currentSync) {
		currentSync.cancel();
	}

	const remoteUrl = getRemoteUrl();
	if (!remoteUrl) {
		store.syncState = 'offline';
		return;
	}

	const { default: PouchDB } = await import('pouchdb-browser');
	
	try {
		const remoteDB = new PouchDB(remoteUrl);
		
		currentSync = localDB.sync(remoteDB, {
			live: true,
			retry: true
		}).on('change', () => {
			store.syncState = 'syncing';
			store.lastChange = new Date().toLocaleTimeString();
			loadData();
		}).on('paused', (err: any) => {
			if (err) {
				store.syncState = 'error';
				store.error = err.message;
			} else {
				store.syncState = 'paused';
			}
		}).on('active', () => {
			store.syncState = 'syncing';
			store.error = null;
		}).on('error', (err: any) => {
			store.syncState = 'error';
			store.error = err.message;
		});

		// Initial load
		await loadData();

		return currentSync;
	} catch (err: any) {
		store.syncState = 'error';
		store.error = err.message;
	}
};
