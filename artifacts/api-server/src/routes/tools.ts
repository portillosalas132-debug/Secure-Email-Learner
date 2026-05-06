import { Router } from "express";
import dns from "dns/promises";
import net from "net";
import https from "https";
import http from "http";
import { execFile } from "child_process";
import { promisify } from "util";
import tls from "tls";
import {
  DnsLookupBody,
  HttpHeadersBody,
  SslCheckBody,
  WhoisLookupBody,
  PingHostBody,
  PortScanBody,
  IpGeoBody,
  TracerouteBody,
  EmailValidateBody,
} from "@workspace/api-zod";
import { getOrCreateSubscription } from "./subscription";

const execFileAsync = promisify(execFile);
const router = Router();

const COMMON_PORTS: { port: number; service: string }[] = [
  { port: 21, service: "FTP" },
  { port: 22, service: "SSH" },
  { port: 23, service: "Telnet" },
  { port: 25, service: "SMTP" },
  { port: 53, service: "DNS" },
  { port: 80, service: "HTTP" },
  { port: 110, service: "POP3" },
  { port: 143, service: "IMAP" },
  { port: 443, service: "HTTPS" },
  { port: 465, service: "SMTPS" },
  { port: 587, service: "SMTP TLS" },
  { port: 993, service: "IMAPS" },
  { port: 995, service: "POP3S" },
  { port: 3306, service: "MySQL" },
  { port: 3389, service: "RDP" },
  { port: 5432, service: "PostgreSQL" },
  { port: 6379, service: "Redis" },
  { port: 8080, service: "HTTP Alt" },
  { port: 8443, service: "HTTPS Alt" },
  { port: 27017, service: "MongoDB" },
];

async function checkPort(host: string, port: number, timeout = 2000): Promise<boolean> {
  return new Promise(resolve => {
    const socket = new net.Socket();
    socket.setTimeout(timeout);
    socket.on("connect", () => { socket.destroy(); resolve(true); });
    socket.on("timeout", () => { socket.destroy(); resolve(false); });
    socket.on("error", () => resolve(false));
    socket.connect(port, host);
  });
}

router.post("/dns", async (req, res): Promise<void> => {
  const parsed = DnsLookupBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request" }); return; }

  const { domain, recordType = "A" } = parsed.data;

  try {
    let records: string[] = [];
    switch (recordType) {
      case "A": records = await dns.resolve4(domain); break;
      case "AAAA": records = await dns.resolve6(domain); break;
      case "MX": { const r = await dns.resolveMx(domain); records = r.map(mx => `${mx.priority} ${mx.exchange}`); break; }
      case "TXT": { const r = await dns.resolveTxt(domain); records = r.map(txt => txt.join(" ")); break; }
      case "CNAME": records = await dns.resolveCname(domain); break;
      case "NS": records = await dns.resolveNs(domain); break;
      case "SOA": { const r = await dns.resolveSoa(domain); records = [`${r.nsname} ${r.hostmaster} ${r.serial} ${r.refresh} ${r.retry} ${r.expire} ${r.minttl}`]; break; }
      default: records = [];
    }
    res.json({ domain, recordType, records });
  } catch (err) {
    const error = err instanceof Error ? err.message : "DNS lookup failed";
    res.json({ domain, recordType: recordType ?? "A", records: [], error });
  }
});

router.post("/http-headers", async (req, res): Promise<void> => {
  const parsed = HttpHeadersBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request" }); return; }

  const { url } = parsed.data;
  const start = Date.now();
  const redirectChain: string[] = [];

  try {
    await new Promise<void>((resolve, reject) => {
      const makeRequest = (targetUrl: string, depth = 0): void => {
        if (depth > 5) { resolve(); return; }
        let parsedUrl: URL;
        try { parsedUrl = new URL(targetUrl); } catch { reject(new Error("Invalid URL")); return; }
        const mod = parsedUrl.protocol === "https:" ? https : http;
        const reqOpts = {
          hostname: parsedUrl.hostname,
          port: parsedUrl.port || (parsedUrl.protocol === "https:" ? 443 : 80),
          path: parsedUrl.pathname + parsedUrl.search,
          method: "HEAD",
          timeout: 8000,
        };
        const r = mod.request(reqOpts, (response) => {
          if (response.statusCode && response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
            const nextUrl = response.headers.location.startsWith("http")
              ? response.headers.location
              : `${parsedUrl.origin}${response.headers.location}`;
            redirectChain.push(nextUrl);
            makeRequest(nextUrl, depth + 1);
          } else {
            const headers: Record<string, string> = {};
            for (const [k, v] of Object.entries(response.headers)) {
              if (v) headers[k] = Array.isArray(v) ? v.join(", ") : v;
            }
            res.json({ url, statusCode: response.statusCode ?? 0, statusText: response.statusMessage ?? "", headers, redirectChain, responseTime: Date.now() - start });
            resolve();
          }
        });
        r.on("error", reject);
        r.on("timeout", () => { r.destroy(); reject(new Error("Request timeout")); });
        r.end();
      };
      makeRequest(url);
    });
  } catch (err) {
    const error = err instanceof Error ? err.message : "Request failed";
    res.json({ url, statusCode: 0, statusText: "Error", headers: {}, redirectChain, responseTime: Date.now() - start, error });
  }
});

router.post("/ssl", async (req, res): Promise<void> => {
  const parsed = SslCheckBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request" }); return; }

  const { domain } = parsed.data;

  try {
    const cert = await new Promise<tls.PeerCertificate & { valid_from: string; valid_to: string }>((resolve, reject) => {
      const socket = tls.connect({ host: domain, port: 443, servername: domain, timeout: 8000 }, () => {
        const c = socket.getPeerCertificate(true) as tls.PeerCertificate & { valid_from: string; valid_to: string };
        socket.destroy();
        if (!c || !c.subject) reject(new Error("No certificate found"));
        else resolve(c);
      });
      socket.on("error", reject);
      socket.on("timeout", () => { socket.destroy(); reject(new Error("Connection timeout")); });
    });
    const validFrom = cert.valid_from;
    const validTo = cert.valid_to;
    const expiryDate = new Date(validTo);
    const daysUntilExpiry = Math.floor((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    const issuer = cert.issuer ? Object.entries(cert.issuer).map(([k, v]) => `${k}=${v}`).join(", ") : null;
    const subject = cert.subject ? Object.entries(cert.subject).map(([k, v]) => `${k}=${v}`).join(", ") : null;
    res.json({ domain, valid: daysUntilExpiry > 0, issuer, subject, validFrom, validTo, daysUntilExpiry, protocol: "TLS" });
  } catch (err) {
    const error = err instanceof Error ? err.message : "SSL check failed";
    res.json({ domain, valid: false, error });
  }
});

router.post("/whois", async (req, res): Promise<void> => {
  const parsed = WhoisLookupBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request" }); return; }

  const { domain } = parsed.data;

  try {
    const rawData = await new Promise<string>((resolve, reject) => {
      let data = "";
      const socket = net.createConnection(43, "whois.iana.org");
      socket.setTimeout(8000);
      socket.on("connect", () => socket.write(`${domain}\r\n`));
      socket.on("data", (chunk) => { data += chunk.toString(); });
      socket.on("end", () => resolve(data));
      socket.on("error", reject);
      socket.on("timeout", () => { socket.destroy(); reject(new Error("WHOIS timeout")); });
    });

    const lines = rawData.split("\n");
    const getValue = (key: string) => {
      const line = lines.find(l => l.toLowerCase().startsWith(key.toLowerCase()));
      return line ? line.split(":").slice(1).join(":").trim() : null;
    };
    const registrar = getValue("registrar");
    const registrationDate = getValue("creation date") ?? getValue("registered");
    const expirationDate = getValue("expiry date") ?? getValue("expires");
    const nsLines = lines.filter(l => l.toLowerCase().startsWith("name server") || l.toLowerCase().startsWith("nserver"));
    const nameServers = nsLines.map(l => l.split(":").slice(1).join(":").trim()).filter(Boolean);
    const statusLines = lines.filter(l => l.toLowerCase().startsWith("status:") || l.toLowerCase().startsWith("domain status:"));
    const status = statusLines.map(l => l.split(":").slice(1).join(":").trim()).filter(Boolean);
    res.json({ domain, registrar, registrationDate, expirationDate, nameServers, status, rawData: rawData.slice(0, 3000) });
  } catch (err) {
    const error = err instanceof Error ? err.message : "WHOIS lookup failed";
    res.json({ domain, nameServers: [], status: [], error });
  }
});

router.post("/ping", async (req, res): Promise<void> => {
  const parsed = PingHostBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request" }); return; }

  const { host, count = 4 } = parsed.data;

  try {
    const { stdout } = await execFileAsync("ping", ["-c", String(count), "-W", "2", host], { timeout: 20000 });
    const rttLine = stdout.match(/rtt min\/avg\/max\/mdev = ([\d.]+)\/([\d.]+)\/([\d.]+)\/([\d.]+)/);
    const lossLine = stdout.match(/(\d+(?:\.\d+)?)% packet loss/);
    const minRtt = rttLine ? parseFloat(rttLine[1]) : null;
    const avgRtt = rttLine ? parseFloat(rttLine[2]) : null;
    const maxRtt = rttLine ? parseFloat(rttLine[3]) : null;
    const packetLoss = lossLine ? parseFloat(lossLine[1]) : null;
    res.json({ host, alive: packetLoss !== 100, avgRtt, minRtt, maxRtt, packetLoss, output: stdout });
  } catch (err) {
    const error = err instanceof Error ? err.message : "Ping failed";
    res.json({ host, alive: false, avgRtt: null, minRtt: null, maxRtt: null, packetLoss: 100, output: error, error });
  }
});

router.post("/port-scan", async (req, res): Promise<void> => {
  const userId = req.auth?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const parsed = PortScanBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request" }); return; }

  const sub = await getOrCreateSubscription(userId);
  if (sub.toolsAccess !== "full") {
    res.status(403).json({ error: "Port scanning requires a Premium subscription." });
    return;
  }

  const { host, ports } = parsed.data;
  const portsToScan = ports?.length ? ports : COMMON_PORTS.map(p => p.port);
  const limited = portsToScan.slice(0, 20);

  try {
    const results = await Promise.all(
      limited.map(async (port) => {
        const service = COMMON_PORTS.find(p => p.port === port)?.service ?? "Unknown";
        const open = await checkPort(host, port);
        return { port, service, open };
      })
    );
    res.json({ host, openPorts: results, scannedAt: new Date().toISOString() });
  } catch (err) {
    const error = err instanceof Error ? err.message : "Port scan failed";
    res.json({ host, openPorts: [], scannedAt: new Date().toISOString(), error });
  }
});

router.post("/ip-geo", async (req, res): Promise<void> => {
  const parsed = IpGeoBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request" }); return; }

  const { ip } = parsed.data;

  try {
    const response = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,countryCode,regionName,city,lat,lon,isp,org,timezone`);
    const data = await response.json() as {
      status: string; country?: string; countryCode?: string; regionName?: string;
      city?: string; lat?: number; lon?: number; isp?: string; org?: string; timezone?: string;
    };
    if (data.status !== "success") {
      res.json({ ip, error: "IP not found or private IP address" });
      return;
    }
    res.json({
      ip,
      country: data.country ?? null,
      countryCode: data.countryCode ?? null,
      region: data.regionName ?? null,
      city: data.city ?? null,
      lat: data.lat ?? null,
      lon: data.lon ?? null,
      isp: data.isp ?? null,
      org: data.org ?? null,
      timezone: data.timezone ?? null,
    });
  } catch (err) {
    const error = err instanceof Error ? err.message : "IP geolocation failed";
    res.json({ ip, error });
  }
});

router.post("/traceroute", async (req, res): Promise<void> => {
  const userId = req.auth?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const parsed = TracerouteBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request" }); return; }

  const sub = await getOrCreateSubscription(userId);
  if (sub.toolsAccess !== "full") {
    res.status(403).json({ error: "Traceroute requires a Premium subscription." });
    return;
  }

  const { host, maxHops = 15 } = parsed.data;

  try {
    const { stdout } = await execFileAsync("traceroute", ["-m", String(maxHops), "-w", "2", "-q", "1", host], { timeout: 30000 });
    const lines = stdout.split("\n").slice(1).filter(Boolean);
    const hops = lines.map((line, i) => {
      const parts = line.trim().split(/\s+/);
      const hop = parseInt(parts[0]) || i + 1;
      const ipMatch = line.match(/\(?([\d.]+)\)?/);
      const rttMatch = line.match(/([\d.]+)\s*ms/);
      return {
        hop,
        host: parts[1] !== "*" ? parts[1] : null,
        ip: ipMatch ? ipMatch[1] : null,
        rtt: rttMatch ? parseFloat(rttMatch[1]) : null,
      };
    });
    res.json({ host, hops, completed: true });
  } catch (err) {
    const error = err instanceof Error ? err.message : "Traceroute failed";
    res.json({ host, hops: [], completed: false, error });
  }
});

router.post("/email-validate", async (req, res): Promise<void> => {
  const parsed = EmailValidateBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request" }); return; }

  const { email } = parsed.data;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const format = emailRegex.test(email);

  if (!format) {
    res.json({ email, valid: false, format: false, domain: null, mxRecords: [], disposable: false });
    return;
  }

  const domain = email.split("@")[1];
  const disposableDomains = ["mailinator.com", "tempmail.com", "guerrillamail.com", "throwaway.email", "yopmail.com", "trashmail.com", "fakeinbox.com"];
  const disposable = disposableDomains.includes(domain.toLowerCase());

  try {
    const mxRecords = await dns.resolveMx(domain);
    const mxStrings = mxRecords.map(mx => `${mx.priority} ${mx.exchange}`);
    const valid = mxRecords.length > 0 && !disposable;
    res.json({ email, valid, format, domain, mxRecords: mxStrings, disposable });
  } catch {
    res.json({ email, valid: false, format, domain, mxRecords: [], disposable, error: "Domain has no MX records" });
  }
});

export default router;
