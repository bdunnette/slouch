export interface Skater {
	_id?: string;
	_rev?: string;
	type: 'skater';
	derbyName: string;
	number: string;
	guardianName?: string;
	guardianEmail?: string;
	guardianPhone?: string;
	isCoach: boolean;
	createdAt: string;
}

export interface Attendance {
	_id?: string;
	_rev?: string;
	type: 'attendance';
	skaterId: string;
	date: string; // YYYY-MM-DD
	signInTime: string; // ISO string
	signOutTime?: string; // ISO string
}
