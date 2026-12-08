// Convert 16-bit stereo PCM WAV to 16-bit mono PCM WAV for Pages assets.
// Usage: node scripts/prepare-bgm.mjs <input.wav> <output.wav>
import { readFileSync, writeFileSync } from 'node:fs';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Expected input and output WAV paths');
const source = readFileSync(input);
if (source.toString('ascii', 0, 4) !== 'RIFF' || source.toString('ascii', 8, 12) !== 'WAVE') throw new Error('Expected RIFF WAV');
let format, data;
for (let offset = 12; offset + 8 <= source.length;) {
  const id = source.toString('ascii', offset, offset + 4);
  const size = source.readUInt32LE(offset + 4);
  if (id === 'fmt ') format = source.subarray(offset + 8, offset + 8 + size);
  if (id === 'data') data = source.subarray(offset + 8, offset + 8 + size);
  offset += 8 + size + (size & 1);
}
if (!format || !data || format.readUInt16LE(0) !== 1 || format.readUInt16LE(2) !== 2 || format.readUInt16LE(14) !== 16) throw new Error('Expected stereo 16-bit PCM');
const rate = format.readUInt32LE(4);
const frames = Math.floor(data.length / 4);
const result = Buffer.alloc(44 + frames * 2);
result.write('RIFF', 0); result.writeUInt32LE(result.length - 8, 4); result.write('WAVEfmt ', 8);
result.writeUInt32LE(16, 16); result.writeUInt16LE(1, 20); result.writeUInt16LE(1, 22);
result.writeUInt32LE(rate, 24); result.writeUInt32LE(rate * 2, 28);
result.writeUInt16LE(2, 32); result.writeUInt16LE(16, 34);
result.write('data', 36); result.writeUInt32LE(frames * 2, 40);
for (let frame = 0; frame < frames; frame++) {
  const left = data.readInt16LE(frame * 4);
  const right = data.readInt16LE(frame * 4 + 2);
  result.writeInt16LE(Math.round((left + right) / 2), 44 + frame * 2);
}
writeFileSync(output, result);
console.log(`${output}: ${frames / rate} seconds, ${result.length} bytes`);
