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
import { normalizeAssetUrl } from '../campus-connect/utils/assetUrl.ts';

test('CampusStay Brand Exclusivity: Zero Merishaw or Campus Connect Branding in Core Entrypoints', () => {
  const filesToCheck = [
    'metadata.json',
    'index.html',
    'README.md',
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

test('Netlify Deployment Configuration: netlify.toml and Serverless API Handler Present', () => {
  const netlifyToml = fs.readFileSync(path.resolve(process.cwd(), 'netlify.toml'), 'utf8');
  assert.ok(netlifyToml.includes('publish = "dist"'));
  assert.ok(netlifyToml.includes('functions = "netlify/functions"'));
  assert.ok(netlifyToml.includes('/.netlify/functions/api/:splat'));
  assert.ok(netlifyToml.includes('/images/:splat'));

  const fnHandler = fs.readFileSync(path.resolve(process.cwd(), 'netlify/functions/api.ts'), 'utf8');
  assert.ok(fnHandler.includes('createCampusStayApiApp'));
  assert.ok(fnHandler.includes('serverless'));
});

test('Public Static Image Assets: All Referenced /images/* Exist & Legacy Paths Normalize', () => {
  assert.equal(
    normalizeAssetUrl('/src/assets/images/uni_strathmore_madaraka_1793557834954.jpg'),
    '/images/uni_strathmore_madaraka_1793557834954.jpg'
  );
  assert.equal(
    normalizeAssetUrl('src/assets/images/property_cozy_bedsitter_balcony_1793554950346.jpg'),
    '/images/property_cozy_bedsitter_balcony_1793554950346.jpg'
  );
  assert.equal(
    normalizeAssetUrl('/images/hero_campusstay_savanna_building_fg.png'),
    '/images/hero_campusstay_savanna_building_fg.png'
  );

  const publicImagesDir = path.resolve(process.cwd(), 'public/images');
  assert.ok(fs.existsSync(publicImagesDir), 'public/images directory must exist');

  const filesToScan: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) {
        filesToScan.push(full);
      }
    }
  };
  walk(path.resolve(process.cwd(), 'src'));

  const legacyAllowedFiles = new Set([
    path.normalize('src/campus-connect/utils/assetUrl.ts'),
    path.normalize('src/campus-connect/server/app.ts'),
    path.normalize('src/db/seed.ts')
  ]);

  const referencedImages = new Set<string>();
  const imageRegex = /['"]\/images\/([a-zA-Z0-9_.-]+\.(?:jpg|jpeg|png|webp|svg))['"]/g;
  for (const filePath of filesToScan) {
    const relPath = path.normalize(path.relative(process.cwd(), filePath));
    const content = fs.readFileSync(filePath, 'utf8');
    if (!legacyAllowedFiles.has(relPath)) {
      assert.ok(
        !content.includes("'/src/assets/images/") && !content.includes('"/src/assets/images/'),
        `Found unmigrated /src/assets/images/ reference in ${relPath}`
      );
    }
    let match: RegExpExecArray | null;
    while ((match = imageRegex.exec(content)) !== null) {
      referencedImages.add(match[1]);
    }
  }

  assert.ok(referencedImages.size >= 18, `Expected >= 18 referenced /images files, found ${referencedImages.size}`);
  for (const imgFile of referencedImages) {
    const targetPath = path.join(publicImagesDir, imgFile);
    assert.ok(fs.existsSync(targetPath), `Missing image asset in public/images/: ${imgFile}`);
  }
});
