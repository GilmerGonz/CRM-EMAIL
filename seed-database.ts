import { initDatabase, db, createDefaultAdmin } from './src/lib/database.js';
import { INITIAL_OUTREACH_STATE } from './src/data/seedData.js';
import bcrypt from 'bcryptjs';

initDatabase();
await createDefaultAdmin();

console.log('Seeding database...');

// Seed leads
const leadStmt = db.prepare(`
  INSERT OR IGNORE INTO leads (id, company, domain, firstName, lastName, role, email, verificationStatus, niche, avatar, city, country, listIds, notes, consentGiven, consentAt)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const insertLeads = db.transaction((leads: typeof INITIAL_OUTREACH_STATE.leads) => {
  for (const lead of leads) {
    leadStmt.run(
      lead.id, lead.company, lead.domain, lead.firstName, lead.lastName,
      lead.role, lead.email, lead.verificationStatus,
      lead.niche, lead.avatar, lead.city, lead.country,
      JSON.stringify(lead.listIds || []), lead.notes,
      0, null
    );
  }
});

insertLeads(INITIAL_OUTREACH_STATE.leads);
console.log(`✅ Seeded ${INITIAL_OUTREACH_STATE.leads.length} leads`);

// Seed lead lists
const listStmt = db.prepare(`
  INSERT OR IGNORE INTO lead_lists (id, name, description, createdAt)
  VALUES (?, ?, ?, ?)
`);

const insertLists = db.transaction((lists: typeof INITIAL_OUTREACH_STATE.leadLists) => {
  for (const list of lists) {
    listStmt.run(list.id, list.name, list.description, list.createdAt);
  }
});

insertLists(INITIAL_OUTREACH_STATE.leadLists);
console.log(`✅ Seeded ${INITIAL_OUTREACH_STATE.leadLists.length} lead lists`);

// Seed niches
const nicheStmt = db.prepare(`
  INSERT OR IGNORE INTO niches (id, name, status, region, hypothesis, servicesLabel, description, summaryAvatarText, leadsCount)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const insertNiches = db.transaction((niches: typeof INITIAL_OUTREACH_STATE.niches) => {
  for (const niche of niches) {
    nicheStmt.run(
      niche.id, niche.name, niche.status, niche.region, niche.hypothesis,
      niche.servicesLabel, niche.description, niche.summaryAvatarText, niche.leadsCount
    );
  }
});

insertNiches(INITIAL_OUTREACH_STATE.niches);
console.log(`✅ Seeded ${INITIAL_OUTREACH_STATE.niches.length} niches`);

// Seed avatars
const avatarStmt = db.prepare(`
  INSERT OR IGNORE INTO avatars (id, nicheId, name, leadsCount, needs, offerLabel)
  VALUES (?, ?, ?, ?, ?, ?)
`);

const insertAvatars = db.transaction((niches: typeof INITIAL_OUTREACH_STATE.niches) => {
  for (const niche of niches) {
    for (const avatar of niche.avatars) {
      avatarStmt.run(avatar.id, niche.id, avatar.name, avatar.leadsCount, avatar.needs, avatar.offerLabel);
    }
  }
});

insertAvatars(INITIAL_OUTREACH_STATE.niches);
let avatarCount = INITIAL_OUTREACH_STATE.niches.reduce((sum, n) => sum + n.avatars.length, 0);
console.log(`✅ Seeded ${avatarCount} avatars`);

// Seed services
const serviceStmt = db.prepare(`
  INSERT OR IGNORE INTO services (id, codeLabel, title, priceLabel, bullets, createdAt, updatedAt)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

const insertServices = db.transaction((services: typeof INITIAL_OUTREACH_STATE.services) => {
  for (const service of services) {
    serviceStmt.run(
      service.id, service.codeLabel, service.title, service.priceLabel,
      JSON.stringify(service.bullets), new Date().toISOString(), new Date().toISOString()
    );
  }
});

insertServices(INITIAL_OUTREACH_STATE.services);
console.log(`✅ Seeded ${INITIAL_OUTREACH_STATE.services.length} services`);

// Seed campaigns
const campaignStmt = db.prepare(`
  INSERT OR IGNORE INTO campaigns (id, name, status, nicheId, nicheName, avatarName, serviceId, serviceName,
    mailboxIds, recipientIds, steps, schedule, sentToday, totalSent, repliesCount, bouncesCount, createdAt, updatedAt)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const insertCampaigns = db.transaction((campaigns: typeof INITIAL_OUTREACH_STATE.campaigns) => {
  for (const campaign of campaigns) {
    campaignStmt.run(
      campaign.id, campaign.name, campaign.status, campaign.nicheId, campaign.nicheName,
      campaign.avatarName, campaign.serviceId, campaign.serviceName,
      JSON.stringify(campaign.mailboxIds || []), JSON.stringify(campaign.recipientIds || []),
      JSON.stringify(campaign.steps || []), JSON.stringify(campaign.schedule || {}),
      campaign.sentToday, campaign.totalSent, campaign.repliesCount, campaign.bouncesCount,
      campaign.createdAt, campaign.createdAt
    );
  }
});

insertCampaigns(INITIAL_OUTREACH_STATE.campaigns);
console.log(`✅ Seeded ${INITIAL_OUTREACH_STATE.campaigns.length} campaigns`);

// Seed sequences
const sequenceStmt = db.prepare(`
  INSERT OR IGNORE INTO sequences (id, name, nicheName, description, steps, createdAt, updatedAt)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

const insertSequences = db.transaction((sequences: typeof INITIAL_OUTREACH_STATE.sequences) => {
  for (const seq of sequences) {
    sequenceStmt.run(seq.id, seq.name, seq.nicheName, seq.description, JSON.stringify(seq.steps), new Date().toISOString(), new Date().toISOString());
  }
});

insertSequences(INITIAL_OUTREACH_STATE.sequences);
console.log(`✅ Seeded ${INITIAL_OUTREACH_STATE.sequences.length} sequences`);

// Seed templates
const templateStmt = db.prepare(`
  INSERT OR IGNORE INTO email_templates (id, name, category, subject, body, createdAt, updatedAt)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

const insertTemplates = db.transaction((templates: typeof INITIAL_OUTREACH_STATE.templates) => {
  for (const tpl of templates) {
    templateStmt.run(tpl.id, tpl.name, tpl.category, tpl.subject, tpl.body, new Date().toISOString(), new Date().toISOString());
  }
});

insertTemplates(INITIAL_OUTREACH_STATE.templates);
console.log(`✅ Seeded ${INITIAL_OUTREACH_STATE.templates.length} templates`);

// Seed inbox threads
const threadStmt = db.prepare(`
  INSERT OR IGNORE INTO inbox_threads (id, leadId, company, contactName, contactEmail, nicheName, category, unread, sequenceStopped, messages, createdAt, updatedAt)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const insertThreads = db.transaction((threads: typeof INITIAL_OUTREACH_STATE.inboxThreads) => {
  for (const thread of threads) {
    threadStmt.run(
      thread.id, thread.leadId, thread.company, thread.contactName, thread.contactEmail,
      thread.nicheName, thread.category, thread.unread ? 1 : 0, thread.sequenceStopped ? 1 : 0,
      JSON.stringify(thread.messages || []), new Date().toISOString(), new Date().toISOString()
    );
  }
});

insertThreads(INITIAL_OUTREACH_STATE.inboxThreads);
console.log(`✅ Seeded ${INITIAL_OUTREACH_STATE.inboxThreads.length} inbox threads`);

// Seed CRM deals
const dealStmt = db.prepare(`
  INSERT OR IGNORE INTO crm_deals (id, leadId, company, contactName, nicheName, stage, interestOrAction, valueUsd, notes, createdAt, updatedAt)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const insertDeals = db.transaction((deals: typeof INITIAL_OUTREACH_STATE.crmDeals) => {
  for (const deal of deals) {
    dealStmt.run(
      deal.id, deal.leadId, deal.company, deal.contactName, deal.nicheName,
      deal.stage, deal.interestOrAction, deal.valueUsd, deal.notes, new Date().toISOString(), new Date().toISOString()
    );
  }
});

insertDeals(INITIAL_OUTREACH_STATE.crmDeals);
console.log(`✅ Seeded ${INITIAL_OUTREACH_STATE.crmDeals.length} CRM deals`);

// Seed mailboxes
const mailboxStmt = db.prepare(`
  INSERT OR IGNORE INTO mailboxes (id, email, provider, status, dailyLimit, sentToday, spf, dkim, dmarc, bounceRate, note, createdAt, updatedAt)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const insertMailboxes = db.transaction((mailboxes: typeof INITIAL_OUTREACH_STATE.mailboxes) => {
  for (const mb of mailboxes) {
    mailboxStmt.run(
      mb.id, mb.email, mb.provider, mb.status, mb.dailyLimit, mb.sentToday,
      mb.spf, mb.dkim, mb.dmarc, mb.bounceRate, mb.note, new Date().toISOString(), new Date().toISOString()
    );
  }
});

insertMailboxes(INITIAL_OUTREACH_STATE.mailboxes);
console.log(`✅ Seeded ${INITIAL_OUTREACH_STATE.mailboxes.length} mailboxes`);

// Seed suppression list
const suppressionStmt = db.prepare(`
  INSERT OR IGNORE INTO suppression_list (id, email, reason, origin, addedAt)
  VALUES (?, ?, ?, ?, ?)
`);

const insertSuppressions = db.transaction((suppressions: typeof INITIAL_OUTREACH_STATE.suppressionList) => {
  for (const sup of suppressions) {
    suppressionStmt.run(sup.id, sup.email, sup.reason, sup.origin, sup.addedAt);
  }
});

insertSuppressions(INITIAL_OUTREACH_STATE.suppressionList);
console.log(`✅ Seeded ${INITIAL_OUTREACH_STATE.suppressionList.length} suppression entries`);

console.log('\n🎉 Database seeding complete!');