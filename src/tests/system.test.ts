import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  users,
  universities,
  accommodationAreas,
  properties,
  inquiries,
  reviews,
  reports,
  savedProperties,
  auditLogs
} from '../db/schema.ts';

test('CampusStay Brand Exclusivity: Zero Merishaw or Campus Connect Branding in Core Entrypoints', () => {
  const filesToCheck = [
    'metadata.json',
    'index.html',
    'src/App.tsx',
    'server.ts',
    'src/campus-connect/components/Navbar.tsx',
    'src/campus-connect/components/WelcomeHero.tsx',
    'src/campus-connect/components/CampusConnectApp.tsx'
  ];

  for (const relPath of filesToCheck) {
    const content = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
    assert.ok(
      !/merishaw/i.test(content),
      `Found prohibited "Merishaw" reference in ${relPath}`
    );
    assert.ok(
      !/campus connect/i.test(content),
      `Found prohibited "Campus Connect" reference in ${relPath}`
    );
    assert.ok(
      !/better-sqlite3/i.test(content),
      `Found prohibited SQLite reference in ${relPath}`
    );
  }

  const metadata = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'metadata.json'), 'utf8'));
  assert.equal(metadata.name, 'CampusStay');

  const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  assert.ok(html.includes('CampusStay'));
});

test('Cloud SQL PostgreSQL Drizzle Schema: All CampusStay Tables Defined', () => {
  const schemaTables = {
    users,
    universities,
    accommodationAreas,
    properties,
    inquiries,
    reviews,
    reports,
    savedProperties,
    auditLogs
  };

  for (const [name, table] of Object.entries(schemaTables)) {
    assert.ok(table, `Drizzle table "${name}" must be exported`);
  }
});

test('Environment & Database Configuration: PostgreSQL SQL_* Variables Documented', () => {
  const envExample = fs.readFileSync(path.resolve(process.cwd(), '.env.example'), 'utf8');
  for (const key of ['SQL_HOST', 'SQL_DB_NAME', 'SQL_USER']) {
    assert.ok(envExample.includes(key), `.env.example must document ${key}`);
  }
});
