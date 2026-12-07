'use strict';
// Stream Deck has no audio API, so sounds are played by the operating system.
const { spawn } = require('node:child_process');
const path = require('node:path');
const DIR = path.join(__dirname, '..', 'sounds');

// Windows: one hidden PowerShell stays running and plays whatever name it is sent (no start-up delay per sound).
// It plays one sound at a time; a new one cuts off the previous.
const PS = "$c=@{}; while($null -ne ($n=[Console]::In.ReadLine())){ if(-not $c[$n]){ $c[$n]=New-Object System.Media.SoundPlayer (Join-Path $env:MM_SOUNDS ($n+'.wav')) }; $c[$n].Play() }";

function createPlayer(platform = process.platform) {
  if (platform === 'darwin') {
    return (name) => spawn('afplay', [path.join(DIR, `${name}.wav`)], { stdio: 'ignore' }).on('error', (e) => console.error(e));
  }
  if (platform !== 'win32') return () => {};
  let shell = null, failures = 0;
  const start = () => {
    const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', PS],
      { stdio: ['pipe', 'ignore', 'ignore'], windowsHide: true, env: { ...process.env, MM_SOUNDS: DIR } });
    const gone = () => { if (shell === p) { shell = null; failures++; } };
    p.on('error', gone); p.on('exit', gone); p.stdin.on('error', gone);
    return p;
  };
  shell = start();
  return (name) => {
    if (!shell && failures < 3) shell = start();
    if (shell) shell.stdin.write(name + '\n');
  };
}

module.exports = { createPlayer };
