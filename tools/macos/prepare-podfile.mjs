import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Patch only the generated Podfile; stop if the SDK generation contract changes.
export function preparePodfile(source) {
  const entry = /^(\s*:mac_catalyst_enabled\s*=>\s*)(?:true|false)(\s*,?\s*)$/gm;
  if ([...source.matchAll(entry)].length !== 1) {
    throw new Error('Expected exactly one generated CocoaPods Catalyst option');
  }
  return source.replace(entry, '$1true$2');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const path = process.argv[2];
  if (!path) throw new Error('Supply the generated iOS Podfile');
  const original = readFileSync(path, 'utf8');
  writeFileSync(path, preparePodfile(original));
}
