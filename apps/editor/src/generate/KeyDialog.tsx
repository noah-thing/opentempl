import { useEffect, useState } from 'react';
import { Icon } from '../ui/icons';
import { getSettings, MODELS, PROVIDER_NAME, saveSettings, type AiSettings, type Provider, unreachable } from './openai';
import { checkRouterKey, listRouterModels, type RouterModel } from './openrouter';

const KEYS_PAGE: Record<Provider, { href: string; label: string; hint: string }> = {
  openai: { href: 'https://platform.openai.com/api-keys', label: 'platform.openai.com/api-keys', hint: 'sk-...' },
  openrouter: { href: 'https://openrouter.ai/settings/keys', label: 'openrouter.ai/settings/keys', hint: 'sk-or-...' },
};

// Connecting a key from OpenAI or OpenRouter. It stays on this computer and is only sent to that service.
export function KeyDialog({ onClose }: { onClose: () => void }) {
  const [s, setS] = useState<AiSettings>(getSettings());
  const [check, setCheck] = useState<string | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const router = s.provider === 'openrouter';
  const name = PROVIDER_NAME[s.provider];
  const key = router ? s.openrouter.key : s.key;
  const setKey = (k: string) => setS(router ? { ...s, openrouter: { ...s.openrouter, key: k } } : { ...s, key: k });
  const [models, setModels] = useState<RouterModel[] | null>(null);
  useEffect(() => {
    if (!router || models) return;
    let live = true;
    listRouterModels()
      .then((m) => live && setModels(m))
      .catch(() => live && setCheck('Could not load the list of models. Are you online?'));
    return () => {
      live = false;
    };
  }, [router, models]);

  async function test() {
    setCheck('Checking');
    try {
      if (router) {
        await checkRouterKey(key.trim());
        return setCheck('The key works.');
      }
      const r = await fetch('https://api.openai.com/v1/models', { headers: { authorization: `Bearer ${key.trim()}` } });
      if (!r.ok) throw new Error(r.status === 401 ? 'OpenAI did not accept this key. It may be wrong or expired.' : `OpenAI answered ${r.status}.`);
      const ids: string[] = ((await r.json()).data ?? []).map((m: { id: string }) => m.id);
      setCheck(ids.includes(s.model) ? 'The key works.' : `The key works, but this account has no ${s.model}. Pick another model.`);
    } catch (e) {
      setCheck(unreachable(e) ? `Could not reach ${name}. Are you online?` : (e as Error).message);
    }
  }
  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog">
        <div className="dialog-head">
          <h2>Connect a key</h2>
          <button className="icon-btn" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        <div className="dialog-body key-dialog">
          <div className="seg">
            {(['openai', 'openrouter'] as const).map((p) => (
              <button
                key={p}
                className={s.provider === p ? 'is-on' : ''}
                onClick={() => {
                  setS({ ...s, provider: p });
                  setCheck(null);
                }}
              >
                {PROVIDER_NAME[p]}
              </button>
            ))}
          </div>
          <p>
            OpenTempl makes pictures with your own {name} account, so you pay {name} directly for what you use and nothing goes through us.{' '}
            {router ? 'One key there reaches models from Google, Black Forest Labs, ByteDance and others. ' : ''}Make a key at{' '}
            <a href={KEYS_PAGE[s.provider].href} target="_blank" rel="noreferrer">
              {KEYS_PAGE[s.provider].label}
            </a>
            . It is saved on this computer only and sent to nobody but {name}.
          </p>
          <label className="fld">
            <span>API key</span>
            <input type="password" autoComplete="off" value={key} placeholder={KEYS_PAGE[s.provider].hint} onChange={(e) => setKey(e.target.value)} />
          </label>
          <label className="fld">
            <span>Model</span>
            {router ? (
              <select value={s.openrouter.model} disabled={!models} onChange={(e) => setS({ ...s, openrouter: { ...s.openrouter, model: e.target.value } })}>
                {models?.some((m) => m.id === s.openrouter.model) ? null : <option value={s.openrouter.model}>{s.openrouter.model}</option>}
                {models?.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            ) : (
              <select value={s.model} onChange={(e) => setS({ ...s, model: e.target.value })}>
                {MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            )}
          </label>
          <div className="fld">
            <span>Quality</span>
            <div className="seg">
              {(['low', 'medium', 'high'] as const).map((q) => (
                <button key={q} className={s.quality === q ? 'is-on' : ''} onClick={() => setS({ ...s, quality: q })}>
                  {q === 'low' ? 'Draft' : q === 'medium' ? 'Good' : 'Best'}
                </button>
              ))}
            </div>
            <small>
              {router ? 'Draft asks for a smaller, cheaper picture. Prices differ per model and are listed at OpenRouter.' : 'Draft is quick and costs about a tenth of Best. Use it to find the idea, then make the final in Best.'}
            </small>
          </div>
          {check ? <p className="muted">{check}</p> : null}
          <div className="row">
            <button className="btn btn-outline" disabled={!key.trim()} onClick={test}>
              Test the key
            </button>
            {(router ? getSettings().openrouter.key : getSettings().key) ? (
              <button
                className="btn btn-outline"
                onClick={() => {
                  saveSettings(router ? { ...s, openrouter: { ...s.openrouter, key: '' } } : { ...s, key: '' });
                  onClose();
                }}
              >
                Forget the key
              </button>
            ) : null}
            <button
              className="btn btn-primary"
              style={{ marginLeft: 'auto' }}
              onClick={() => {
                saveSettings({ ...s, key: s.key.trim(), openrouter: { ...s.openrouter, key: s.openrouter.key.trim() } });
                onClose();
              }}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
