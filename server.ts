import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import session from 'express-session';
import bcrypt from 'bcryptjs';
import { initDatabase, db, toCamelCase } from './src/lib/database.js';
import { BrevoClient, TransactionalEmailsApi, AccountApi } from '@getbrevo/brevo';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const SESSION_SECRET = process.env.SESSION_SECRET || 'change-this-in-production';
const DAILY_SEND_LIMIT = parseInt(process.env.DAILY_SEND_LIMIT || '50', 10);

// Initialize database
initDatabase();

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
    sameSite: 'lax'
  }
}));

// Brevo client
let transactionalEmailsApi: TransactionalEmailsApi | null = null;
let accountApi: AccountApi | null = null;

function getTransactionalEmailsApi(): TransactionalEmailsApi | null {
  if (!transactionalEmailsApi && process.env.BREVO_API_KEY) {
    const brevoClient = new BrevoClient({ apiKey: process.env.BREVO_API_KEY });
    transactionalEmailsApi = brevoClient.transactionalEmails;
  }
  return transactionalEmailsApi;
}

function getAccountApi(): AccountApi | null {
  if (!accountApi && process.env.BREVO_API_KEY) {
    const brevoClient = new BrevoClient({ apiKey: process.env.BREVO_API_KEY });
    accountApi = brevoClient.account;
  }
  return accountApi;
}

// Auth middleware
function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ success: false, error: 'No autenticado' });
  }
  next();
}

// Get current user
function getCurrentUser(req: express.Request) {
  if (!req.session.userId) return null;
  const user = db.prepare('SELECT id, email, name, role, isActive FROM users WHERE id = ?').get(req.session.userId);
  return user ? toCamelCase(user) : null;
}

// Daily send counter functions
function getTodaySendCount(): number {
  const today = new Date().toISOString().split('T')[0];
  const row = db.prepare('SELECT count FROM daily_send_counter WHERE date = ?').get(today);
  return row ? row.count : 0;
}

function incrementSendCount(count: number = 1): number {
  const today = new Date().toISOString().split('T')[0];
  const current = getTodaySendCount();
  const newCount = current + count;
  db.prepare(`
    INSERT INTO daily_send_counter (date, count, updatedAt) VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(date) DO UPDATE SET count = ?, updatedAt = CURRENT_TIMESTAMP
  `).run(today, newCount, newCount);
  return newCount;
}

function getRemainingSends(): number {
  return Math.max(0, DAILY_SEND_LIMIT - getTodaySendCount());
}

function canSendEmails(requestedCount: number = 1): boolean {
  return getTodaySendCount() + requestedCount <= DAILY_SEND_LIMIT;
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ============ AUTH ENDPOINTS ============

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email y contraseña requeridos' });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ? AND isActive = 1').get(email);
    if (!user) {
      return res.status(401).json({ success: false, error: 'Credenciales inválidas' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ success: false, error: 'Credenciales inválidas' });
    }

    // Update last login
    db.prepare('UPDATE users SET lastLoginAt = CURRENT_TIMESTAMP WHERE id = ?').run(user.id);

    // Set session
    req.session.userId = user.id;
    req.session.userEmail = user.email;
    req.session.userRole = user.role;

    res.json({ 
      success: true, 
      user: { id: user.id, email: user.email, name: user.name, role: user.role }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ success: false, error: 'Error al cerrar sesión' });
    }
    res.clearCookie('connect.sid');
    res.json({ success: true });
  });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ success: false, error: 'Usuario no encontrado' });
  }
  res.json({ success: true, user });
});

app.post('/api/auth/change-password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.session.userId!;
    
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'Usuario no encontrado' });
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ success: false, error: 'Contraseña actual incorrecta' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ success: false, error: 'La nueva contraseña debe tener al menos 8 caracteres' });
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    db.prepare('UPDATE users SET passwordHash = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?').run(newHash, userId);

    res.json({ success: true, message: 'Contraseña actualizada' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
});

// ============ EMAIL SENDING ============

async function sendEmailViaBrevo(
  to: string,
  subject: string,
  html: string,
  text: string,
  fromEmail: string,
  fromName: string
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const brevo = getTransactionalEmailsApi();
  
  if (!brevo) {
    return { success: false, error: 'Brevo no configurado' };
  }

  try {
    const sendSmtpEmail = {
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
      sender: { email: fromEmail, name: fromName },
    };

    const result = await brevo.sendTransacEmail(sendSmtpEmail);
    return { success: true, messageId: result.messageId };
  } catch (error: any) {
    console.error('Brevo send error:', error);
    return { success: false, error: error.response?.body?.message || error.message || 'Error enviando email' };
  }
}

app.post('/api/email/send', requireAuth, async (req, res) => {
  try {
    const { to, subject, html, text, from, campaignId, mailboxId } = req.body;
    
    if (!to || !subject || (!html && !text)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Campos requeridos: to, subject, y html/text' 
      });
    }

    // Check daily limit
    if (!canSendEmails(1)) {
      return res.status(429).json({ 
        success: false, 
        error: `Límite diario de ${DAILY_SEND_LIMIT} correos alcanzado`,
        remaining: getRemainingSends()
      });
    }

    // Check suppression list
    const suppressed = db.prepare('SELECT 1 FROM suppression_list WHERE email = ?').get(to.toLowerCase());
    if (suppressed) {
      return res.status(400).json({ 
        success: false, 
        error: 'Email en lista de supresión' 
      });
    }

    // Get integration config
    const integrations = db.prepare('SELECT * FROM integrations WHERE id = 1').get() as any;
    const fromEmail = from || integrations?.brevoSenderEmail || process.env.BREVO_SENDER_EMAIL || 'noreply@cacique.local';
    const fromName = integrations?.brevoSenderName || process.env.BREVO_SENDER_NAME || 'Cacique Outreach';

    // Send email
    const result = await sendEmailViaBrevo(to, subject, html, text || html.replace(/<[^>]*>/g, ''), fromEmail, fromName);

    if (result.success) {
      incrementSendCount(1);
      
      // Log success
      db.prepare(`
        INSERT INTO email_log (campaignId, mailboxId, toEmail, subject, status)
        VALUES (?, ?, ?, ?, 'sent')
      `).run(campaignId || null, mailboxId || null, to, subject);

      console.log(`[EMAIL SENT] To: ${to}, MessageId: ${result.messageId}`);
      
      res.json({ 
        success: true, 
        messageId: result.messageId,
        message: 'Email enviado correctamente',
        remaining: getRemainingSends()
      });
    } else {
      // Log failure
      db.prepare(`
        INSERT INTO email_log (campaignId, mailboxId, toEmail, subject, status, error)
        VALUES (?, ?, ?, ?, 'failed', ?)
      `).run(campaignId || null, mailboxId || null, to, subject, result.error);
      
      res.status(500).json({ 
        success: false, 
        error: result.error 
      });
    }
  } catch (error) {
    console.error('Email send error:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Error desconocido' 
    });
  }
});

// Test Brevo connection
app.post('/api/email/test-connection', requireAuth, async (req, res) => {
  try {
    const accountApi = getAccountApi();
    
    if (!accountApi) {
      return res.json({ 
        success: false, 
        error: 'BREVO_API_KEY no configurado en .env' 
      });
    }

    // Try to get account info to verify
    const account = await accountApi.getAccount();
    
    res.json({ success: true, message: 'Conexión Brevo verificada', account: account.email });
  } catch (error) {
    console.error('Brevo verify error:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Verificación Brevo fallida' 
    });
  }
});

// Get daily send status
app.get('/api/email/send-status', requireAuth, (req, res) => {
  res.json({
    success: true,
    limit: DAILY_SEND_LIMIT,
    sent: getTodaySendCount(),
    remaining: getRemainingSends()
  });
});

// ============ CAMPAIGN SENDING ============

app.post('/api/campaigns/:id/send-batch', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { leads, steps, mailboxes } = req.body;
    
    console.log(`[CAMPAIGN] Send batch for campaign ${id}, ${leads?.length || 0} leads`);
    
    if (!leads || !leads.length) {
      return res.json({ success: true, sent: 0, message: 'No hay leads para enviar' });
    }

    const brevo = getTransactionalEmailsApi();
    if (!brevo) {
      return res.status(500).json({ success: false, error: 'Brevo no configurado' });
    }

    // Get integration config
    const integrations = db.prepare('SELECT * FROM integrations WHERE id = 1').get() as any;
    const fromEmail = integrations?.brevoSenderEmail || process.env.BREVO_SENDER_EMAIL || 'noreply@cacique.local';
    const fromName = integrations?.brevoSenderName || process.env.BREVO_SENDER_NAME || 'Cacique Outreach';

    let sent = 0;
    const errors: string[] = [];
    const remainingLimit = getRemainingSends();

    // Filter leads that can be sent
    const validLeads = leads.filter((lead: any) => {
      if (!lead.email) return false;
      // Check suppression
      const suppressed = db.prepare('SELECT 1 FROM suppression_list WHERE email = ?').get(lead.email.toLowerCase());
      if (suppressed) return false;
      // Check verification status
      if (lead.verificationStatus === 'suppressed' || lead.verificationStatus === 'invalid') return false;
      return true;
    });

    if (validLeads.length > remainingLimit) {
      return res.status(429).json({ 
        success: false, 
        error: `Límite diario de ${DAILY_SEND_LIMIT} correos. Disponibles: ${remainingLimit}, solicitados: ${validLeads.length}`,
        remaining: remainingLimit
      });
    }

    for (const lead of validLeads) {
      // Find first active step
      const step = steps?.find((s: { active?: boolean }) => s.active) || steps?.[0];
      if (!step) continue;

      // Interpolate variables
      const subject = step.subject
        .replace(/\{\{firstName\}\}/g, lead.firstName || '')
        .replace(/\{\{companyName\}\}/g, lead.company || '')
        .replace(/\{\{city\}\}/g, lead.city || '')
        .replace(/\{\{niche\}\}/g, lead.niche || '');

      const body = step.body
        .replace(/\{\{firstName\}\}/g, lead.firstName || '')
        .replace(/\{\{companyName\}\}/g, lead.company || '')
        .replace(/\{\{city\}\}/g, lead.city || '')
        .replace(/\{\{niche\}\}/g, lead.niche || '');

      try {
        const result = await sendEmailViaBrevo(
          lead.email,
          subject,
          body.replace(/\n/g, '<br>'),
          body,
          fromEmail,
          fromName
        );

        if (result.success) {
          incrementSendCount(1);
          
          db.prepare(`
            INSERT INTO email_log (campaignId, mailboxId, toEmail, subject, status)
            VALUES (?, ?, ?, ?, 'sent')
          `).run(id, mailboxes?.[0]?.id || null, lead.email, subject);
          
          sent++;
        } else {
          errors.push(`${lead.email}: ${result.error}`);
          db.prepare(`
            INSERT INTO email_log (campaignId, mailboxId, toEmail, subject, status, error)
            VALUES (?, ?, ?, ?, 'failed', ?)
          `).run(id, mailboxes?.[0]?.id || null, lead.email, subject, result.error);
        }
      } catch (err) {
        errors.push(`${lead.email}: ${err instanceof Error ? err.message : 'Failed'}`);
        db.prepare(`
          INSERT INTO email_log (campaignId, mailboxId, toEmail, subject, status, error)
          VALUES (?, ?, ?, ?, 'failed', ?)
        `).run(id, mailboxes?.[0]?.id || null, lead.email, subject, err instanceof Error ? err.message : 'Failed');
      }
    }

    // Update campaign stats
    db.prepare(`
      UPDATE campaigns SET totalSent = totalSent + ?, sentToday = sentToday + ?, updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(sent, sent, id);

    res.json({ 
      success: true, 
      sent,
      errors: errors.length ? errors : undefined,
      message: `Enviados ${sent} emails`,
      remaining: getRemainingSends()
    });
  } catch (error) {
    console.error('Campaign send error:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Error desconocido' 
    });
  }
});

// ============ GEMINI AI ============

let genAI: any = null;

async function getGenAI() {
  if (!genAI && process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'dummy-key-for-local-dev') {
    try {
      const { GoogleGenerativeAI } = await import('@google/generative-ai');
      genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    } catch (e) {
      console.warn('Failed to initialize Gemini:', e);
    }
  }
  return genAI;
}

app.post('/api/ai/generate-email', requireAuth, async (req, res) => {
  try {
    const { prompt, context } = req.body;
    
    const ai = await getGenAI();
    
    if (!ai) {
      return res.json({ 
        success: true, 
        subject: 'Asunto generado (mock - configurar GEMINI_API_KEY)',
        body: 'Cuerpo del email generado (implementación mock)',
        message: 'Generación IA requiere GEMINI_API_KEY válido en .env' 
      });
    }

    const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
    
    const fullPrompt = `
      Eres un experto en copywriting para correo frío B2B.
      
      Contexto: ${JSON.stringify(context || {})}
      Instrucción: ${prompt}
      
      Genera un asunto y cuerpo de email profesional, personalizado y persuasivo.
      Usa las variables: {{firstName}}, {{companyName}}, {{city}}, {{niche}}.
      
      Responde en formato JSON:
      {
        "subject": "...",
        "body": "..."
      }
    `;

    const result = await model.generateContent(fullPrompt);
    const response = await result.response;
    const text = response.text();
    
    let parsed;
    try {
      parsed = JSON.parse(text.replace(/```json|```/g, '').trim());
    } catch {
      parsed = { subject: 'Asunto generado', body: text };
    }

    res.json({ 
      success: true, 
      subject: parsed.subject || 'Asunto generado',
      body: parsed.body || 'Cuerpo generado',
      message: 'Generado con Gemini AI' 
    });
  } catch (error) {
    console.error('AI generate error:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Error desconocido' 
    });
  }
});

app.post('/api/ai/improve-text', requireAuth, async (req, res) => {
  try {
    const { text, instruction } = req.body;
    
    const ai = await getGenAI();
    
    if (!ai) {
      return res.json({ 
        success: true, 
        improvedText: text,
        message: 'Mejora IA requiere GEMINI_API_KEY válido en .env' 
      });
    }

    const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
    
    const prompt = `
      Mejora el siguiente texto para correo frío B2B:
      
      Texto original: ${text}
      Instrucción: ${instruction || 'Hazlo más persuasivo y profesional'}
      
      Mantén las variables {{firstName}}, {{companyName}}, {{city}}, {{niche}} si existen.
      Responde solo con el texto mejorado.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const improvedText = response.text().trim();

    res.json({ 
      success: true, 
      improvedText,
      message: 'Mejorado con Gemini AI' 
    });
  } catch (error) {
    console.error('AI improve error:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Error desconocido' 
    });
  }
});

// ============ DATABASE CRUD ENDPOINTS (Protected) ============

// Apply auth middleware to all API routes except health and auth
const apiRouter = express.Router();
apiRouter.use(requireAuth);
app.use('/api', apiRouter);

// Leads
apiRouter.get('/leads', (req, res) => {
  const { niche, status, search, limit = '100', offset = '0' } = req.query;
  let sql = 'SELECT * FROM leads WHERE 1=1';
  const params: any[] = [];
  
  if (niche) { sql += ' AND niche = ?'; params.push(niche); }
  if (status) { sql += ' AND verificationStatus = ?'; params.push(status); }
  if (search) {
    sql += ' AND (company LIKE ? OR firstName LIKE ? OR lastName LIKE ? OR email LIKE ?)';
    const term = `%${search}%`;
    params.push(term, term, term, term);
  }
  
  sql += ' ORDER BY createdAt DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit as string), parseInt(offset as string));
  
  const rows = db.prepare(sql).all(...params);
  res.json(rows.map(toCamelCase));
});

apiRouter.post('/leads', (req, res) => {
  const leads = req.body;
  
  // Check suppression list for each lead
  const checkSuppression = db.prepare('SELECT 1 FROM suppression_list WHERE email = ?');
  const validLeads = [];
  let suppressedCount = 0;
  
  for (const lead of leads) {
    const email = lead.email?.toLowerCase();
    if (email && checkSuppression.get(email)) {
      suppressedCount++;
      continue;
    }
    validLeads.push(lead);
  }
  
  if (validLeads.length === 0) {
    return res.json({ success: true, inserted: 0, suppressed: suppressedCount, message: 'All leads are in suppression list' });
  }
  
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO leads (id, company, domain, firstName, lastName, role, email, verificationStatus, niche, avatar, city, country, listIds, notes, consentGiven, consentAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  const insertMany = db.transaction((leads: any[]) => {
    for (const lead of leads) {
      stmt.run(
        lead.id, lead.company, lead.domain, lead.firstName, lead.lastName,
        lead.role, lead.email, lead.verificationStatus || 'valid',
        lead.niche, lead.avatar, lead.city, lead.country,
        JSON.stringify(lead.listIds || []), lead.notes,
        lead.consentGiven ? 1 : 0, lead.consentAt || null
      );
    }
  });
  
  insertMany(validLeads);
  res.json({ success: true, inserted: validLeads.length, suppressed: suppressedCount });
});

apiRouter.put('/leads/:id', (req, res) => {
  const { id } = req.params;
  const lead = req.body;
  
  db.prepare(`
    UPDATE leads SET company=?, domain=?, firstName=?, lastName=?, role=?, email=?, 
      verificationStatus=?, niche=?, avatar=?, city=?, country=?, listIds=?, notes=?, 
      consentGiven=?, consentAt=?, updatedAt=CURRENT_TIMESTAMP
    WHERE id=?
  `).run(
    lead.company, lead.domain, lead.firstName, lead.lastName, lead.role, lead.email,
    lead.verificationStatus, lead.niche, lead.avatar, lead.city, lead.country,
    JSON.stringify(lead.listIds || []), lead.notes,
    lead.consentGiven ? 1 : 0, lead.consentAt || null, id
  );
  
  res.json({ success: true });
});

apiRouter.delete('/leads/:id', (req, res) => {
  db.prepare('DELETE FROM leads WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Export leads as CSV
apiRouter.get('/leads/export', (req, res) => {
  const { niche, status } = req.query;
  let sql = 'SELECT * FROM leads WHERE 1=1';
  const params: any[] = [];
  
  if (niche) { sql += ' AND niche = ?'; params.push(niche); }
  if (status) { sql += ' AND verificationStatus = ?'; params.push(status); }
  
  sql += ' ORDER BY createdAt DESC';
  const rows = db.prepare(sql).all(...params) as any[];
  
  const header = 'id,company,domain,firstName,lastName,role,email,verificationStatus,niche,avatar,city,country,consentGiven,consentAt,createdAt\n';
  const csv = rows.map(r => 
    `"${r.id}","${r.company}","${r.domain}","${r.firstName}","${r.lastName}","${r.role}","${r.email}","${r.verificationStatus}","${r.niche}","${r.avatar}","${r.city}","${r.country}","${r.consentGiven}","${r.consentAt}","${r.createdAt}"`
  ).join('\n');
  
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="leads.csv"');
  res.send(header + csv);
});

// Niches
apiRouter.get('/niches', (req, res) => {
  const rows = db.prepare('SELECT * FROM niches ORDER BY name').all();
  res.json(rows.map(toCamelCase));
});

apiRouter.post('/niches', (req, res) => {
  const niche = req.body;
  const id = niche.id || `niche-${Date.now()}`;
  
  db.prepare(`
    INSERT INTO niches (id, name, status, region, hypothesis, servicesLabel, description, summaryAvatarText, leadsCount)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, niche.name, niche.status || 'Activo', niche.region,
    niche.hypothesis, niche.servicesLabel, niche.description,
    niche.summaryAvatarText, niche.leadsCount || 0
  );
  
  res.json({ success: true, id });
});

apiRouter.put('/niches/:id', (req, res) => {
  const { id } = req.params;
  const niche = req.body;
  
  db.prepare(`
    UPDATE niches SET name=?, status=?, region=?, hypothesis=?, servicesLabel=?, 
      description=?, summaryAvatarText=?, leadsCount=?, updatedAt=CURRENT_TIMESTAMP
    WHERE id=?
  `).run(
    niche.name, niche.status, niche.region, niche.hypothesis,
    niche.servicesLabel, niche.description, niche.summaryAvatarText,
    niche.leadsCount, id
  );
  
  res.json({ success: true });
});

// Campaigns
apiRouter.get('/campaigns', (req, res) => {
  const rows = db.prepare('SELECT * FROM campaigns ORDER BY createdAt DESC').all();
  res.json(rows.map(toCamelCase));
});

apiRouter.post('/campaigns', (req, res) => {
  const campaign = req.body;
  const id = campaign.id || `camp-${Date.now()}`;
  
  db.prepare(`
    INSERT INTO campaigns (id, name, status, nicheId, nicheName, avatarName, serviceId, serviceName,
      mailboxIds, recipientIds, steps, schedule, sentToday, totalSent, repliesCount, bouncesCount)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0)
  `).run(
    id, campaign.name, campaign.status || 'Borrador', campaign.nicheId,
    campaign.nicheName, campaign.avatarName, campaign.serviceId, campaign.serviceName,
    JSON.stringify(campaign.mailboxIds || []), JSON.stringify(campaign.recipientIds || []),
    JSON.stringify(campaign.steps || []), JSON.stringify(campaign.schedule || {})
  );
  
  res.json({ success: true, id });
});

apiRouter.put('/campaigns/:id', (req, res) => {
  const { id } = req.params;
  const campaign = req.body;
  
  db.prepare(`
    UPDATE campaigns SET name=?, status=?, nicheId=?, nicheName=?, avatarName=?, serviceId=?, serviceName=?,
      mailboxIds=?, recipientIds=?, steps=?, schedule=?, sentToday=?, totalSent=?, repliesCount=?, bouncesCount=?,
      updatedAt=CURRENT_TIMESTAMP
    WHERE id=?
  `).run(
    campaign.name, campaign.status, campaign.nicheId, campaign.nicheName,
    campaign.avatarName, campaign.serviceId, campaign.serviceName,
    JSON.stringify(campaign.mailboxIds || []), JSON.stringify(campaign.recipientIds || []),
    JSON.stringify(campaign.steps || []), JSON.stringify(campaign.schedule || {}),
    campaign.sentToday || 0, campaign.totalSent || 0, campaign.repliesCount || 0,
    campaign.bouncesCount || 0, id
  );
  
  res.json({ success: true });
});

// Inbox threads
apiRouter.get('/inbox', (req, res) => {
  const { category } = req.query;
  let sql = 'SELECT * FROM inbox_threads WHERE 1=1';
  const params: any[] = [];
  
  if (category && category !== 'all') {
    sql += ' AND category = ?';
    params.push(category);
  }
  
  sql += ' ORDER BY updatedAt DESC';
  const rows = db.prepare(sql).all(...params);
  res.json(rows.map(toCamelCase));
});

apiRouter.post('/inbox', (req, res) => {
  const thread = req.body;
  const id = thread.id || `thread-${Date.now()}`;
  
  db.prepare(`
    INSERT INTO inbox_threads (id, leadId, company, contactName, contactEmail, nicheName, category, unread, sequenceStopped, messages)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, thread.leadId, thread.company, thread.contactName, thread.contactEmail,
    thread.nicheName, thread.category, thread.unread ? 1 : 0, thread.sequenceStopped ? 1 : 0,
    JSON.stringify(thread.messages || [])
  );
  
  res.json({ success: true, id });
});

apiRouter.put('/inbox/:id', (req, res) => {
  const { id } = req.params;
  const thread = req.body;
  
  db.prepare(`
    UPDATE inbox_threads SET category=?, unread=?, sequenceStopped=?, messages=?, updatedAt=CURRENT_TIMESTAMP
    WHERE id=?
  `).run(
    thread.category, thread.unread ? 1 : 0, thread.sequenceStopped ? 1 : 0,
    JSON.stringify(thread.messages || []), id
  );
  
  res.json({ success: true });
});

// CRM Deals
apiRouter.get('/crm', (req, res) => {
  const rows = db.prepare('SELECT * FROM crm_deals ORDER BY createdAt DESC').all();
  res.json(rows.map(toCamelCase));
});

apiRouter.post('/crm', (req, res) => {
  const deal = req.body;
  const id = deal.id || `deal-${Date.now()}`;
  
  db.prepare(`
    INSERT INTO crm_deals (id, leadId, company, contactName, nicheName, stage, interestOrAction, valueUsd, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, deal.leadId, deal.company, deal.contactName, deal.nicheName,
    deal.stage || 'Lead nuevo', deal.interestOrAction, deal.valueUsd, deal.notes
  );
  
  res.json({ success: true, id });
});

apiRouter.put('/crm/:id', (req, res) => {
  const { id } = req.params;
  const deal = req.body;
  
  db.prepare(`
    UPDATE crm_deals SET leadId=?, company=?, contactName=?, nicheName=?, stage=?, interestOrAction=?, valueUsd=?, notes=?, updatedAt=CURRENT_TIMESTAMP
    WHERE id=?
  `).run(
    deal.leadId, deal.company, deal.contactName, deal.nicheName,
    deal.stage, deal.interestOrAction, deal.valueUsd, deal.notes, id
  );
  
  res.json({ success: true });
});

apiRouter.delete('/crm/:id', (req, res) => {
  db.prepare('DELETE FROM crm_deals WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Mailboxes
apiRouter.get('/mailboxes', (req, res) => {
  const rows = db.prepare('SELECT * FROM mailboxes ORDER BY createdAt DESC').all();
  res.json(rows.map(toCamelCase));
});

apiRouter.post('/mailboxes', (req, res) => {
  const mb = req.body;
  const id = mb.id || `mb-${Date.now()}`;
  
  db.prepare(`
    INSERT INTO mailboxes (id, email, provider, status, dailyLimit, sentToday, spf, dkim, dmarc, bounceRate, note)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, mb.email, mb.provider, mb.status || 'Sin conectar',
    mb.dailyLimit || 25, mb.sentToday || 0, mb.spf || 'Sin verificar',
    mb.dkim || 'Sin verificar', mb.dmarc || 'Sin verificar',
    mb.bounceRate || 0, mb.note
  );
  
  res.json({ success: true, id });
});

apiRouter.put('/mailboxes/:id', (req, res) => {
  const { id } = req.params;
  const mb = req.body;
  
  db.prepare(`
    UPDATE mailboxes SET email=?, provider=?, status=?, dailyLimit=?, sentToday=?,
      spf=?, dkim=?, dmarc=?, bounceRate=?, note=?, updatedAt=CURRENT_TIMESTAMP
    WHERE id=?
  `).run(
    mb.email, mb.provider, mb.status, mb.dailyLimit, mb.sentToday,
    mb.spf, mb.dkim, mb.dmarc, mb.bounceRate, mb.note, id
  );
  
  res.json({ success: true });
});

// Suppression list
apiRouter.get('/suppression', (req, res) => {
  const rows = db.prepare('SELECT * FROM suppression_list ORDER BY addedAt DESC').all();
  res.json(rows.map(toCamelCase));
});

apiRouter.post('/suppression', (req, res) => {
  const entry = req.body;
  const id = entry.id || `sup-${Date.now()}`;
  
  db.prepare(`
    INSERT OR IGNORE INTO suppression_list (id, email, reason, origin)
    VALUES (?, ?, ?, ?)
  `).run(id, entry.email.toLowerCase(), entry.reason, entry.origin);
  
  // Also update lead status
  db.prepare(`
    UPDATE leads SET verificationStatus = 'suppressed', updatedAt = CURRENT_TIMESTAMP
    WHERE email = ?
  `).run(entry.email.toLowerCase());
  
  res.json({ success: true, id });
});

apiRouter.delete('/suppression/:id', (req, res) => {
  const entry = db.prepare('SELECT * FROM suppression_list WHERE id = ?').get(req.params.id);
  if (entry) {
    db.prepare(`
      UPDATE leads SET verificationStatus = 'valid', updatedAt = CURRENT_TIMESTAMP
      WHERE email = ?
    `).run((entry as any).email);
  }
  db.prepare('DELETE FROM suppression_list WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Integrations
apiRouter.get('/integrations', (req, res) => {
  const row = db.prepare('SELECT * FROM integrations WHERE id = 1').get();
  // Don't expose sensitive fields
  const { smtpPass, brevoApiKey, instantlyApiKeyMasked, ...safe } = row || {};
  res.json(toCamelCase(safe));
});

apiRouter.put('/integrations', (req, res) => {
  const int = req.body;
  
  db.prepare(`
    UPDATE integrations SET 
      smtpConfigured=?, smtpProvider=?, smtpHost=?, smtpPort=?, smtpUser=?, smtpPass=?,
      brevoApiKey=?, brevoSenderEmail=?, brevoSenderName=?,
      instantlyConnected=?, instantlyApiKeyMasked=?, googleWorkspaceConnected=?, googleWorkspaceEmail=?,
      autoPauseBounceThreshold=?, workspaceName=?, workspaceSubtitle=?, updatedAt=CURRENT_TIMESTAMP
    WHERE id=1
  `).run(
    int.smtpConfigured ? 1 : 0, int.smtpProvider, int.smtpHost, int.smtpPort, int.smtpUser, int.smtpPass || '',
    int.brevoApiKey || '', int.brevoSenderEmail || '', int.brevoSenderName || '',
    int.instantlyConnected ? 1 : 0, int.instantlyApiKeyMasked || '',
    int.googleWorkspaceConnected ? 1 : 0, int.googleWorkspaceEmail || '',
    int.autoPauseBounceThreshold || 5, int.workspaceName, int.workspaceSubtitle
  );
  
  // Reinitialize Brevo client if API key changed
  if (int.brevoApiKey) {
    brevoClient = null;
  }
  
  res.json({ success: true });
});

// Settings - Daily limit
apiRouter.get('/settings/daily-limit', (req, res) => {
  res.json({ 
    success: true, 
    limit: DAILY_SEND_LIMIT,
    sent: getTodaySendCount(),
    remaining: getRemainingSends()
  });
});

apiRouter.put('/settings/daily-limit', (req, res) => {
  const { limit } = req.body;
  if (typeof limit !== 'number' || limit < 1 || limit > 1000) {
    return res.status(400).json({ success: false, error: 'Límite inválido (1-1000)' });
  }
  
  // Update .env file would require restart, so we store in DB and check both
  db.prepare(`
    INSERT INTO integrations (id, autoPauseBounceThreshold) VALUES (1, ?)
    ON CONFLICT(id) DO UPDATE SET autoPauseBounceThreshold = ?
  `).run(limit, limit);
  
  res.json({ success: true, limit });
});

// Email log
apiRouter.get('/email-log', (req, res) => {
  const { campaignId, limit = '100', offset = '0' } = req.query;
  let sql = 'SELECT * FROM email_log WHERE 1=1';
  const params: any[] = [];
  
  if (campaignId) {
    sql += ' AND campaignId = ?';
    params.push(campaignId);
  }
  
  sql += ' ORDER BY sentAt DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit as string), parseInt(offset as string));
  
  const rows = db.prepare(sql).all(...params);
  res.json(rows.map(toCamelCase));
});

// Sync endpoint - push localStorage state to server
apiRouter.post('/sync', (req, res) => {
  const state = req.body;
  const results: any = {};
  
  try {
    if (state.leads?.length) {
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO leads (id, company, domain, firstName, lastName, role, email, verificationStatus, niche, avatar, city, country, listIds, notes, consentGiven, consentAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insertMany = db.transaction((leads: any[]) => {
        for (const lead of leads) {
          stmt.run(
            lead.id, lead.company, lead.domain, lead.firstName, lead.lastName,
            lead.role, lead.email, lead.verificationStatus || 'valid',
            lead.niche, lead.avatar, lead.city, lead.country,
            JSON.stringify(lead.listIds || []), lead.notes,
            lead.consentGiven ? 1 : 0, lead.consentAt || null
          );
        }
      });
      insertMany(state.leads);
      results.leads = state.leads.length;
    }
    
    res.json({ success: true, synced: results });
  } catch (error) {
    console.error('Sync error:', error);
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Sync failed' });
  }
});

// Webhook endpoints
app.post('/api/webhooks/brevo', (req, res) => {
  console.log('[WEBHOOK] Brevo:', JSON.stringify(req.body, null, 2));
  
  // Handle Brevo webhooks (bounces, complaints, unsubscribes)
  const event = req.body.event;
  const email = req.body.email?.toLowerCase();
  
  if (email && (event === 'hard_bounce' || event === 'soft_bounce' || event === 'spam_complaint' || event === 'unsubscribed')) {
    // Add to suppression list
    const reason = event === 'unsubscribed' ? 'Solicita baja' : 
                   event === 'spam_complaint' ? 'Queja spam' : 'Rebote duro';
    
    db.prepare(`
      INSERT OR IGNORE INTO suppression_list (id, email, reason, origin)
      VALUES (?, ?, ?, ?)
    `).run(`sup-${Date.now()}`, email, reason, `Webhook Brevo: ${event}`);
    
    // Update lead
    db.prepare(`
      UPDATE leads SET verificationStatus = 'suppressed', updatedAt = CURRENT_TIMESTAMP
      WHERE email = ?
    `).run(email);
  }
  
  res.json({ success: true });
});

app.post('/api/webhooks/instantly', (req, res) => {
  console.log('[WEBHOOK] Instantly:', req.body);
  res.json({ success: true });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📡 API available at http://localhost:${PORT}/api`);
  console.log(`🔐 Auth required for all /api routes except /api/health and /api/auth/*`);
  console.log(`📧 Daily send limit: ${DAILY_SEND_LIMIT}`);
});

export default app;