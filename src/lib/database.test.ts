import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { toCamelCase } from './database.js';
import fs from 'fs';
import path from 'path';

const testDbPath = path.resolve('./data/test-cacique.db');

describe('Database', () => {
  let testDb: Database.Database;

  beforeAll(() => {
    // Create test database
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
    testDb = new Database(testDbPath);
    
    // Initialize schema (copy from database.ts)
    testDb.exec(`
      CREATE TABLE IF NOT EXISTS leads (
        id TEXT PRIMARY KEY,
        company TEXT NOT NULL,
        domain TEXT,
        firstName TEXT,
        lastName TEXT,
        role TEXT,
        email TEXT UNIQUE NOT NULL,
        verificationStatus TEXT DEFAULT 'valid',
        niche TEXT,
        avatar TEXT,
        city TEXT,
        country TEXT,
        listIds TEXT DEFAULT '[]',
        notes TEXT,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    testDb.exec(`
      CREATE TABLE IF NOT EXISTS niches (
        id TEXT PRIMARY KEY,
        name TEXT UNIQUE NOT NULL,
        status TEXT DEFAULT 'Activo',
        region TEXT,
        hypothesis TEXT,
        servicesLabel TEXT,
        description TEXT,
        summaryAvatarText TEXT,
        leadsCount INTEGER DEFAULT 0,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    testDb.exec(`
      CREATE TABLE IF NOT EXISTS campaigns (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        status TEXT DEFAULT 'Borrador',
        nicheId TEXT,
        nicheName TEXT,
        avatarName TEXT,
        serviceId TEXT,
        serviceName TEXT,
        mailboxIds TEXT DEFAULT '[]',
        recipientIds TEXT DEFAULT '[]',
        steps TEXT DEFAULT '[]',
        schedule TEXT DEFAULT '{}',
        sentToday INTEGER DEFAULT 0,
        totalSent INTEGER DEFAULT 0,
        repliesCount INTEGER DEFAULT 0,
        bouncesCount INTEGER DEFAULT 0,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    testDb.exec(`
      CREATE TABLE IF NOT EXISTS inbox_threads (
        id TEXT PRIMARY KEY,
        leadId TEXT,
        company TEXT,
        contactName TEXT,
        contactEmail TEXT,
        nicheName TEXT,
        category TEXT,
        unread INTEGER DEFAULT 1,
        sequenceStopped INTEGER DEFAULT 0,
        messages TEXT DEFAULT '[]',
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    testDb.exec(`
      CREATE TABLE IF NOT EXISTS crm_deals (
        id TEXT PRIMARY KEY,
        leadId TEXT,
        company TEXT NOT NULL,
        contactName TEXT,
        nicheName TEXT,
        stage TEXT DEFAULT 'Lead nuevo',
        interestOrAction TEXT,
        valueUsd REAL,
        notes TEXT,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    testDb.exec(`
      CREATE TABLE IF NOT EXISTS mailboxes (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        provider TEXT,
        status TEXT DEFAULT 'Sin conectar',
        dailyLimit INTEGER DEFAULT 25,
        sentToday INTEGER DEFAULT 0,
        spf TEXT DEFAULT 'Sin verificar',
        dkim TEXT DEFAULT 'Sin verificar',
        dmarc TEXT DEFAULT 'Sin verificar',
        bounceRate REAL DEFAULT 0,
        note TEXT,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    testDb.exec(`
      CREATE TABLE IF NOT EXISTS suppression_list (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        reason TEXT,
        origin TEXT,
        addedAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    testDb.exec(`
      CREATE TABLE IF NOT EXISTS integrations (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        smtpConfigured INTEGER DEFAULT 0,
        smtpProvider TEXT DEFAULT 'Gmail OAuth 2.0',
        smtpHost TEXT DEFAULT 'smtp.gmail.com',
        smtpPort INTEGER DEFAULT 587,
        smtpUser TEXT DEFAULT '',
        instantlyConnected INTEGER DEFAULT 0,
        instantlyApiKeyMasked TEXT DEFAULT '',
        googleWorkspaceConnected INTEGER DEFAULT 0,
        googleWorkspaceEmail TEXT DEFAULT '',
        autoPauseBounceThreshold INTEGER DEFAULT 5,
        workspaceName TEXT DEFAULT 'Cacique Software',
        workspaceSubtitle TEXT DEFAULT 'Operación comercial',
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    testDb.exec(`
      CREATE TABLE IF NOT EXISTS email_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        campaignId TEXT,
        mailboxId TEXT,
        toEmail TEXT NOT NULL,
        subject TEXT,
        status TEXT DEFAULT 'pending',
        error TEXT,
        sentAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Insert default integrations
    testDb.prepare(`
      INSERT INTO integrations (id, smtpConfigured, smtpProvider, smtpHost, smtpPort, smtpUser,
        instantlyConnected, instantlyApiKeyMasked, googleWorkspaceConnected, googleWorkspaceEmail,
        autoPauseBounceThreshold, workspaceName, workspaceSubtitle)
      VALUES (1, 0, 'Gmail OAuth 2.0', 'smtp.gmail.com', 587, '', 0, '', 0, '', 5, 'Cacique Software', 'Operación comercial')
    `).run();
  });

  afterAll(() => {
    testDb.close();
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
  });

  it('should initialize all tables', () => {
    const tables = testDb.prepare(`
      SELECT name FROM sqlite_master WHERE type='table'
    `).all() as Array<{ name: string }>;
    
    const tableNames = tables.map((t: { name: string }) => t.name);
    expect(tableNames).toContain('leads');
    expect(tableNames).toContain('niches');
    expect(tableNames).toContain('campaigns');
    expect(tableNames).toContain('inbox_threads');
    expect(tableNames).toContain('crm_deals');
    expect(tableNames).toContain('mailboxes');
    expect(tableNames).toContain('suppression_list');
    expect(tableNames).toContain('integrations');
    expect(tableNames).toContain('email_log');
  });

  it('should convert snake_case to camelCase', () => {
    const input = {
      first_name: 'John',
      last_name: 'Doe',
      email_address: 'john@example.com',
      created_at: '2024-01-01',
    };
    
    const result = toCamelCase(input);
    
    expect(result.firstName).toBe('John');
    expect(result.lastName).toBe('Doe');
    expect(result.emailAddress).toBe('john@example.com');
    expect(result.createdAt).toBe('2024-01-01');
  });

  it('should insert and query leads', () => {
    const stmt = testDb.prepare(`
      INSERT INTO leads (id, company, email, verificationStatus, niche)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    stmt.run('test-1', 'Test Company', 'test@example.com', 'valid', 'Test Niche');
    
    const lead = testDb.prepare('SELECT * FROM leads WHERE id = ?').get('test-1') as { company: string; email: string } | undefined;
    expect(lead).toBeDefined();
    expect(lead?.company).toBe('Test Company');
    expect(lead?.email).toBe('test@example.com');
  });

  it('should have default integrations row', () => {
    const integrations = testDb.prepare('SELECT * FROM integrations WHERE id = 1').get() as { workspaceName: string } | undefined;
    expect(integrations).toBeDefined();
    expect(integrations?.workspaceName).toBe('Cacique Software');
  });
});