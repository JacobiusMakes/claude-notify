import { execSync } from 'child_process';

export function notify(title, message, sound = 'default') {
  const escapedTitle = title.replace(/"/g, '\\"');
  const escapedMsg = message.replace(/"/g, '\\"');
  const soundPart = sound ? ` sound name "${sound}"` : '';
  execSync(`osascript -e 'display notification "${escapedMsg}" with title "${escapedTitle}"${soundPart}'`);
}
