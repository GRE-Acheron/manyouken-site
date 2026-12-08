import fs from 'node:fs';
const p = 'worker/index.ts';
let s = fs.readFileSync(p, 'utf8');
const old = `          const res = (await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {`;
if (!old.includes('llama-3.1-8b-instruct')) throw new Error('marker');
const start = s.indexOf(old);
const end = s.indexOf('          })) as { response?: string };', start);
if (start < 0 || end < 0) throw new Error('block not found');
const body = s.slice(start, end + '          })) as { response?: string };'.length);

const replacement = `          const MODELS = ['@cf/meta/llama-3.2-3b-instruct', '@cf/qwen/qwen2.5-7b-instruct', '@cf/meta/llama-3.3-70b-instruct-fp8-fast'];
          let out = '';
          for (const model of MODELS) {
            try {
              const res = (await env.AI.run(model, {
                messages: [
                  { role: 'system', content: \`You are a professional menu translator for a Hong Kong dim sum restaurant in Tokyo. Translate the Japanese text into \${langName}. Keep dish names appetizing and natural, keep numerals and units as they are. Output ONLY the translation, no quotes, no explanation.\` },
                  { role: 'user', content: text },
                ],
                max_tokens: 400,
              })) as { response?: string };
              out = (res?.response ?? '').trim().replace(/^["“]|["”]$/g, '');
              if (out) break;
            } catch (e) {
              aiErr = (e as Error).message;
            }
          }`.trim();

s = s.slice(0, start) + replacement.slice(0, replacement.indexOf('\n          const out')) + s.slice(end + '          })) as { response?: string };'.length - 0);
fs.writeFileSync(p, s);
console.log('patched?');
