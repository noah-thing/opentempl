import { LOOK_FORMATS, type LookFormat } from './looks';
import { b64ToBlob, sendable, type AiSettings, type GenerateRequest } from './openai';

// OpenRouter puts image models from many companies behind one key. Models differ in the
// shapes, sizes and number of pictures they take, so each request is fitted to the model.

const API = 'https://openrouter.ai/api/v1';
export const OPENROUTER_DEFAULT = 'openai/gpt-image-2.6-sunburst';
// A Look sends its sample and up to two style pictures, so a model has to take three.
const MIN_REFERENCES = 3;

type Param = { values?: string[]; min?: number; max?: number };
export interface RouterModel {
  id: string;
  name: string;
  supported_parameters: Partial<Record<'aspect_ratio' | 'resolution' | 'quality' | 'output_format' | 'output_compression' | 'n' | 'input_references', Param>>;
}

export function usable(m: RouterModel) {
  const p = m.supported_parameters ?? {};
  const formats = p.output_format?.values;
  return !!p.aspect_ratio?.values?.length && (p.input_references?.max ?? 0) >= MIN_REFERENCES && !p.input_references?.min && (!formats || formats.some((f) => f !== 'svg'));
}

let modelsP: Promise<RouterModel[]> | null = null;
export function listRouterModels(): Promise<RouterModel[]> {
  modelsP ??= fetch(`${API}/images/models`)
    .then(async (r) => {
      if (!r.ok) throw new Error(`OpenRouter answered ${r.status}`);
      return (((await r.json()).data ?? []) as RouterModel[]).filter(usable);
    })
    .catch((e) => {
      modelsP = null;
      throw e;
    });
  return modelsP;
}

const ratio = (s: string) => {
  const [a, b] = s.split(':').map(Number);
  return a > 0 && b > 0 ? a / b : NaN;
};

// The shape closest to the page, judged the same way for tall and wide.
export function closestRatio(values: string[], f: LookFormat) {
  const want = LOOK_FORMATS[f].width / LOOK_FORMATS[f].height;
  const off = (v: string) => Math.abs(Math.log(ratio(v) / want));
  return values.filter((v) => !Number.isNaN(ratio(v))).sort((a, b) => off(a) - off(b))[0];
}

export function routerBody(m: RouterModel, prompt: string, f: LookFormat, quality: AiSettings['quality'], references: string[]): Record<string, unknown> {
  const p = m.supported_parameters;
  const body: Record<string, unknown> = { model: m.id, prompt, aspect_ratio: closestRatio(p.aspect_ratio?.values ?? [], f) };
  const sizes = quality === 'low' ? ['1K', '1.5K', '2K'] : ['2K', '1.5K', '1K'];
  const resolution = sizes.find((s) => p.resolution?.values?.includes(s));
  if (resolution) body.resolution = resolution;
  if (p.quality?.values?.includes(quality)) body.quality = quality;
  if (p.output_format?.values?.includes('jpeg')) {
    body.output_format = 'jpeg';
    if (p.output_compression) body.output_compression = 90;
  }
  if (references.length) body.input_references = references.map((url) => ({ type: 'image_url', image_url: { url } }));
  return body;
}

function explain(status: number, message?: string) {
  if (status === 401) return 'OpenRouter did not accept the key. Check it in Generate settings.';
  if (status === 402) return 'Your OpenRouter account is out of credit.';
  if (status === 429) return 'OpenRouter is busy or your limit is reached. Wait a moment and try again.';
  return message ?? `OpenRouter answered ${status}`;
}

export async function checkRouterKey(key: string) {
  const r = await fetch(`${API}/key`, { headers: { authorization: `Bearer ${key}` } });
  if (!r.ok) throw new Error(explain(r.status));
}

export async function generateWithOpenRouter(req: GenerateRequest, s: AiSettings): Promise<Blob[]> {
  if (!s.openrouter.key) throw new Error('Connect your OpenRouter key first');
  const model = (await listRouterModels()).find((m) => m.id === s.openrouter.model);
  if (!model) throw new Error('OpenRouter no longer offers the model you picked. Choose another one in Generate settings.');
  const images = req.images ?? [];
  const most = model.supported_parameters.input_references?.max ?? 0;
  if (images.length > most) throw new Error(`${model.name} takes ${most} pictures at most and this brief has ${images.length}. Remove a few, or choose another model.`);
  const references = await Promise.all(images.map(sendable));
  const body = routerBody(model, req.prompt, req.format, s.quality, references);

  const ask = async (n: number): Promise<Blob[]> => {
    const res = await fetch(`${API}/images/generations`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${s.openrouter.key}` },
      body: JSON.stringify(n > 1 ? { ...body, n } : body),
      signal: req.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(explain(res.status, data?.error?.message));
    return (data.data ?? []).map((d: { b64_json: string; media_type?: string }) => b64ToBlob(d.b64_json, d.media_type ?? 'image/png'));
  };

  const n = Math.max(1, Math.min(4, req.n ?? 1));
  if (n <= (model.supported_parameters.n?.max ?? 1)) return ask(n);
  // Most models make one picture per request. Those that worked are kept if another fails.
  const done = await Promise.allSettled(Array.from({ length: n }, () => ask(1)));
  const made = done.flatMap((d) => (d.status === 'fulfilled' ? d.value : []));
  const failed = done.find((d) => d.status === 'rejected');
  if (!made.length && failed) throw failed.reason;
  return made;
}
