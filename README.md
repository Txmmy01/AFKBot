# Mineflayer AFK Bot (Node.js 22+)

Minecraft Java AFK bot for Pelican Panel's Generic Node.js egg.

## Setup
1. Use Node.js 22 or newer in Pelican.
2. Set the startup command to `npm start`.
3. Run `npm install`.
4. Edit `config.json` with your server host, port, Minecraft version and Microsoft account email.
5. Start the server from Pelican. On first login, follow the Microsoft device-code/login instructions printed in the panel console.

Microsoft auth profiles are stored in `auth/`. Keep this directory persistent and private; never commit or share its contents.

## Console commands
- `start` — connect the Minecraft bot.
- `stop` — disconnect Minecraft only; keep the Node process and console alive.
- `restart` — reconnect.
- `status` — show connection state.
- `join <host> [port]` — change server and connect.
- `cm <command>` — send the entire command string, e.g. `cm /afk hello there`.
- `reconnect on|off` — toggle automatic reconnect.
- `quit` — stop the Node process.

## Chat
The full Mineflayer chat message component is converted with `toString()`; messages are not split at spaces. This logs normal chat/system messages exposed through Mineflayer's `message` event.

## Notes
- Set `server.version` to your server version, or `auto` for protocol auto-detection.
- Microsoft tokens can expire or be revoked; a new login may then be required.
- The bot does not move automatically by default. Server rules may prohibit unattended bots.
- Interactive console input requires the Pelican egg/container to pass stdin to the Node process.
