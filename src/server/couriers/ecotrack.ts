/**
 * Ecotrack adapter (Packers DZ and any other Ecotrack-based courier).
 *
 * Official Ecotrack API v1 surface used here:
 *  - GET  /validate/token              test connection (api_token query param)
 *  - POST /create/order                all params in the QUERY STRING, no body
 *                                      -> { success: true, tracking }
 *  - POST /valid/order                 ?tracking=&ask_collection=1 (best effort)
 *  - GET  /get/order/label?tracking=   raw PDF bytes (bordereau)
 *  - GET  /get/orders/status           ?api_token=&trackings=&status=all (polling)
 *  - GET  /get/tracking/info           ?tracking= (activity fallback)
 *  - GET  /get/wilayas | /get/communes | /get/desks | /get/fees
 *         Packers tenant shape: fees grouped by service —
 *         { livraison: [{wilaya_id, tarif, tarif_stopdesk}, ...],
 *           pickup, echange, recouvrement, retours, poids }
 *
 * Failures come in several shapes (HTTP 422 Laravel validation bags,
 * HTTP 200 with {success:false,error,message}, plain HTTP errors) — all are
 * normalized into CourierApiError carrying the provider's exact message.
 * The API token is ONLY ever used server-side (Worker); never expose it.
 */

export const ECOTRACK_DEFAULT_BASE_URL = 'https://packers.ecotrack.dz/api/v1';

export class CourierApiError extends Error {
  status: number;
  providerCode?: string | number;
  constructor(message: string, status = 502, providerCode?: string | number) {
    super(message);
    this.name = 'CourierApiError';
    this.status = status;
    this.providerCode = providerCode;
  }
}

export interface CourierRate {
  wilayaCode: number;
  wilayaNameFr: string;
  homeFeeDzd: number | null;
  stopdeskFeeDzd: number | null;
}

export interface FeesDebugInfo {
  /** Top-level keys of the /get/fees JSON payload ('(top-level array)' for bare arrays). */
  topLevelKeys: string[];
  /** Keys of payload.data when data is an object (e.g. wilaya ids), truncated. */
  dataKeys?: string[];
  /** Truncated JSON of the first fees item (or of the whole payload). */
  sample: string;
}

export interface CourierCommune {
  wilayaCode: number;
  name: string;
  codePostal: string;
  hasStopDesk: boolean;
}

export interface CourierDesk {
  wilayaCode: number;
  /** Wilaya name reported by the desk payload — used to resolve wilayaCode when missing. */
  wilayaName: string;
  name: string;
  commune: string;
  address: string;
  phone: string;
  mapUrl: string;
  codePostal: string;
}

export interface CourierSyncData {
  rates: CourierRate[];
  communes: CourierCommune[];
  desks: CourierDesk[];
  /** Wilaya codes where a stop desk is available; null when unknown (keep fees as-is). */
  stopdeskWilayaCodes: Set<number> | null;
  communesCount: number;
  desksCount: number;
  /** Set when /get/fees yielded 0 wilayas — describe the raw payload for diagnosis. */
  feesDebug?: FeesDebugInfo;
}

export interface CreateCourierOrderInput {
  reference: string;
  nomClient: string;
  telephone: string;
  adresse: string;
  codeWilaya: number;
  commune: string;
  codePostal?: string;
  montant: number;
  produit: string;
  remarque?: string;
  stopDesk: boolean;
}

export interface CreateCourierOrderResult {
  trackingCode: string;
  /** Set when create succeeded but the follow-up validation/collection call warned. */
  warning?: string;
}

type AnyRecord = Record<string, any>;

function isPlainObject(v: unknown): v is AnyRecord {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

const ROW_CONTAINER_KEYS = ['data', 'wilayas', 'fees', 'items', 'results', 'tarifs', 'rates'];
const ROW_MARKER_KEYS = ['wilaya_id', 'code_wilaya', 'wilaya_code', 'wilaya_name', 'tarif', 'commune', 'nom', 'has_stop_desk'];

/**
 * Normalize the many Ecotrack list shapes into rows:
 *  - bare arrays: [{...}, {...}]
 *  - wrapped arrays: { success, data: [...] } (any container key, possibly nested)
 *  - object maps keyed by id: {"16": {...}, "31": {...}} (bare or under data) —
 *    the map key is injected as `_mapKey` so the wilaya code can fall back to it
 *    when rows don't repeat wilaya_id internally
 *  - a single row object returned directly
 */
function extractRows(payload: unknown): AnyRecord[] {
  if (Array.isArray(payload)) return payload.filter(isPlainObject) as AnyRecord[];
  if (!isPlainObject(payload)) return [];
  const obj = payload as AnyRecord;
  for (const key of ROW_CONTAINER_KEYS) {
    if (key in obj) {
      const rows = extractRows(obj[key]);
      if (rows.length) return rows;
    }
  }
  if (ROW_MARKER_KEYS.some((k) => k in obj)) return [obj];
  const entries = Object.entries(obj).filter(([, v]) => isPlainObject(v));
  if (entries.length) {
    return entries.map(([k, v]) => ({ ...(v as AnyRecord), _mapKey: k }));
  }
  return [];
}

function mapKeyNumber(row: AnyRecord): number | null {
  const k = row?._mapKey;
  if (k === undefined || k === null) return null;
  const n = Number(String(k).replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}

const WILAYA_CODE_KEYS = ['wilaya_id', 'code_wilaya', 'wilaya_code', 'id', 'code'];

/**
 * Extract fee rows from a /get/fees payload.
 * Primary: the service-grouped shape returned by the Packers tenant —
 *   { livraison: [{wilaya_id, tarif, tarif_stopdesk}], pickup, echange,
 *     recouvrement, retours, poids }
 * Only the delivery service (`livraison`, fallback `delivery`) carries the
 * home/stop-desk prices we sync; other services are ignored. A payload that
 * itself has wilaya-code keys is a single row, not a group. Falls back to
 * the generic extractRows() shapes (bare/wrapped arrays, id-keyed maps).
 */
function extractFeeRows(payload: unknown): AnyRecord[] {
  const fromServices = (obj: AnyRecord): AnyRecord[] | null => {
    if (WILAYA_CODE_KEYS.some((k) => k in obj)) return null;
    for (const key of ['livraison', 'delivery']) {
      const v = obj[key];
      if (Array.isArray(v)) {
        const rows = v.filter(isPlainObject) as AnyRecord[];
        if (rows.length) return rows;
      } else if (isPlainObject(v)) {
        const rows = extractRows(v);
        if (rows.length) return rows;
      }
    }
    return null;
  };
  if (isPlainObject(payload)) {
    const direct = fromServices(payload);
    if (direct) return direct;
    const data = (payload as AnyRecord).data;
    if (isPlainObject(data)) {
      const nested = fromServices(data);
      if (nested) return nested;
    }
  }
  return extractRows(payload);
}

/** Describe a raw /get/fees payload (top-level keys + a 1-item sample) for diagnostics. */
function describeFeesPayload(payload: unknown): FeesDebugInfo {
  const truncate = (s: string) => (s.length > 600 ? `${s.slice(0, 600)}…` : s);
  if (Array.isArray(payload)) {
    return {
      topLevelKeys: ['(top-level array)'],
      sample: payload.length ? truncate(JSON.stringify(payload[0]) ?? '') : '(empty array)',
    };
  }
  if (isPlainObject(payload)) {
    const obj = payload as AnyRecord;
    const data = obj.data;
    let first: unknown;
    if (Array.isArray(data)) first = data[0];
    else if (isPlainObject(data)) first = Object.values(data)[0];
    else first = extractFeeRows(payload)[0] ?? payload;
    return {
      topLevelKeys: Object.keys(obj),
      dataKeys: isPlainObject(data) ? Object.keys(data).slice(0, 12) : undefined,
      sample: truncate(JSON.stringify(first) ?? String(first ?? '')),
    };
  }
  return { topLevelKeys: [], sample: truncate(String(payload ?? '')) };
}

function firstString(obj: AnyRecord, keys: string[]): string {
  for (const k of keys) {
    const v = obj?.[k];
    if (v !== undefined && v !== null && String(v) !== '') return String(v);
  }
  return '';
}

function firstNumber(obj: AnyRecord, keys: string[]): number | null {
  for (const k of keys) {
    const v = obj?.[k];
    if (v === undefined || v === null || typeof v === 'boolean' || typeof v === 'object') continue;
    // Numeric strings may arrive as "600", "1 200" or "600 DA" — keep digits only
    const cleaned = typeof v === 'string' ? v.replace(/[^0-9.\-]/g, '') : v;
    if (cleaned === '') continue;
    const n = Number(cleaned);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

const HOME_FEE_KEYS = ['tarif', 'tarif_home', 'tarif_domicile', 'tarif_livraison', 'home_fee', 'homeFee', 'home_tarif', 'prix_domicile', 'prix_livraison', 'prix', 'domicile', 'home', 'livraison_home'];
const DESK_FEE_KEYS = ['tarif_stopdesk', 'tarif_stop_desk', 'tarif_bureau', 'stopdesk_tarif', 'stopdesk_fee', 'stopdeskFee', 'prix_stopdesk', 'prix_bureau', 'bureau', 'stopdesk', 'stop_desk', 'desk', 'office'];

/** Extract the provider's exact human-readable error message from any payload shape. */
function providerErrorMessage(payload: unknown, httpStatus: number): { message: string; code?: string | number } {
  if (payload && typeof payload === 'object') {
    const obj = payload as AnyRecord;
    const parts: string[] = [];
    if (obj.errors && typeof obj.errors === 'object') {
      for (const [field, msgs] of Object.entries(obj.errors as AnyRecord)) {
        const list = Array.isArray(msgs) ? msgs : [msgs];
        for (const m of list) parts.push(`${field}: ${String(m)}`);
      }
    }
    const message = firstString(obj, ['message', 'error_message', 'detail', 'error']);
    if (parts.length) return { message: `${message ? `${message} — ` : ''}${parts.join(' • ')}`, code: obj.error };
    if (message) return { message, code: obj.error };
  }
  return { message: `Ecotrack HTTP ${httpStatus}` };
}

export class EcotrackClient {
  readonly baseUrl: string;
  private readonly token: string | null;
  private feesDebugInfo: FeesDebugInfo | null = null;

  constructor(baseUrl: string, token: string | null) {
    this.baseUrl = (baseUrl || ECOTRACK_DEFAULT_BASE_URL).replace(/\/+$/, '');
    this.token = token && token.trim() ? token.trim() : null;
  }

  private requireToken(): string {
    if (!this.token) {
      throw new CourierApiError(
        'Aucun token Packers configuré — définissez le secret PACKERS_API_TOKEN ou enregistrez un token dans Admin → Livraison.',
        400,
      );
    }
    return this.token;
  }

  private async requestJson(path: string, init: RequestInit & { query?: URLSearchParams } = {}): Promise<{ status: number; payload: unknown }> {
    const token = this.requireToken();
    const url = new URL(`${this.baseUrl}${path}`);
    init.query?.forEach((v, k) => url.searchParams.set(k, v));
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    let res: Response;
    try {
      res = await fetch(url.toString(), {
        ...init,
        signal: ctrl.signal,
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
          ...(init.headers || {}),
        },
      });
    } catch (e) {
      clearTimeout(timer);
      throw new CourierApiError(
        `Packers DZ injoignable (${e instanceof Error ? e.message : 'network error'})`,
        502,
      );
    }
    clearTimeout(timer);
    const text = await res.text();
    let payload: unknown = null;
    try { payload = text ? JSON.parse(text) : null; } catch { payload = text; }
    // Business failures often arrive as HTTP 200 with success:false
    if (payload && typeof payload === 'object' && (payload as AnyRecord).success === false) {
      const { message, code } = providerErrorMessage(payload, res.status);
      throw new CourierApiError(message, res.status >= 400 ? res.status : 422, code);
    }
    if (!res.ok) {
      const { message, code } = providerErrorMessage(payload, res.status);
      throw new CourierApiError(message, res.status, code);
    }
    return { status: res.status, payload };
  }

  /** GET /validate/token — also sends api_token as a query param per the Ecotrack spec. */
  async testConnection(): Promise<{ ok: true; message: string }> {
    const token = this.requireToken();
    const query = new URLSearchParams({ api_token: token });
    const { payload } = await this.requestJson('/validate/token', { method: 'GET', query });
    const obj = (payload || {}) as AnyRecord;
    const message = firstString(obj, ['message']) || 'VALID_TOKEN';
    if (obj.success === false || /invalid|not_allowed|expired/i.test(message)) {
      throw new CourierApiError(message || 'Invalid or expired API credentials', 401);
    }
    return { ok: true, message: `Connexion Packers DZ OK (${message})` };
  }

  async getWilayas(): Promise<Map<number, string>> {
    const { payload } = await this.requestJson('/get/wilayas', { method: 'GET' });
    const map = new Map<number, string>();
    for (const row of extractRows(payload)) {
      const nested = isPlainObject(row.wilaya) ? (row.wilaya as AnyRecord) : null;
      const code =
        firstNumber(row, ['wilaya_id', 'code_wilaya', 'wilaya_code', 'id', 'code']) ??
        (nested ? firstNumber(nested, ['wilaya_id', 'code_wilaya', 'code', 'id']) : null) ??
        mapKeyNumber(row);
      if (code) {
        map.set(
          code,
          firstString(row, ['wilaya_name', 'nom', 'name', 'wilaya_name_fr']) ||
            (nested ? firstString(nested, ['wilaya_name', 'nom', 'name']) : '') ||
            (typeof row.wilaya === 'string' ? String(row.wilaya) : ''),
        );
      }
    }
    return map;
  }

  async getFees(): Promise<CourierRate[]> {
    const { payload } = await this.requestJson('/get/fees', { method: 'GET' });
    const rows = extractFeeRows(payload);
    this.feesDebugInfo = describeFeesPayload(payload);
    const rates: CourierRate[] = [];
    for (const row of rows) {
      const nestedWilaya = isPlainObject(row.wilaya) ? (row.wilaya as AnyRecord) : null;
      const wilayaCode =
        firstNumber(row, ['wilaya_id', 'code_wilaya', 'wilaya_code', 'id', 'code']) ??
        (nestedWilaya ? firstNumber(nestedWilaya, ['wilaya_id', 'code_wilaya', 'code', 'id']) : null) ??
        mapKeyNumber(row);
      if (!wilayaCode || !Number.isFinite(wilayaCode)) continue;
      // Fee containers in priority order: the row itself (top-level tarif/tarif_stopdesk),
      // then nested service objects (livraison is the delivery service).
      const containers: AnyRecord[] = [row];
      for (const k of ['livraison', 'delivery', 'tarifs', 'prices', 'fees', 'tarif', 'tarification']) {
        if (isPlainObject(row[k])) containers.push(row[k] as AnyRecord);
      }
      const pick = (keys: string[]): number | null => {
        for (const c of containers) {
          const v = firstNumber(c, keys);
          if (v !== null) return v;
        }
        return null;
      };
      rates.push({
        wilayaCode,
        wilayaNameFr:
          firstString(row, ['wilaya_name', 'nom', 'name', 'wilaya_name_fr']) ||
          (nestedWilaya ? firstString(nestedWilaya, ['wilaya_name', 'nom', 'name']) : '') ||
          (typeof row.wilaya === 'string' ? String(row.wilaya) : ''),
        homeFeeDzd: pick(HOME_FEE_KEYS),
        stopdeskFeeDzd: pick(DESK_FEE_KEYS),
      });
    }
    return rates;
  }

  async getCommunes(): Promise<CourierCommune[]> {
    const { payload } = await this.requestJson('/get/communes', { method: 'GET' });
    const communes: CourierCommune[] = [];
    for (const row of extractRows(payload)) {
      const wilayaCode = firstNumber(row, ['wilaya_id', 'code_wilaya', 'wilaya_code', 'code']);
      const name = firstString(row, ['nom', 'name', 'commune']);
      if (!wilayaCode || !name) continue;
      communes.push({
        wilayaCode,
        name,
        codePostal: firstString(row, ['code_postal', 'codePostal']),
        hasStopDesk:
          row.has_stop_desk === 1 || row.has_stop_desk === true || row.has_stop_desk === '1' ||
          row.has_stopdesk === 1 || row.has_stopdesk === true ||
          row.stop_desk === 1 || row.stop_desk === true,
      });
    }
    return communes;
  }

  async getDesks(): Promise<CourierDesk[]> {
    const { payload } = await this.requestJson('/get/desks', { method: 'GET' });
    const obj = (payload || {}) as AnyRecord;
    const raw: AnyRecord[] = [];
    if (Array.isArray(obj.other_desks)) raw.push(...(obj.other_desks as AnyRecord[]));
    if (isPlainObject(obj.my_desk)) raw.push(obj.my_desk as AnyRecord);
    if (!raw.length) raw.push(...extractRows(payload));

    const desks: CourierDesk[] = [];
    for (const d of raw) {
      if (!isPlainObject(d)) continue;
      const loc = isPlainObject(d.location) ? (d.location as AnyRecord) : {};
      const wilayaObj = isPlainObject(d.wilaya) ? (d.wilaya as AnyRecord) : null;
      const name = firstString(d, ['hub_name', 'name', 'nom']) || firstString(loc, ['commune', 'name', 'nom']);
      const commune = firstString(d, ['commune']) || firstString(loc, ['commune']);
      if (!name && !commune) continue;
      const wilayaName =
        firstString(d, ['wilaya_name']) ||
        (typeof d.wilaya === 'string' ? String(d.wilaya) : '') ||
        (wilayaObj ? firstString(wilayaObj, ['wilaya_name', 'name', 'nom']) : '') ||
        (typeof loc.wilaya === 'string' ? String(loc.wilaya) : '');
      desks.push({
        wilayaCode:
          firstNumber(d, ['code_wilaya', 'wilaya_id', 'wilaya_code', 'code']) ??
          (wilayaObj ? firstNumber(wilayaObj, ['code_wilaya', 'wilaya_id', 'code']) : null) ??
          firstNumber(loc, ['code_wilaya', 'wilaya_id', 'code']) ?? 0,
        wilayaName,
        name: name || commune,
        commune,
        address: firstString(d, ['adresse', 'address']) || firstString(loc, ['adresse', 'address']),
        phone: firstString(d, ['phone', 'telephone', 'tel']) || firstString(loc, ['phone', 'telephone', 'tel']),
        mapUrl: firstString(d, ['map', 'map_url', 'maps_url']) || firstString(loc, ['map', 'map_url', 'maps_url']),
        codePostal: firstString(d, ['code_postal']) || firstString(loc, ['code_postal']),
      });
    }
    return desks;
  }

  /** Full rate sync payload: fees (required) + wilaya names + stop-desk eligibility. */
  async syncRatesData(): Promise<CourierSyncData> {
    const [fees, wilayaNames] = await Promise.all([this.getFees(), this.getWilayas().catch(() => new Map<number, string>())]);
    const rates = fees.map((r) => ({
      ...r,
      wilayaNameFr: r.wilayaNameFr || wilayaNames.get(r.wilayaCode) || '',
    }));

    let communes: CourierCommune[] = [];
    let stopdeskWilayaCodes: Set<number> | null = null;
    try {
      communes = await this.getCommunes();
      if (communes.length) {
        const eligible = new Set<number>();
        for (const c of communes) if (c.hasStopDesk) eligible.add(c.wilayaCode);
        stopdeskWilayaCodes = eligible;
      }
    } catch { /* communes optional — eligibility unknown */ }

    let desks: CourierDesk[] = [];
    try {
      desks = await this.getDesks();
      // my_desk often reports only the wilaya NAME — resolve its code via /get/wilayas
      if (desks.some((d) => !d.wilayaCode && d.wilayaName)) {
        const byName = new Map<string, number>();
        for (const [code, name] of wilayaNames.entries()) byName.set(name.trim().toLowerCase(), code);
        for (const d of desks) {
          if (!d.wilayaCode && d.wilayaName) d.wilayaCode = byName.get(d.wilayaName.trim().toLowerCase()) ?? 0;
        }
      }
      if (desks.length) {
        stopdeskWilayaCodes = stopdeskWilayaCodes ?? new Set<number>();
        for (const d of desks) if (d.wilayaCode) stopdeskWilayaCodes.add(d.wilayaCode);
      }
    } catch { /* desks optional */ }

    return {
      rates,
      communes,
      desks,
      stopdeskWilayaCodes,
      communesCount: communes.length,
      desksCount: desks.length,
      ...(rates.length === 0 && this.feesDebugInfo ? { feesDebug: this.feesDebugInfo } : {}),
    };
  }

  /** POST /create/order — ALL parameters travel in the query string (Ecotrack spec). */
  async createOrder(input: CreateCourierOrderInput): Promise<CreateCourierOrderResult> {
    const params = new URLSearchParams({
      reference: input.reference.slice(0, 255),
      nom_client: input.nomClient.slice(0, 255),
      telephone: input.telephone,
      adresse: (input.adresse || input.commune).slice(0, 255),
      commune: input.commune.slice(0, 255),
      code_wilaya: String(input.codeWilaya),
      montant: String(input.montant),
      type: '1',
      stop_desk: input.stopDesk ? '1' : '0',
      produit: (input.produit || '').slice(0, 255),
      remarque: (input.remarque || '').slice(0, 255),
      boutique: 'Aridj Collection',
    });
    if (input.codePostal) params.set('code_postal', input.codePostal);

    const { payload } = await this.requestJson('/create/order', { method: 'POST', query: params });
    const obj = (payload || {}) as AnyRecord;
    const tracking = firstString(obj, ['tracking', 'tracking_code', 'tracking_number', 'code_suivi', 'numero_suivi', 'id']);
    if (!tracking) {
      throw new CourierApiError('Packers DZ a accepté la commande mais n\u2019a retourné aucun numéro de suivi (tracking).', 502);
    }

    // Best effort: validate + request collection so the parcel is handed over.
    // A failure here must NOT lose the tracking number.
    let warning: string | undefined;
    try {
      await this.requestJson('/valid/order', {
        method: 'POST',
        query: new URLSearchParams({ tracking, ask_collection: '1' }),
      });
    } catch (e) {
      warning = `Commande créée (${tracking}) mais la validation/ramassage a échoué : ${e instanceof Error ? e.message : 'erreur inconnue'}`;
    }
    return { trackingCode: tracking, warning };
  }

  /** GET /get/order/label?tracking= — raw PDF bytes (or a base64 payload on some tenants). */
  async fetchLabelPdf(tracking: string): Promise<{ contentType: string; body: ArrayBuffer }> {
    const token = this.requireToken();
    const url = new URL(`${this.baseUrl}/get/order/label`);
    url.searchParams.set('tracking', tracking);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    let res: Response;
    try {
      res = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/pdf, application/json' },
        signal: ctrl.signal,
      });
    } catch (e) {
      clearTimeout(timer);
      throw new CourierApiError(`Packers DZ injoignable (${e instanceof Error ? e.message : 'network error'})`, 502);
    }
    clearTimeout(timer);
    const contentType = res.headers.get('Content-Type') || '';
    if (!res.ok || contentType.includes('application/json')) {
      const text = await res.text();
      let payload: unknown = null;
      try { payload = JSON.parse(text); } catch { payload = text; }
      const b64 = payload && typeof payload === 'object'
        ? firstString(payload as AnyRecord, ['label', 'pdf', 'base64', 'bordereau'])
        : '';
      if (b64 && res.ok) {
        const binary = atob(b64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return { contentType: 'application/pdf', body: bytes.buffer };
      }
      const { message, code } = providerErrorMessage(payload, res.status);
      throw new CourierApiError(message, res.status || 502, code);
    }
    return { contentType: 'application/pdf', body: await res.arrayBuffer() };
  }

  /** Polling status: GET /get/orders/status (api_token query) with tracking/info fallback. */
  async fetchStatus(tracking: string): Promise<{ status: string; raw?: unknown }> {
    const token = this.requireToken();
    try {
      const query = new URLSearchParams({ api_token: token, trackings: tracking, status: 'all' });
      const { payload } = await this.requestJson('/get/orders/status', { method: 'GET', query });
      const obj = (payload || {}) as AnyRecord;
      const data = (obj.data || obj) as AnyRecord;
      const entry = (data[tracking] || Object.values(data)[0] || {}) as AnyRecord;
      const status = firstString(entry, ['status', 'current_status', 'statut']);
      if (status) return { status, raw: entry };
      const activity = Array.isArray(entry.activity) ? (entry.activity as AnyRecord[]) : [];
      const last = activity.length ? activity[activity.length - 1] : null;
      const lastStatus = last ? firstString(last, ['status', 'label', 'libelle']) : '';
      if (lastStatus) return { status: lastStatus, raw: entry };
      throw new CourierApiError(`Statut introuvable pour ${tracking}`, 404);
    } catch (primaryError) {
      if (primaryError instanceof CourierApiError && primaryError.status === 401) throw primaryError;
      // Fallback: tracking info activity history
      const { payload } = await this.requestJson('/get/tracking/info', {
        method: 'GET',
        query: new URLSearchParams({ tracking }),
      });
      const obj = (payload || {}) as AnyRecord;
      const activity = Array.isArray(obj.activity) ? (obj.activity as AnyRecord[]) : [];
      const last = activity.length ? activity[activity.length - 1] : null;
      const status = (last && firstString(last, ['status', 'label', 'libelle']))
        || firstString(obj, ['status', 'current_status']);
      if (!status) {
        throw primaryError instanceof CourierApiError
          ? primaryError
          : new CourierApiError(`Statut introuvable pour ${tracking}`, 404);
      }
      return { status, raw: obj };
    }
  }
}

export function createEcotrackClient(opts: { baseUrl?: string; token: string | null }): EcotrackClient {
  return new EcotrackClient(opts.baseUrl || ECOTRACK_DEFAULT_BASE_URL, opts.token);
}
