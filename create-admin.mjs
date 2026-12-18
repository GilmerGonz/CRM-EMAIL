import dotenv from 'dotenv';
dotenv.config();

import { db, createDefaultAdmin } from './src/lib/database.js';

console.log('ADMIN_EMAIL:', process.env.ADMIN_EMAIL);
console.log('ADMIN_PASSWORD:', process.env.ADMIN_PASSWORD ? 'SET' : 'NOT SET');

await createDefaultAdmin();
const user = db.prepare('SELECT * FROM users').get();
console.log('User:', user);