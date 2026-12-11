'use strict';

const mineflayer = require('mineflayer');
const config = require('../config.json');
const path = require('node:path');
const fs = require('node:fs');

const authDir = path.resolve(__dirname, '..', 'auth');
fs.mkdirSync(authDir, { recursive: true });

let bot = null;
let reconnectTimer = null;
let reconnectEnabled = config.bot?.reconnect !== false;
let manuallyStopped = true;
let generation = 0;
let currentServer = {
  host: config.server.host,
  port: Number(config.server.port || 25565)
};

const log = message => console.log(`[${new Date().toISOString()}] ${message}`);

function getStatus() {
  return {
    connected: Boolean(bot && bot.player && bot._client && !bot._client.ended),
    username: bot?.username || config.account.email,
    host: currentServer.host,
    port: currentServer.port,
    reconnectEnabled,
    manuallyStopped
  };
}

function clearReconnect() {
  if (reconnectTimer) clearTimeout(reconnectTimer);
  reconnectTimer = null;
}

function scheduleReconnect(expectedGeneration) {
  clearReconnect();
  if (!reconnectEnabled || manuallyStopped || expectedGeneration !== generation) return;

  const delay = Math.max(1000, Number(config.bot?.reconnectDelayMs || 10000));
  log(`[RECONNECT] Trying again in ${delay} ms.`);
  reconnectTimer = setTimeout(() => {
    if (expectedGeneration === generation && !manuallyStopped) createConnection();
  }, delay);
}

function createConnection() {
  clearReconnect();
  const thisGeneration = generation;
  const options = {
    host: currentServer.host,
    port: currentServer.port,
    username: config.account.email,
    auth: config.account.auth || 'microsoft',
    profilesFolder: authDir
  };

  if (config.server.version && config.server.version !== 'auto') {
    options.version = config.server.version;
  }

  log(`[CONNECT] ${currentServer.host}:${currentServer.port}`);
  log('[AUTH] On first Microsoft login, follow the login/device-code instructions in this console.');

  try {
    bot = mineflayer.createBot(options);
  } catch (error) {
    log(`[ERROR] Could not create connection: ${error.message}`);
    scheduleReconnect(thisGeneration);
    return;
  }

  const activeBot = bot;

  // Keep the entire chat component. Do not split on spaces or truncate the message.
  activeBot.on('message', (jsonMessage, position) => {
    const fullMessage = jsonMessage?.toString?.() ?? String(jsonMessage);
    log(`[CHAT${position ? '/' + position : ''}] ${fullMessage}`);
  });

  activeBot.once('login', () => log(`[LOGIN] Logged in as ${activeBot.username || config.account.email}`));
  activeBot.once('spawn', () => log('[SPAWN] Bot joined the world.'));
  activeBot.on('kicked', reason => {
    log(`[KICK] ${typeof reason === 'string' ? reason : JSON.stringify(reason)}`);
  });
  activeBot.on('error', error => log(`[BOT ERROR] ${error.message}`));
  activeBot.on('end', reason => {
    log(`[DISCONNECT] ${reason || 'Connection ended'}`);
    if (bot === activeBot) bot = null;
    scheduleReconnect(thisGeneration);
  });
}

async function startBot() {
  manuallyStopped = false;
  generation++;
  clearReconnect();

  if (bot) {
    log('[INFO] A connection or connection attempt already exists.');
    return;
  }
  createConnection();
}

function stopBot(reason = 'Stopped manually') {
  manuallyStopped = true;
  generation++;
  clearReconnect();

  const oldBot = bot;
  bot = null;
  if (oldBot) {
    try { oldBot.quit(reason); }
    catch { try { oldBot.end(); } catch {} }
  }
  log('[STOP] Minecraft disconnected. Node console remains active.');
}

function sendCommand(command) {
  if (!bot) {
    log('[WARN] Not connected. Run "start" first.');
    return;
  }
  const fullCommand = String(command).trim();
  if (!fullCommand) return;
  bot.chat(fullCommand.startsWith('/') ? fullCommand : `/${fullCommand}`);
  log(`[SEND] ${fullCommand}`);
}

async function joinServer(host, port) {
  const parsedPort = Number(port || 25565);
  if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
    throw new Error('Invalid port.');
  }

  currentServer = { host, port: parsedPort };
  manuallyStopped = false;
  generation++;
  clearReconnect();

  const oldBot = bot;
  bot = null;
  if (oldBot) {
    try { oldBot.quit('Changing server'); }
    catch { try { oldBot.end(); } catch {} }
  }

  setTimeout(() => {
    if (!manuallyStopped) createConnection();
  }, 1000);
  log(`[JOIN] Target changed to ${host}:${parsedPort}`);
}

function setReconnect(enabled) {
  reconnectEnabled = Boolean(enabled);
  log(`[INFO] Automatic reconnect: ${reconnectEnabled ? 'ON' : 'OFF'}`);
}

module.exports = { startBot, stopBot, getStatus, sendCommand, joinServer, setReconnect };
