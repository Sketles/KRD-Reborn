// gen-certs.js
// Genera un certificado SSL auto-firmado para que nuestro servidor local
// pueda responder por HTTPS (que es lo que el juego espera).
//
// El juego se conecta a dominios como api.nexon.com via HTTPS.
// Cuando redirigimos esos dominios a 127.0.0.1 via el archivo hosts,
// nuestro servidor tiene que responder con HTTPS válido.

const selfsigned = require('selfsigned');
const fs = require('fs');
const path = require('path');

// Dominios para los que el certificado es válido (ahora con wildcards)
const domains = [
  'localhost',
  '127.0.0.1',
  '*.nexon.com',
  '*.nexon.net',
  '*.nexon.co.jp',
  '*.cem.nexon.com',
  '*.livelog.nexon.com',
  'kdacc.nexon.com',
  'api.nexon.com',
  'sso.nexon.com',
  'platform.nexon.com',
];

const altNames = domains.map(d => {
  if (/^\d/.test(d)) return { type: 7, ip: d }; // IP
  return { type: 2, value: d }; // DNS
});

const attrs = [{ name: 'commonName', value: 'KRD Reborn Local Server' }];
const pems = selfsigned.generate(attrs, {
  keySize: 2048,
  days: 3650, // Válido por 10 años
  algorithm: 'sha256',
  extensions: [
    { name: 'subjectAltName', altNames },
  ],
});

const certsDir = path.join(__dirname, 'certs');
if (!fs.existsSync(certsDir)) fs.mkdirSync(certsDir);

fs.writeFileSync(path.join(certsDir, 'server.key'), pems.private);
fs.writeFileSync(path.join(certsDir, 'server.crt'), pems.cert);

console.log('✅ Certificados SSL generados en server/certs/');
console.log('   - server.key (clave privada)');
console.log('   - server.crt (certificado)');
console.log(`   Válido para: ${domains.join(', ')}`);
