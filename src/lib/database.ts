import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.resolve(__dirname, '../../data/cacique.db');

// Ensure data directory exists
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

export const db = new Database(dbPath);

// Initialize schema
export function initDatabase() {
  // Users table (for admin authentication)
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      passwordHash TEXT NOT NULL,
      name TEXT,
      role TEXT DEFAULT 'admin',
      isActive INTEGER DEFAULT 1,
      lastLoginAt DATETIME,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Leads table
  db.exec(`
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
      consentGiven INTEGER DEFAULT 0,
      consentAt DATETIME,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Lead lists
  db.exec(`
    CREATE TABLE IF NOT EXISTS lead_lists (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Niches
  db.exec(`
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

  // Avatars
  db.exec(`
    CREATE TABLE IF NOT EXISTS avatars (
      id TEXT PRIMARY KEY,
      nicheId TEXT NOT NULL,
      name TEXT NOT NULL,
      leadsCount INTEGER DEFAULT 0,
      needs TEXT,
      offerLabel TEXT,
      FOREIGN KEY (nicheId) REFERENCES niches(id) ON DELETE CASCADE
    )
  `);

  // Services
  db.exec(`
    CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY,
      codeLabel TEXT,
      title TEXT NOT NULL,
      priceLabel TEXT,
      bullets TEXT DEFAULT '[]',
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Campaigns
  db.exec(`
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

  // Sequences
  db.exec(`
    CREATE TABLE IF NOT EXISTS sequences (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      nicheName TEXT,
      description TEXT,
      steps TEXT DEFAULT '[]',
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Email templates
  db.exec(`
    CREATE TABLE IF NOT EXISTS email_templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT,
      subject TEXT,
      body TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Inbox threads
  db.exec(`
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

  // CRM deals
  db.exec(`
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

  // Mailboxes
  db.exec(`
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

  // Suppression list
  db.exec(`
    CREATE TABLE IF NOT EXISTS suppression_list (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      reason TEXT,
      origin TEXT,
      addedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Integrations settings (single row)
  db.exec(`
    CREATE TABLE IF NOT EXISTS integrations (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      smtpConfigured INTEGER DEFAULT 0,
      smtpProvider TEXT DEFAULT 'Brevo',
      smtpHost TEXT DEFAULT 'smtp-relay.brevo.com',
      smtpPort INTEGER DEFAULT 587,
      smtpUser TEXT DEFAULT '',
      smtpPass TEXT DEFAULT '',
      brevoApiKey TEXT DEFAULT '',
      brevoSenderEmail TEXT DEFAULT '',
      brevoSenderName TEXT DEFAULT '',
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

  // Email log for tracking sends
  db.exec(`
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

  // Daily send counter for rate limiting
  db.exec(`
    CREATE TABLE IF NOT EXISTS daily_send_counter (
      date TEXT PRIMARY KEY,
      count INTEGER DEFAULT 0,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email);
    CREATE INDEX IF NOT EXISTS idx_leads_niche ON leads(niche);
    CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns(status);
    CREATE INDEX IF NOT EXISTS idx_inbox_threads_category ON inbox_threads(category);
    CREATE INDEX IF NOT EXISTS idx_crm_deals_stage ON crm_deals(stage);
    CREATE INDEX IF NOT EXISTS idx_suppression_email ON suppression_list(email);
    CREATE INDEX IF NOT EXISTS idx_email_log_campaign ON email_log(campaignId);
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
  `);

  // Insert default integrations if not exists
  const existing = db.prepare('SELECT * FROM integrations WHERE id = 1').get();
  if (!existing) {
    db.prepare(`
      INSERT INTO integrations (id, smtpConfigured, smtpProvider, smtpHost, smtpPort, smtpUser, smtpPass,
        brevoApiKey, brevoSenderEmail, brevoSenderName,
        instantlyConnected, instantlyApiKeyMasked, googleWorkspaceConnected, googleWorkspaceEmail,
        autoPauseBounceThreshold, workspaceName, workspaceSubtitle)
      VALUES (1, 0, 'Brevo', 'smtp-relay.brevo.com', 587, '', '',
        '', '', '', 0, '', 0, '', 5, 'Cacique Software', 'Operación comercial')
    `).run();
  }

  console.log('✅ Database initialized');
}

// Create default admin user (call separately after init)
export async function createDefaultAdmin() {
  const adminExists = db.prepare('SELECT * FROM users WHERE email = ?').get(process.env.ADMIN_EMAIL || 'admin@cacique.local');
  if (!adminExists && process.env.ADMIN_PASSWORD) {
    const bcrypt = await import('bcryptjs');
    const passwordHash = await bcrypt.default.hash(process.env.ADMIN_PASSWORD, 12);
    db.prepare(`
      INSERT INTO users (id, email, passwordHash, name, role)
      VALUES (?, ?, ?, ?, ?)
    `).run(`user-${Date.now()}`, process.env.ADMIN_EMAIL || 'admin@cacique.local', passwordHash, 'Administrador', 'admin');
    console.log('✅ Default admin user created');
  }
}

// Helper to convert row to camelCase
export function toCamelCase(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
    result[camelKey] = value;
  }
  return result;
}

// Helper to convert object to snake_case for DB
export function toSnakeCase(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    const snakeKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
    result[snakeKey] = value;
  }
  return result;
}

export default db;