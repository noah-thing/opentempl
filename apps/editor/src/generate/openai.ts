import { LOOK_FORMATS, type LookFormat } from './looks';
import { generateWithOpenRouter, OPENROUTER_DEFAULT } from './openrouter';

// Makes pictures with the user's own key, at OpenAI or at OpenRouter. Keys are kept in
// this browser's local storage (or the desktop app's) and each is only ever sent to the
// service it belongs to. Nothing goes through an OpenTempl server; there isn't one.

const KEY = 'tavla.openai'; // legacy name kept on purpose so saved keys keep working

export type Provider = 'openai' | 'openrouter';
export interface AiSettings {
  provider: Provider;
  key: string; // OpenAI's
  model: string;
  openrouter: { key: string; model: string };
  quality: 'low' | 'medium' | 'high' | 'auto';
}

export const MODELS: { id: string; label: string }[] = [
  { id: 'gpt-image-2.6-sunburst', label: 'GPT Image 2.6 (best)' },
  { id: 'gpt-image-2.6-flare', label: 'GPT Image 2.6 Flare (fastest)' },
  { id: 'gpt-image-2.5-sunburst', label: 'GPT Image 2.5' },
  { id: 'gpt-image-2.5-flare', label: 'GPT Image 2.5 Flare' },
  { id: 'gpt-image-2', label: 'GPT Image 2' },
];

export function getSettings(): AiSettings {
  let s: Partial<AiSettings> = {};
  try {
    s = JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    /* start over with the defaults */
  }
  return {
    provider: s.provider === 'openrouter' ? 'openrouter' : 'openai',
    key: s.key ?? '',
    // A saved model that OpenAI has since shut down falls back to the current one.
    model: MODELS.some((m) => m.id === s.model) ? s.model! : MODELS[0].id,
    openrouter: { key: s.openrouter?.key ?? '', model: s.openrouter?.model ?? OPENROUTER_DEFAULT },
    quality: s.quality ?? 'high',
  };
}

export const PROVIDER_NAME: Record<Provider, string> = { openai: 'OpenAI', openrouter: 'OpenRouter' };

const listeners = new Set<() => void>();
export function saveSettings(s: AiSettings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode: the key lives only for this session */
  }
  listeners.forEach((l) => l());
}
export function onSettingsChange(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

// Whether the chosen service can make pictures.
export const hasKey = () => {
  const s = getSettings();
  return !!(s.provider === 'openrouter' ? s.openrouter.key : s.key);
};

// Repainting part of a picture needs a mask, which only OpenAI's own API takes. Without it
// Magic layers fills the gaps on this computer.
export const canRepaint = () => {
  const s = getSettings();
  return s.provider === 'openai' && !!s.key;
};

export async function toDataUrl(src: string | Blob): Promise<string> {
  const blob = typeof src === 'string' ? await (await fetch(src)).blob() : src;
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });
}

export function b64ToBlob(b64: string, mime = 'image/png') {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

// Browsers word a failed connection differently, but it is always a TypeError.
export const unreachable = (e: unknown): boolean => e instanceof TypeError;

const REFUSED = 'OpenAI did not accept the key. It may be wrong or expired. Check it in Generate settings.';

// When OpenAI turns a picture request away early, the browser hides the answer from the page and it
// looks like a lost connection. The model list does answer openly, so it can tell which one it was.
export async function explainSilence(key: string): Promise<string> {
  const r = await fetch('https://api.openai.com/v1/models', { headers: { authorization: `Bearer ${key}` } }).catch(() => null);
  if (!r) return 'Could not reach OpenAI. Are you online?';
  if (r.status === 401 || r.status === 403) return REFUSED;
  return 'OpenAI turned the request away without a reason. Check that your account has credit left, then try again.';
}

async function call(path: string, body: Record<string, unknown>, signal?: AbortSignal): Promise<Blob[]> {
  const s = getSettings();
  if (!s.key) throw new Error('Connect your OpenAI key first');
  const res = await fetch(`https://api.openai.com/v1/images/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${s.key}` },
    body: JSON.stringify(body),
    signal,
  }).catch(async (e) => {
    throw unreachable(e) ? new Error(await explainSilence(s.key)) : e;
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message ?? `OpenAI answered ${res.status}`;
    if (res.status === 401) throw new Error(REFUSED);
    if (/billing|quota/i.test(msg)) throw new Error('Your OpenAI account is out of credit or over its limit.');
    throw new Error(msg);
  }
  const fmt = (body.output_format as string) ?? 'png';
  return (data.data ?? []).map((d: { b64_json: string }) => b64ToBlob(d.b64_json, `image/${fmt === 'jpeg' ? 'jpeg' : fmt}`));
}

export interface GenerateRequest {
  prompt: string;
  format: LookFormat;
  images?: (string | Blob)[]; // references, in the order the prompt names them
  n?: number;
  transparent?: boolean;
  signal?: AbortSignal;
}

// Images on other sites (the Look's pins) go by URL and the service fetches them; the rest are sent as data.
export async function sendable(src: string | Blob): Promise<string> {
  const remote = typeof src === 'string' && /^https:\/\//.test(src) && !src.startsWith(location.origin);
  return remote ? src : toDataUrl(src);
}

// Generates images. With references it uses the edit endpoint, which takes up to 16 input images.
export async function generateImages(req: GenerateRequest): Promise<Blob[]> {
  const s = getSettings();
  if (s.provider === 'openrouter') return generateWithOpenRouter(req, s);
  const common: Record<string, unknown> = {
    model: s.model,
    prompt: req.prompt.slice(0, 32000),
    n: Math.max(1, Math.min(4, req.n ?? 1)),
    size: LOOK_FORMATS[req.format].api,
    quality: s.quality,
    output_format: req.transparent ? 'png' : 'jpeg',
    ...(req.transparent ? { background: 'transparent' } : { output_compression: 90 }),
  };
  if (!req.images?.length) return call('generations', common, req.signal);
  const images = await Promise.all(req.images.slice(0, 16).map(async (src) => ({ image_url: await sendable(src) })));
  return call('edits', { ...common, images }, req.signal);
}

// Repaints only the masked areas of an image (transparent pixels in the mask are repainted).
export async function inpaint(image: Blob, mask: Blob, prompt: string, signal?: AbortSignal): Promise<Blob> {
  const s = getSettings();
  const [out] = await call(
    'edits',
    {
      model: s.model,
      prompt,
      images: [{ image_url: await toDataUrl(image) }],
      mask: { image_url: await toDataUrl(mask) },
      size: 'auto',
      quality: s.quality === 'low' ? 'medium' : s.quality,
      output_format: 'png',
    },
    signal,
  );
  return out;
}

// Cuts the main subject out of a picture: the same picture back with a transparent background.
export async function cutoutSubject(image: Blob, signal?: AbortSignal): Promise<Blob> {
  const s = getSettings();
  const [out] = await call(
    'edits',
    {
      model: s.model,
      prompt:
        'Keep only the main subject of this picture, exactly as it is: same shape, position, size, colours, texture and detail. Remove everything else and make it fully transparent. Do not redraw, restyle, move or add anything.',
      images: [{ image_url: await toDataUrl(image) }],
      background: 'transparent',
      output_format: 'png',
      size: 'auto',
      quality: 'medium',
    },
    signal,
  );
  return out;
}
