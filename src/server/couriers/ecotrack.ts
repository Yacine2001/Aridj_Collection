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

export interface CourierSyncData {
  rates: CourierRate[];
  /** Wilaya codes where a stop desk is available; null when unknown (keep fees as-is). */
  stopdeskWilayaCodes: Set<number> | null;
  communesCount: number;
  desksCount: number;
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

function extractArray(payload: unknown): AnyRecord[] {
  if (Array.isArray(payload)) return payload as AnyRecord[];
  if (payload && typeof payload === 'object') {
    const obj = payload as AnyRecord;
    for (const key of ['data', 'wilayas', 'items', 'results', 'fees']) {
      if (Array.isArray(obj[key])) return obj[key] as AnyRecord[];
    }
    // Numeric-keyed objects (Ecotrack communes come back as {"0": {...}, "1": {...}})
    const values = Object.values(obj).filter((v) => v && typeof v === 'object') as AnyRecord[];
    if (values.length && values.every((v) => !Array.isArray(v))) return values;
  }
  return [];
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
    if (v !== undefined && v !== null && v !== '') {
      const n = Number(v);
      if (Number.isFinite(n)) return n;
    }
  }
  return null;
}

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
    for (const row of extractArray(payload)) {
      const code = firstNumber(row, ['wilaya_id', 'code_wilaya', 'wilaya_code', 'id', 'code']);
      if (code) map.set(code, firstString(row, ['wilaya_name', 'nom', 'name', 'wilaya_name_fr']));
    }
    return map;
  }

  async getFees(): Promise<CourierRate[]> {
    const { payload } = await this.requestJson('/get/fees', { method: 'GET' });
    return extractArray(payload).map((row) => {
      const livraison = (row.livraison || row.delivery || {}) as AnyRecord;
      const tarif = (row.tarif || row.prices || {}) as AnyRecord;
      return {
        wilayaCode: firstNumber(row, ['wilaya_id', 'code_wilaya', 'wilaya_code', 'id']) ?? 0,
        wilayaNameFr: firstString(row, ['wilaya_name', 'nom', 'name']),
        homeFeeDzd: firstNumber(livraison, ['tarif', 'tarif_home', 'home_fee', 'prix'])
          ?? firstNumber(tarif, ['domicile', 'home'])
          ?? firstNumber(row, ['tarif_domicile', 'home_fee', 'homeFee', 'prix_domicile']),
        stopdeskFeeDzd:
          firstNumber(livraison, ['tarif_stopdesk', 'tarif_stop_desk', 'stopdesk_fee', 'stopdesk'])
          ?? firstNumber(tarif, ['stopdesk', 'stop_desk', 'bureau'])
          ?? firstNumber(row, ['tarif_stopdesk', 'stopdesk_fee', 'stopdeskFee', 'prix_stopdesk']),
      };
    }).filter((r) => r.wilayaCode > 0);
  }

  async getCommunes(): Promise<AnyRecord[]> {
    const { payload } = await this.requestJson('/get/communes', { method: 'GET' });
    return extractArray(payload);
  }

  async getDesks(): Promise<AnyRecord[]> {
    const { payload } = await this.requestJson('/get/desks', { method: 'GET' });
    const obj = (payload || {}) as AnyRecord;
    const desks: AnyRecord[] = [];
    if (Array.isArray(obj.other_desks)) desks.push(...(obj.other_desks as AnyRecord[]));
    if (obj.my_desk && typeof obj.my_desk === 'object') desks.push(obj.my_desk as AnyRecord);
    if (!desks.length) desks.push(...extractArray(payload));
    return desks;
  }

  /** Full rate sync payload: fees (required) + wilaya names + stop-desk eligibility. */
  async syncRatesData(): Promise<CourierSyncData> {
    const [fees, wilayaNames] = await Promise.all([this.getFees(), this.getWilayas().catch(() => new Map<number, string>())]);
    const rates = fees.map((r) => ({
      ...r,
      wilayaNameFr: r.wilayaNameFr || wilayaNames.get(r.wilayaCode) || '',
    }));

    let stopdeskWilayaCodes: Set<number> | null = null;
    let communesCount = 0;
    try {
      const communes = await this.getCommunes();
      communesCount = communes.length;
      const eligible = new Set<number>();
      for (const c of communes) {
        const hasDesk = c.has_stop_desk === 1 || c.has_stop_desk === true || c.has_stopdesk === 1 || c.stop_desk === 1;
        const code = firstNumber(c, ['wilaya_id', 'code_wilaya', 'code']);
        if (hasDesk && code) eligible.add(code);
      }
      if (communes.length) stopdeskWilayaCodes = eligible;
    } catch { /* communes optional — eligibility unknown */ }

    let desksCount = 0;
    try {
      const desks = await this.getDesks();
      desksCount = desks.length;
      if (desks.length) {
        stopdeskWilayaCodes = stopdeskWilayaCodes ?? new Set<number>();
        for (const d of desks) {
          const code = firstNumber(d, ['code_wilaya', 'wilaya_id', 'code']);
          const loc = (d.location || {}) as AnyRecord;
          const locCode = firstNumber(loc, ['code_wilaya', 'wilaya_id']) ?? code;
          if (locCode) stopdeskWilayaCodes.add(locCode);
        }
      }
    } catch { /* desks optional */ }

    return { rates, stopdeskWilayaCodes, communesCount, desksCount };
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
