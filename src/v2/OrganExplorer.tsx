import { ArrowLeft, ArrowUpRight, Layers3, ScanLine } from 'lucide-react';
import { organCases, organs, type OrganId, type Organ, type OrganCase } from './organCatalog';
import { categories, pathologies } from './pathologies';
import { ClinicalReading } from './CaseReading';
import type { ReactNode } from 'react';

export const systemNames = ['Dolaşım', 'Solunum', 'Sindirim', 'Boşaltım', 'Sinir'];
const systemIds = ['circulatory', 'respiratory', 'digestive', 'urinary', 'nervous'];
const olderSystemIds = ['dolasim', 'solunum', 'sindirim', 'bosaltim', 'sinir'];

export function organRoute(organ?: OrganId, caseId?: string, system?: string) {
  const path = organ ? '/organ/' + organ + (caseId ? '/' + caseId : '') : '';
  const filter = system && systemIds[systemNames.indexOf(system)];
  return '#atlas' + path + (filter ? '?sistem=' + filter : '');
}

export function readOrganRoute(route: string) {
  const [path, query] = route.split('?');
  const [, segment, organId, caseId] = path.split('/');
  const organ = segment === 'organ' ? organs.find(item => item.id === organId) : undefined;
  const selection = organCases.find(item => item.id === caseId && organ && item.organs.includes(organ.id));
  const argument = new URLSearchParams(query).get('sistem') ?? '';
  const legacy = argument.toLocaleLowerCase('tr').normalize('NFKD').replace(/\p{M}/gu, '').replaceAll('ı', 'i');
  const filter = systemNames[systemIds.indexOf(argument)] ?? systemNames[olderSystemIds.indexOf(legacy)] ?? argument;
  const system = systemNames.includes(filter) && (!organ || organ.system === filter) ? filter : '';
  return { organ, selection, system };
}

export function OrganControls({ organ, system, onSystemChange, onOrganChange }: {
  organ?: Organ; system: string; onSystemChange: (system: string) => void; onOrganChange: (id?: OrganId) => void;
}) {
  return <div className="organ-controls">
    <label>Sistem
      <select value={system} onChange={event => onSystemChange(event.target.value)}>
        <option value="">Tüm sistemler</option>
        {systemNames.map(name => <option key={name}>{name}</option>)}
      </select>
    </label>
    <label>Organ veya bölge
      <select value={organ?.id ?? ''} onChange={event => onOrganChange(organs.find(item => item.id === event.target.value)?.id)}>
        <option value="">Hologramdan seç</option>
        {systemNames.filter(name => !system || name === system).map(name =>
          <optgroup label={name} key={name}>{organs.filter(item => item.system === name).map(item =>
            <option key={item.id} value={item.id}>{item.name}</option>)}</optgroup>)}
      </select>
    </label>
  </div>;
}

export function OrganDetails({ organ, selection, system, telemetry, onAsk }: {
  organ?: Organ; selection?: OrganCase; system: string; telemetry?: ReactNode; onAsk: () => void;
}) {
  const cases = organCases.filter(item => organ && item.organs.includes(organ.id));
  return <aside className={'hud-side hud-data' + (telemetry ? '' : ' organ-sidebar')}>
    {!organ && telemetry}
    <section className="hud-panel" aria-label="Organ incelemesi" aria-live="polite">
      <div className="panel-strip"><h2 id="organ-heading" tabIndex={-1}><ScanLine size={16} /> {organ?.name ?? 'Organ haritası'}</h2>
        {organ && <span lang="la">{organ.latin}</span>}</div>
      <div className="organ-reading">
        {organ ? <>
          <p>{organ.description}</p>
          <h3>{selection ? 'Bu vakadaki yapılar' : 'Anatomik yapılar'}</h3>
          <ul className="organ-structures">{(selection?.structures ?? organ.structures).map(name => <li key={name}>{name}</li>)}</ul>
          <h3 id="organ-diseases" tabIndex={-1}>İlişkili hastalıklar</h3>
          <nav className="organ-case-list" aria-label={organ.name + ' ile ilişkili hastalıklar'}>
            {cases.map(item => <a href={item.existing ? '#atlas/' + item.id + (item.id === 'dvt' ? '?mode=route' : '') : organRoute(organ.id, item.id, system)}
              key={item.id} aria-current={selection?.id === item.id ? 'page' : undefined}>{item.name}<ArrowUpRight size={15} /></a>)}
          </nav>
          {selection && <><h3 className="organ-case-title">{selection.name}</h3>
            <button className="motion-button" onClick={() => document.getElementById('clinical-heading')?.focus()}>Klinik değerlendirmeyi oku <ArrowUpRight size={15} /></button></>}
          {selection && selection.organs.length > 1 && <div className="organ-related"><h3>İlgili organlar</h3>
            {selection.organs.map(id => {
              const related = organs.find(item => item.id === id)!;
              return <a href={organRoute(id, selection.id, related.system === system ? system : '')} key={id}
                aria-current={id === organ.id ? 'location' : undefined}>{related.name}</a>;
            })}
          </div>}
        </> : <><h3>{system ? system + ' sistemi' : 'Organ ve hastalıkları keşfet'}</h3>
          <p>Hologramdaki bir organa dokun. O organa ait yapılar ve ilişkili hastalıklar burada açılır.</p>
          <p>Üst üste görünen organları ayırmak için bir sistem seçebilir veya modeli döndürebilirsin.</p></>}
      </div>
    </section>
    {selection && <article className="hud-panel selected-clinical" aria-label={selection.name}>
      <div className="panel-strip"><h2>{selection.name}</h2></div>
      <ClinicalReading caseId={selection.id} onAsk={onAsk} />
    </article>}
    {telemetry ? organ && telemetry : <section className="hud-panel">
      <div className="panel-strip"><h2><Layers3 size={15} /> Dolaşım modelleri</h2><span>{pathologies.length} vaka</span></div>
      <label className="circulation-picker">Dolaşım vakası
        <select value="" onChange={event => { if (event.target.value) window.location.hash = '#atlas/' + event.target.value; }}>
          <option value="">Vaka seç</option>
          {categories.map((name, index) => <optgroup label={name} key={name}>{pathologies.filter(p => p.category === index).map(p =>
            <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>)}
        </select>
      </label>
    </section>}
  </aside>;
}

export function OrganMapLink() {
  return <a className="organ-map-link" href="#atlas"><ArrowLeft size={15} /> Organ haritasına dön</a>;
}
