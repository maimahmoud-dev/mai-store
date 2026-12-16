'use strict';
const { seedIfEmpty, DB_PATH } = require('./db');
const created = seedIfEmpty();
console.log(created ? `Seeded demo data into ${DB_PATH}` : `Database already has data at ${DB_PATH}`);
