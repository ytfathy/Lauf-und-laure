// Run from the checkout after exporting both 'chars' and 'skins' in Blender.
// node tools/character-preview.mjs <folder-with-glbs> <new-preview.html> [--locations] [--track]
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { strict as assert } from 'node:assert';

const [, , folder, output] = process.argv;
assert(folder && output?.endsWith('.html'), 'Expected a GLB folder and a new .html file');
const html = readFileSync('index.html', 'utf8');
const managed = /    <!-- rwm-visuals -->[\s\S]*?<!-- \/rwm-visuals -->\r?\n/;
assert(managed.test(html), 'Missing managed visual scripts');
const inline = path => 'data:' + (path.endsWith('.webp') ? 'image/webp' : 'model/gltf-binary') +
  ';base64,' + readFileSync(path, 'base64');
// Keep the preview and small GitHub build usable without sibling files.
const game = html.replace(managed, '')
  .replace(/\.\/assets\/checkpoint\/\w+\.webp/g, inline)
  .replace(/<script src="\.\/(vendor\/\w+\.js)"><\/script>/g,
    (_, path) => '<script>' + readFileSync(path, 'utf8').replace(/<\/script/gi, '<\\/script') + '</script>')
  .replace('<link rel="stylesheet" href="./vendor/baloo.css" />',
    () => '<style>' + readFileSync('vendor/baloo.css','utf8') + '</style>')
  .replace('</head>', () => '<script type="text/plain" id="third-party-notices">\n' +
    readFileSync('vendor/NOTICES.txt','utf8') + '\n</script>\n  </head>');
const script = readFileSync('visuals/character-lighting.js', 'utf8');
const start = 'window.__RWM_CHARS=';
const data = game.match(/window\.__RWM_CHARS=\{\}; window\.rwmLooks=(\{[^<]+?\})/);
assert(data && game.includes('id="rwm-world"') && game.includes('</body>'), 'Game hooks changed');
const looks = JSON.parse(data[1]);
const bones = ['armL','armR','body','foreL','foreR','head','legL','legR','shinL','shinR','torso'];
for (const id of Object.keys(looks)) {
  const glb = readFileSync(join(folder, id + '.glb'));
  assert.equal(glb.toString('ascii',0,4), 'glTF');
  assert.equal(glb.readUInt32LE(8), glb.length);
  const model = JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
  assert.deepEqual(model.nodes.map(n => n.name).sort(), bones, id + ' rig changed');
  for (const mesh of model.meshes) {
    for (const part of mesh.primitives) {
      assert(part.extensions?.KHR_draco_mesh_compression, id + ' missing Draco');
      assert.equal(model.accessors[part.attributes.COLOR_0].type, 'VEC4');
    }
  }
  looks[id] = glb.toString('base64');
}
let blocks = '<script id="rwm-character-lighting">\n' + script + '\n</script>\n';
const stages = [];
if (process.argv.includes('--locations')) stages.push('skyline', 'locations');
if (process.argv.includes('--track')) stages.push('chasers', 'track-models', 'track-renderer');
for (const id of stages) {
  blocks += '<script id="rwm-' + id + '">\n' + readFileSync('visuals/' + id + '.js', 'utf8') + '\n</script>\n';
}
if (process.argv.includes('--track')) {
  blocks += '<style id="rwm-run-meter">\n' + readFileSync('visuals/run-meter.css', 'utf8') + '\n</style>\n';
}
const gate = readFileSync('visuals/checkpoint.js','utf8').replace('./assets/checkpoint/gate.glb', inline);
blocks += '<script>\n' + gate + '\n</script>\n<style>\n' + readFileSync('visuals/checkpoint.css','utf8') + '\n</style>\n';
blocks += '<script>\n' + readFileSync('visuals/finish.js','utf8') + '\n</script>\n<style>\n' + readFileSync('visuals/finish.css','utf8') + '\n</style>\n';
const preview = game.replace(data[0], () => start + JSON.stringify(looks))
  .replace('</body>', () => blocks + '  </body>');
writeFileSync(output, preview, {flag:'wx'});
console.log('Generated', output, Buffer.byteLength(preview), 'bytes');
