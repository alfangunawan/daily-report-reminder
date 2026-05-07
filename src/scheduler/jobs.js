const cron = require('node-cron');
const config = require('../config');
const logger = require('../utils/logger');
const { sendGroupMessage } = require('../whatsapp/messaging');
const { getAllMembers } = require('../database/members');
const { getDailyRecap, getPendingMembers } = require('../database/reports');
const {
  formatReminder,
  formatEscalation,
  formatFinal,
  formatRecap
} = require('../utils/formatters');

let scheduledJobs = [];

function getTodayDate() {
  return new Date().toISOString().split('T')[0];
}

function isActiveDay() {
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const today = dayNames[new Date().getDay()];
  return config.activeDays.includes(today);
}

function initScheduler(db) {
  const jobs = [
    { cron: config.schedule.reminderMorning, name: 'reminder_morning', fn: () => sendMorningReminder(db) },
    { cron: config.schedule.reminderEscalation, name: 'reminder_escalation', fn: () => sendEscalationReminder(db) },
    { cron: config.schedule.reminderFinal, name: 'reminder_final', fn: () => sendFinalReminder(db) },
    { cron: config.schedule.recap, name: 'daily_recap', fn: () => sendDailyRecap(db) }
  ];

  for (const job of jobs) {
    const task = cron.schedule(job.cron, () => {
      logger.info('Running job: %s', job.name);
      if (isActiveDay()) {
        job.fn();
      } else {
        logger.info('Skipping %s — not an active day', job.name);
      }
    }, {
      timezone: config.timezone,
      scheduled: true
    });
    scheduledJobs.push(task);
  }

  logger.info('Scheduler initialized with %d jobs', jobs.length);
}

function stopScheduler() {
  for (const job of scheduledJobs) {
    job.stop();
  }
  scheduledJobs = [];
}

async function sendMorningReminder(db) {
  const members = getAllMembers(db);
  const names = members.map(m => m.name);
  const today = getTodayDate();
  const msg = formatReminder('', today, names);
  await sendGroupMessage(config.groupId, msg);
}

async function sendEscalationReminder(db) {
  const today = getTodayDate();
  const pending = getPendingMembers(db, today);
  if (pending.length === 0) {
    logger.info('No pending members for escalation');
    return;
  }
  const names = pending.map(m => m.name);
  const msg = formatEscalation(names);
  await sendGroupMessage(config.groupId, msg);
}

async function sendFinalReminder(db) {
  const today = getTodayDate();
  const pending = getPendingMembers(db, today);
  if (pending.length === 0) {
    logger.info('No pending members for final reminder');
    return;
  }
  const names = pending.map(m => m.name);
  const msg = formatFinal(names);
  await sendGroupMessage(config.groupId, msg);
}

async function sendDailyRecap(db) {
  const today = getTodayDate();
  const { confirmed, pending } = getDailyRecap(db, today);
  const msg = formatRecap(today, confirmed, pending);
  await sendGroupMessage(config.groupId, msg);
}

module.exports = {
  initScheduler,
  stopScheduler,
  sendMorningReminder,
  sendEscalationReminder,
  sendFinalReminder,
  sendDailyRecap
};
