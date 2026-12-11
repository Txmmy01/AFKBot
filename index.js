'use strict';

const readline = require('node:readline');
const config = require('./config.json');
const { startBot, stopBot, getStatus, sendCommand, joinServer, setReconnect } = require('./src/bot');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

function help() {
  console.log(`
Commands:
  start              Connect Minecraft bot
  stop               Disconnect Minecraft only; console stays running
  restart            Reconnect
  status             Show connection status
  join <host> [port] Change server and connect
  cm <command>       Send complete Minecraft command, e.g. cm /afk
  reconnect on|off   Toggle automatic reconnect
  help               Show help
  quit               Exit Node process
`);
}

async function handleLine(line) {
  const input = line.trim();
  if (!input) return;
  const [command, ...args] = input.split(/\s+/);
  const rest = input.slice(command.length).trim();

  try {
    switch (command.toLowerCase()) {
      case 'start':
        await startBot();
        break;
      case 'stop':
        stopBot('Stopped from console');
        break;
      case 'restart':
        stopBot('Restart requested');
        setTimeout(() => startBot(), 1000);
        break;
      case 'status':
        console.log('[STATUS]', JSON.stringify(getStatus(), null, 2));
        break;
      case 'join':
        if (!args[0]) return console.log('Usage: join <host> [port]');
        await joinServer(args[0], args[1] ? Number(args[1]) : undefined);
        break;
      case 'cm':
        if (!rest) return console.log('Usage: cm <Minecraft command>');
        sendCommand(rest);
        break;
      case 'reconnect':
        if (!['on', 'off'].includes((args[0] || '').toLowerCase()))
          return console.log('Usage: reconnect on|off');
        setReconnect(args[0].toLowerCase() === 'on');
        break;
      case 'help':
        help();
        break;
      case 'quit':
      case 'exit':
        stopBot('Process exiting');
        rl.close();
        process.exit(0);
        break;
      default:
        console.log(`Unknown command: ${command}. Type "help".`);
    }
  } catch (error) {
    console.error('[COMMAND ERROR]', error.message);
  }
}

rl.on('line', handleLine);
rl.on('close', () => process.exit(0));

console.log('Mineflayer AFK Bot | Pelican Panel | Node.js 22+');
help();

if (config.bot?.autoStart) {
  startBot().catch(error => console.error('[START ERROR]', error.message));
}
