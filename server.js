'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const { computeRunway, TOOL_ID, VERSION, FORMULA_ID } = require('./compute');

/**
 * Default 8790. On Grok/sand boxes, 8790 is the egress WS front and the
 * HTTP app must bind SAND_EGRESS_TUNNEL_PROXY_ADDR (usually 127.0.0.1:8791).
 */
function resolveListen() {
  if (process.env.PORT) {
    return {
      port: Number(process.env.PORT),
      host: process.env.HOST || '127.0.0.1',
    };
  }
  const proxy = process.env.SAND_EGRESS_TUNNEL_PROXY_ADDR;
  if (proxy && process.env.SAND_EGRESS_TUNNEL_ENABLED === '1') {
    const [host, portStr] = proxy.split(':');
    const port = Number(portStr);
    if (host && Number.isFinite(port)) {
      return { port, host };
    }
  }
  return { port: 8790, host: process.env.HOST || '127.0.0.1' };
}

const { port: PORT, host: HOST } = resolveListen();
const ROOT = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
};

function sendJson(res, status, body) {
  const payload = JSON.stringify(body, null, 2);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
  });
  res.end(payload);
}

function errorEnvelope(code, message, hint) {
  const e = { ok: false, code, message };
  if (hint) e.hint = hint;
  return e;
}

function parseQueryInputs(searchParams) {
  const raw = {};
  for (const [k, v] of searchParams.entries()) {
    if (v === '') continue;
    const n = Number(v);
    raw[k] = Number.isFinite(n) && String(n) === v.trim() ? n : v;
  }
  return raw;
}

function handleCompute(raw, res) {
  try {
    const out = computeRunway(raw);
    sendJson(res, 200, out);
  } catch (err) {
    const code = err.code || 'COMPUTE_ERROR';
    const status = code === 'INVALID_INPUT' ? 400 : 500;
    sendJson(
      res,
      status,
      errorEnvelope(code, err.message, err.hint || undefined)
    );
  }
}

function serveStatic(reqPath, res) {
  let rel = reqPath === '/' ? '/index.html' : reqPath;
  rel = path.normalize(rel).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(ROOT, rel);
  if (!filePath.startsWith(ROOT)) {
    sendJson(res, 403, errorEnvelope('FORBIDDEN', 'Path not allowed'));
    return;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      sendJson(
        res,
        404,
        errorEnvelope('NOT_FOUND', `No file at ${reqPath}`, 'Try /, /agents.json, /schemas/input.json, POST /compute')
      );
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  if (url.pathname === '/health') {
    sendJson(res, 200, {
      ok: true,
      tool: TOOL_ID,
      version: VERSION,
      formula_id: FORMULA_ID,
    });
    return;
  }

  if (url.pathname === '/compute') {
    if (req.method === 'GET') {
      const raw = parseQueryInputs(url.searchParams);
      handleCompute(raw, res);
      return;
    }
    if (req.method === 'POST') {
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        const body = Buffer.concat(chunks).toString('utf8');
        if (!body.trim()) {
          sendJson(
            res,
            400,
            errorEnvelope(
              'INVALID_INPUT',
              'Empty POST body',
              'POST a JSON object, e.g. {"rent":1000,"emergency_fund":12000}'
            )
          );
          return;
        }
        let raw;
        try {
          raw = JSON.parse(body);
        } catch {
          sendJson(
            res,
            400,
            errorEnvelope('INVALID_JSON', 'Body is not valid JSON', 'Check Content-Type and JSON syntax')
          );
          return;
        }
        handleCompute(raw, res);
      });
      return;
    }
    sendJson(res, 405, errorEnvelope('METHOD_NOT_ALLOWED', 'Use GET or POST on /compute'));
    return;
  }

  if (req.method === 'GET') {
    serveStatic(url.pathname, res);
    return;
  }

  sendJson(res, 404, errorEnvelope('NOT_FOUND', `Unknown route ${req.method} ${url.pathname}`));
});

server.listen(PORT, HOST, () => {
  console.log(`startup-runway listening on http://${HOST}:${PORT}`);
  console.log(`  POST/GET /compute  |  GET /agents.json  |  GET /health`);
  if (process.env.SAND_EGRESS_TUNNEL_WS_PORT) {
    console.log(
      `  note: sand egress WS front is :${process.env.SAND_EGRESS_TUNNEL_WS_PORT} → proxy ${process.env.SAND_EGRESS_TUNNEL_PROXY_ADDR || HOST + ':' + PORT}`
    );
  }
});
