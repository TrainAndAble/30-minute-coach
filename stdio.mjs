#!/usr/bin/env node
// Local stdio transport: newline-delimited JSON-RPC on stdin and stdout. Nothing is logged or stored locally.
import { handleMessage } from './mcp.mjs';
import { createInterface } from 'node:readline';

const rl = createInterface({ input: process.stdin });
rl.on('line', async (line) => {
  line = line.trim();
  if (!line) return;
  let msg;
  try { msg = JSON.parse(line); } catch (e) { process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }) + '\n'); return; }
  const list = Array.isArray(msg) ? msg : [msg];
  for (const m of list) {
    const out = await handleMessage(m, null, 'stdio');
    if (out) process.stdout.write(JSON.stringify(out) + '\n');
  }
});
