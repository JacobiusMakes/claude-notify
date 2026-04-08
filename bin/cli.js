#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { notify } from '../lib/notify.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const HOOKS_DIR = resolve(__dirname, '..', 'hooks');
const SETTINGS_PATH = resolve(process.env.HOME, '.claude', 'settings.json');

const HOOK_ENTRIES = {
  PostToolUse: [
    { matcher: 'Bash|Write|Edit', command: `${HOOKS_DIR}/post-tool.sh` }
  ],
  PreToolUse: [
    { command: `${HOOKS_DIR}/needs-input.sh` }
  ],
  Stop: [
    { command: `${HOOKS_DIR}/session-end.sh` }
  ]
};

function readSettings() {
  if (!existsSync(SETTINGS_PATH)) return {};
  try {
    return JSON.parse(readFileSync(SETTINGS_PATH, 'utf8'));
  } catch {
    console.error(`Failed to parse ${SETTINGS_PATH}`);
    process.exit(1);
  }
}

function writeSettings(settings) {
  writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2) + '\n');
}

function isInstalled(settings) {
  const hooks = settings.hooks || {};
  return !!(hooks.PostToolUse || hooks.PreToolUse || hooks.Stop);
}

function hasClaudeNotifyHook(hookList) {
  if (!Array.isArray(hookList)) return false;
  return hookList.some(h => {
    const cmd = h.command || (h.hooks && h.hooks[0] && h.hooks[0].command) || '';
    return cmd.includes('claude-notify');
  });
}

function install() {
  const settings = readSettings();
  if (!settings.hooks) settings.hooks = {};

  let changed = false;

  // PostToolUse
  if (!settings.hooks.PostToolUse) settings.hooks.PostToolUse = [];
  if (!hasClaudeNotifyHook(settings.hooks.PostToolUse)) {
    settings.hooks.PostToolUse.push({
      matcher: 'Bash|Write|Edit',
      hooks: [{ type: 'command', command: `${HOOKS_DIR}/post-tool.sh` }]
    });
    changed = true;
  }

  // PreToolUse
  if (!settings.hooks.PreToolUse) settings.hooks.PreToolUse = [];
  if (!hasClaudeNotifyHook(settings.hooks.PreToolUse)) {
    settings.hooks.PreToolUse.push({
      matcher: '.*',
      hooks: [{ type: 'command', command: `${HOOKS_DIR}/needs-input.sh` }]
    });
    changed = true;
  }

  // Stop (session end)
  if (!settings.hooks.Stop) settings.hooks.Stop = [];
  if (!hasClaudeNotifyHook(settings.hooks.Stop)) {
    settings.hooks.Stop.push({
      hooks: [{ type: 'command', command: `${HOOKS_DIR}/session-end.sh` }]
    });
    changed = true;
  }

  if (!changed) {
    console.log('claude-notify hooks are already installed.');
    return;
  }

  writeSettings(settings);
  console.log('claude-notify installed successfully.');
  console.log(`Hooks pointing to: ${HOOKS_DIR}/`);
  console.log('');
  console.log('Events hooked:');
  console.log('  PostToolUse (Bash|Write|Edit) → notifies on failure');
  console.log('  PreToolUse                    → notifies when approval needed');
  console.log('  Stop                          → notifies when session ends');
}

function uninstall() {
  const settings = readSettings();
  if (!settings.hooks) {
    console.log('No hooks found in settings — nothing to remove.');
    return;
  }

  let changed = false;

  for (const event of ['PostToolUse', 'PreToolUse', 'Stop']) {
    if (!Array.isArray(settings.hooks[event])) continue;
    const before = settings.hooks[event].length;
    settings.hooks[event] = settings.hooks[event].filter(h => {
      const cmd = (h.hooks && h.hooks[0] && h.hooks[0].command) || h.command || '';
      return !cmd.includes('claude-notify');
    });
    if (settings.hooks[event].length !== before) changed = true;
    if (settings.hooks[event].length === 0) delete settings.hooks[event];
  }

  if (Object.keys(settings.hooks).length === 0) delete settings.hooks;

  if (!changed) {
    console.log('No claude-notify hooks found — nothing to remove.');
    return;
  }

  writeSettings(settings);
  console.log('claude-notify hooks removed from ~/.claude/settings.json.');
}

function status() {
  const settings = readSettings();
  const hooks = settings.hooks || {};

  const events = ['PostToolUse', 'PreToolUse', 'Stop'];
  let anyInstalled = false;

  for (const event of events) {
    const list = hooks[event] || [];
    const installed = list.some(h => {
      const cmd = (h.hooks && h.hooks[0] && h.hooks[0].command) || h.command || '';
      return cmd.includes('claude-notify');
    });
    const icon = installed ? '✓' : '✗';
    console.log(`  ${icon} ${event}`);
    if (installed) anyInstalled = true;
  }

  console.log('');
  if (anyInstalled) {
    console.log('claude-notify is installed.');
  } else {
    console.log('claude-notify is NOT installed. Run: claude-notify install');
  }
}

function test() {
  console.log('Sending test notifications...');
  try {
    notify('Claude Code ✓', 'Task complete — check your terminal', 'Glass');
    console.log('  Sent: session-end notification');
  } catch (e) {
    console.error('  Failed to send notification:', e.message);
    console.error('  Make sure you are on macOS and notifications are enabled.');
    process.exit(1);
  }

  setTimeout(() => {
    try {
      notify('Claude Code 🔔', 'Claude needs your approval', 'Purr');
      console.log('  Sent: needs-input notification');
    } catch {}
  }, 1000);

  setTimeout(() => {
    try {
      notify('Claude Code ⚠️', 'Tool Bash failed (exit 1)', 'Basso');
      console.log('  Sent: failure notification');
      console.log('Done. Check your notification center.');
    } catch {}
  }, 2000);
}

const [,, command] = process.argv;

switch (command) {
  case 'install':
    install();
    break;
  case 'uninstall':
    uninstall();
    break;
  case 'status':
    status();
    break;
  case 'test':
    test();
    break;
  default:
    console.log('claude-notify — Desktop notifications for Claude Code');
    console.log('');
    console.log('Usage:');
    console.log('  claude-notify install    Install hooks into ~/.claude/settings.json');
    console.log('  claude-notify uninstall  Remove hooks');
    console.log('  claude-notify status     Show hook installation status');
    console.log('  claude-notify test       Send test notifications');
    if (command && command !== '--help' && command !== '-h') {
      console.error(`\nUnknown command: ${command}`);
      process.exit(1);
    }
}
