// server.js — Servidor Mock de Nexon para KartRider Drift Revival
//
// Este servidor se hace pasar por los servidores de Nexon.
// Cuando el juego intenta conectarse a api.nexon.com, sso.nexon.com, etc.,
// gracias al archivo hosts esas peticiones llegan acá.
//
// El servidor responde con datos mínimos válidos para que el juego
// crea que está autenticado y pueda pasar del login.

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

// --- Configuración ---
const HTTPS_PORT = 443;
const HTTP_PORT = 80;
const LOG_FILE = path.join(__dirname, 'server.log');

// --- Cargar certificados SSL ---
const certsDir = path.join(__dirname, 'certs');
let sslOptions;
try {
  sslOptions = {
    key: fs.readFileSync(path.join(certsDir, 'server.key')),
    cert: fs.readFileSync(path.join(certsDir, 'server.crt')),
  };
} catch (e) {
  console.error('❌ No se encontraron los certificados SSL.');
  console.error('   Ejecutá primero: npm run gen-certs');
  process.exit(1);
}

// --- Logger ---
function log(msg) {
  const timestamp = new Date().toISOString();
  const line = `[${timestamp}] ${msg}`;
  console.log(line);
  fs.appendFileSync(LOG_FILE, line + '\n');
}

// --- Handler principal ---
// Acá es donde la magia ocurre. Cada petición del juego llega acá
// y nosotros le respondemos lo que necesita para seguir adelante.
function handleRequest(req, res) {
  const host = req.headers.host || 'unknown';
  const method = req.method;
  const url = req.url;
  
  log(`${method} ${host}${url}`);
  
  // Leer body si viene (POST)
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', () => {
    if (body) {
      log(`  Body: ${body.substring(0, 500)}`);
    }
    
    // --- Respuestas por ruta ---
    
    // SSO / Login
    if (host.includes('sso.nexon.com')) {
      return respond(res, 200, {
        code: 0,
        message: 'success',
        result: {
          access_token: 'krd-reborn-fake-token-' + Date.now(),
          token_type: 'Bearer',
          expires_in: 86400,
          user_no: '1000001',
          user_name: 'KRD_Player',
        }
      });
    }
    
    // API principal
    if (host.includes('api.nexon.com') || host.includes('public.api.nexon.com')) {
      // Country detection
      if (url.includes('/toy/v2/country')) {
        return respond(res, 200, { country: 'CL', region: 'SA' });
      }
      // Time sync
      if (url.includes('/na_time_sync')) {
        return respond(res, 200, { 
          server_time: Date.now(),
          timezone: 'America/Santiago' 
        });
      }
      // GRC list
      if (url.includes('/na_grclist_query')) {
        return respond(res, 200, { grc_list: [] });
      }
      // Token validation
      if (url.includes('token') || url.includes('auth')) {
        return respond(res, 200, {
          code: 0,
          result: {
            valid: true,
            user_no: '1000001',
            nexon_sn: 'KRD-REBORN-001',
          }
        });
      }
      // Cualquier otro endpoint de API
      return respond(res, 200, { code: 0, message: 'ok', result: {} });
    }
    
    // Platform
    if (host.includes('platform.nexon.com') || host.includes('platform.nexon.co.jp')) {
      // Messenger version
      if (url.includes('version.xml')) {
        res.writeHead(200, { 'Content-Type': 'application/xml' });
        return res.end('<?xml version="1.0"?><version>1.0.0</version>');
      }
      // Config
      if (url.includes('pfrpt_config.xml')) {
        res.writeHead(200, { 'Content-Type': 'application/xml' });
        return res.end('<?xml version="1.0"?><config><enabled>false</enabled></config>');
      }
      return respond(res, 200, { code: 0, message: 'ok' });
    }
    
    // CEM API
    if (host.includes('api.cem.nexon.com') || host.includes('stage-api.cem.nexon.com')) {
      return respond(res, 200, { code: 0, message: 'ok', data: {} });
    }
    
    // Logging/Telemetría — simplemente aceptar todo sin hacer nada
    if (host.includes('livelog.nexon.com') || host.includes('config.livelog.nexon.com')) {
      // Config server del logging
      if (url.includes('config') || host.includes('config.')) {
        return respond(res, 200, {
          'default-protocol': 'http',
          'address-list': ['127.0.0.1'],
          'backup-file-limit': '10',
          'connection-timeout': '5000',
          'reloading-period': '3600',
        });
      }
      return respond(res, 200, { code: 0 });
    }
    
    // NGM (Nexon Game Manager)
    if (host.includes('ngm.nexon')) {
      return respond(res, 200, { code: 0, message: 'ok' });
    }
    
    // Notas / Notificaciones
    if (host.includes('note.nexon.com')) {
      return respond(res, 200, { notes: [] });
    }
    
    // Performance Report
    if (host.includes('pfrpt.nexon.com')) {
      return respond(res, 200, { code: 0 });
    }
    
    // API General (Main Menu, Profile, Content Lists)
    if (host.includes('api.cem.nexon.com') || host.includes('api.nexon.com')) {
      if (url.toLowerCase().includes('list')) {
        return respond(res, 200, { code: 0, message: 'ok', data: [] });
      }
      return respond(res, 200, { code: 0, message: 'ok', data: {} });
    }
    
    // KDACC (Anti-Cheat / Heartbeat)
    if (host.includes('kdacc.nexon.com')) {
      if (url.includes('/health')) {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        return res.end('OK');
      }
      return respond(res, 200, { code: 0, message: 'ok' });
    }
    
    // Cualquier otra cosa — responder OK genérico
    log(`  ⚠️ Ruta no mapeada: ${host}${url}`);
    respond(res, 200, { code: 0, message: 'ok (catch-all)' });
  });
}

function respond(res, status, data) {
  const json = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(json),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': '*',
  });
  res.end(json);
}

// --- Iniciar servidores ---
const crypto = require('crypto');

function handleWebSocketUpgrade(req, socket, head) {
  log(`🔌 Solicitud de WebSocket Upgrade a ${req.headers.host}${req.url}`);
  const key = req.headers['sec-websocket-key'];
  if (key) {
    const hash = crypto.createHash('sha1');
    hash.update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11');
    const acceptKey = hash.digest('base64');
    
    const protocol = req.headers['sec-websocket-protocol'] || 'ws';

    socket.write('HTTP/1.1 101 Switching Protocols\r\n' +
                 'Upgrade: websocket\r\n' +
                 'Connection: Upgrade\r\n' +
                 `Sec-WebSocket-Protocol: ${protocol}\r\n` +
                 'Sec-WebSocket-Accept: ' + acceptKey + '\r\n\r\n');
                 
    log(`✅ WebSocket MOCK Handshake completado exitosamente!`);
    
    // Modo Sigiloso (Éxito del Intento 7): NO MÁS TRAMAS FALSAS.
    // Si le mandamos algo al Anti-Cheat, nos patea con "Terminar conexión de red".
    // Si lo dejamos abierto y en silencio, ¡el juego se queda esperando!
    // Y gracias a eso, carga el Menú Principal (api.cem.nexon.com)
    
    socket.on('data', (d) => {
      log(`[WS DATA IN] Recibidos ${d.length} bytes del Anti-Cheat (Silenciando...).`);
    });
    
    // Evitar que el servidor Node crashee si el juego cierra la conexión (ECONNRESET)
    socket.on('error', (err) => {
      log(`⚠️ El juego cerró la conexión WS abruptamente.`);
    });
  } else {
    socket.destroy();
  }
}

// HTTPS (puerto 443) — donde llegarán la mayoría de peticiones del juego
const httpsServer = https.createServer(sslOptions, handleRequest);
httpsServer.on('upgrade', handleWebSocketUpgrade);

// Log failed TLS handshakes (e.g., game rejecting self-signed cert)
httpsServer.on('tlsClientError', (err, tlsSocket) => {
  log(`⚠️ TLS Error de cliente (${tlsSocket.remoteAddress}): ${err.message}`);
});
httpsServer.on('connection', (socket) => {
  log(`🔌 Nueva conexión desde ${socket.remoteAddress}`);
});

httpsServer.listen(HTTPS_PORT, () => {
  log(`🔒 Servidor HTTPS escuchando en puerto ${HTTPS_PORT}`);
});

// HTTP (puerto 80) y Proxy Interceptor
const net = require('net');
const httpServer = http.createServer((req, res) => {
  log(`📡 Redirigiendo petición HTTP a HTTPS: ${req.url}`);
  res.writeHead(301, { "Location": "https://" + req.headers['host'] + req.url });
  res.end();
});

// Interceptar peticiones 'CONNECT' del proxy WinHTTP
httpServer.on('connect', (req, clientSocket, head) => {
  log(`🛠️ Petición PROXY CONNECT recibida para: ${req.url}`);
  
  // Conectar con nuestro PROPIO servidor HTTPS (localhost:443)
  const serverSocket = net.connect(HTTPS_PORT, '127.0.0.1', () => {
    // Le decimos al cliente (juego) que el tunel está listo
    clientSocket.write('HTTP/1.1 200 Connection Established\r\n' +
                       'Proxy-agent: KRD-Reborn-Proxy\r\n' +
                       '\r\n');
    
    // Conectar las tuberías TCP bidireccionales
    serverSocket.write(head);
    serverSocket.pipe(clientSocket);
    clientSocket.pipe(serverSocket);
  });

  serverSocket.on('error', (err) => {
    log(`❌ Error en el tunel proxy local: ${err.message}`);
    clientSocket.end();
  });
  
  clientSocket.on('error', (err) => {
    serverSocket.end();
  });
});

httpServer.listen(HTTP_PORT, () => {
  log(`🌐 Servidor HTTP (y Proxy Interceptor) escuchando en puerto ${HTTP_PORT}`);
});

// HTTPS para WebSocket de anti-cheat o login (puerto 10207)
const wsServer = https.createServer(sslOptions, handleRequest);
wsServer.listen(10207, () => {
  log(`🔒 Servidor HTTPS (WebSocket kdacc) escuchando en puerto 10207`);
});

wsServer.on('upgrade', handleWebSocketUpgrade);

wsServer.on('tlsClientError', (err, tlsSocket) => {
  log(`⚠️ TLS Error en WS 10207 (${tlsSocket.remoteAddress}): ${err.message}`);
});
wsServer.on('connection', (socket) => {
  log(`🔌 Nueva conexión a 10207 desde ${socket.remoteAddress}`);
});

log('');
log('=== KRD Reborn - Servidor Mock de Nexon ===');
log('Listo para recibir peticiones del juego.');
log(`Log guardándose en: ${LOG_FILE}`);
log('');

// Manejo de errores
httpsServer.on('error', (e) => {
  if (e.code === 'EACCES') {
    console.error(`\n❌ Error: Los puertos ${HTTPS_PORT}/${HTTP_PORT} requieren permisos de administrador.`);
    console.error('   Ejecutá el servidor con: Clic derecho en terminal → "Ejecutar como administrador"');
  } else if (e.code === 'EADDRINUSE') {
    console.error(`\n❌ Error: El puerto ${HTTPS_PORT} ya está en uso por otro programa.`);
  } else {
    console.error('Error:', e);
  }
});
httpServer.on('error', (e) => {
  if (e.code !== 'EACCES' && e.code !== 'EADDRINUSE') console.error('Error HTTP:', e);
});
