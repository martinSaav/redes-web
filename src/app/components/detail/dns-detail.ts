import { ChangeDetectionStrategy, Component, OnDestroy, computed, signal } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';
import { KeepInside } from '../kit/keep-inside';

interface Pos {
  x: number;
  y: number;
}

interface DnsStep {
  from: Pos;
  to: Pos;
  text: string;
  /** what the message is; it sets its state colour (query in flight, referral = not yet, answer = resolved) */
  kind?: 'ref' | 'ans' | 'cache';
  msg: string;
  cache?: 'insert' | 'hit'; // efecto sobre la caché del Local
  static?: boolean;
  round2?: boolean; // pertenece a la segunda consulta (visual)
}

const PC: Pos = { x: 11, y: 50 };
const LOCAL: Pos = { x: 40, y: 50 };
const ROOT: Pos = { x: 78, y: 14 };
const TLD: Pos = { x: 78, y: 50 };
const AUTH: Pos = { x: 78, y: 86 };

const Q = '¿A de www.ejemplo.com?';
const ANS = 'A: 198.51.100.10';

const ITER_STEPS: DnsStep[] = [
  {
    from: PC, to: PC, text: Q, static: true,
    msg: 'El navegador necesita la IP de <strong>www.ejemplo.com</strong>. Se la pide a su resolver con una consulta <strong>RECURSIVA</strong>: "resolvémelo TODO y traeme la respuesta final". (UDP, puerto 53.)',
  },
  {
    from: PC, to: LOCAL, text: Q + ' (recursiva)',
    msg: 'Del host al <strong>Local DNS</strong> (el resolver del ISP, que DHCP le configuró). El host no sabe nada de la jerarquía: delega.',
  },
  {
    from: LOCAL, to: LOCAL, text: 'cache lookup…', static: true,
    msg: '<strong>Cache MISS</strong>: la tabla está vacía (mirala a la derecha). El Local va a tener que resolver contra la jerarquía, y con sus pares usa consultas <strong>ITERATIVAS</strong>.',
  },
  {
    from: LOCAL, to: ROOT, text: Q + ' (iterativa)',
    msg: 'Local → <strong>Root</strong> (13 identidades lógicas, más de mil réplicas por IP anycast).',
  },
  {
    from: ROOT, to: LOCAL, text: 'NS: TLD .com →', kind: 'ref',
    msg: 'El root <strong>NO resuelve</strong>: devuelve una <strong>REFERENCIA</strong>. "no sé, pero preguntale al TLD de .com" (registros NS + A). <strong>Eso es lo iterativo</strong>: te dan una pista, no la respuesta.',
  },
  {
    from: LOCAL, to: TLD, text: Q + ' (iterativa)',
    msg: 'El Local insiste, ahora contra el <strong>TLD .com</strong>.',
  },
  {
    from: TLD, to: LOCAL, text: 'NS: ns1.ejemplo.com →', kind: 'ref',
    msg: 'Otra referencia: "preguntale al <strong>authoritative</strong> ns1.ejemplo.com". El servidor con los registros DEFINITIVOS del dominio.',
  },
  {
    from: LOCAL, to: AUTH, text: Q + ' (iterativa)',
    msg: 'Tercera y última consulta iterativa, al authoritative.',
  },
  {
    from: AUTH, to: LOCAL, text: ANS + ' · TTL 3600', kind: 'ans',
    msg: '¡Respuesta! El registro <strong>A</strong> con la IP… y su <strong>TTL</strong>: cuántos segundos se puede cachear.',
  },
  {
    from: LOCAL, to: LOCAL, text: 'guardando en caché…', static: true, kind: 'cache', cache: 'insert',
    msg: 'El Local <strong>CACHEA</strong> el registro (fila nueva en la tabla). Mientras el TTL no venza, no vuelve a molestar a nadie. Por esto los cambios de DNS "tardan en propagarse".',
  },
  {
    from: LOCAL, to: PC, text: ANS, kind: 'ans',
    msg: 'Y le devuelve la <strong>respuesta final</strong> al host. Para el host fue recursiva: UNA pregunta, UNA respuesta. Todo el trabajo lo hizo el Local.',
  },
  {
    from: PC, to: PC, text: 'segunda consulta…', static: true, round2: true,
    msg: '<strong>Minutos después</strong>: otra app (u otro host del mismo ISP) pide el MISMO nombre…',
  },
  {
    from: PC, to: LOCAL, text: Q + ' (recursiva)', round2: true,
    msg: 'La consulta llega de nuevo al Local DNS…',
  },
  {
    from: LOCAL, to: LOCAL, text: 'cache lookup…', static: true, kind: 'cache', cache: 'hit', round2: true,
    msg: '<strong>¡CACHE HIT!</strong> El registro está y el TTL sigue vigente (fila resaltada) → responde <strong>YA</strong>, sin tocar root, TLD ni authoritative.',
  },
  {
    from: LOCAL, to: PC, text: ANS + ' (de caché)', kind: 'ans', round2: true,
    msg: 'Respuesta instantánea. <strong>Por esto la mayoría de las consultas del mundo jamás llega al root</strong>: el caching sostiene a todo el sistema.',
  },
];

const REC_STEPS: DnsStep[] = [
  {
    from: PC, to: PC, text: Q, static: true,
    msg: 'Mismo objetivo, pero ahora imaginá que <strong>TODA la cadena fuera recursiva</strong>: cada servidor le delega el trabajo COMPLETO al siguiente.',
  },
  {
    from: PC, to: LOCAL, text: Q + ' (recursiva)',
    msg: 'Host → Local: igual que antes, recursiva.',
  },
  {
    from: LOCAL, to: ROOT, text: Q + ' (recursiva)',
    msg: 'Local → Root, pero <strong>recursiva</strong>: "resolvémelo vos". El root acepta el trabajo… y ahora ÉL tiene que perseguir la respuesta.',
  },
  {
    from: ROOT, to: TLD, text: Q + ' (recursiva)',
    msg: 'Root → TLD: la papa caliente sigue bajando. Cada servidor de la cadena queda <strong>esperando y manteniendo estado</strong>.',
  },
  {
    from: TLD, to: AUTH, text: Q + ' (recursiva)',
    msg: 'TLD → Authoritative: por fin alguien que SÍ sabe la respuesta.',
  },
  {
    from: AUTH, to: TLD, text: ANS, kind: 'ans',
    msg: 'La respuesta arranca el camino de vuelta… <strong>por toda la cadena</strong>.',
  },
  {
    from: TLD, to: ROOT, text: ANS, kind: 'ans',
    msg: 'TLD → Root…',
  },
  {
    from: ROOT, to: LOCAL, text: ANS, kind: 'ans',
    msg: 'Root → Local. Recién ahora el root se libera de esta consulta.',
  },
  {
    from: LOCAL, to: LOCAL, text: 'guardando en caché…', static: true, kind: 'cache', cache: 'insert',
    msg: 'El Local cachea igual que antes…',
  },
  {
    from: LOCAL, to: PC, text: ANS, kind: 'ans',
    msg: '…y responde al host. Funciona, pero mirá el costo: <strong>el root cargó con el trabajo</strong> y mantuvo estado por UNA consulta de UN usuario. Multiplicalo por toda Internet: no escala.',
  },
];

const CACHE_ROW = { name: 'www.ejemplo.com', type: 'A', value: '198.51.100.10', ttl: '3600 s' };

interface HierRow {
  n: string;
  t: string;
  v: string;
}
interface HierGroup {
  owner: string;
  rows: HierRow[];
}

const HIER: HierGroup[] = [
  {
    owner: 'El Root sabe:',
    rows: [
      { n: '.com', t: 'NS', v: 'dns.tld-com.net' },
      { n: 'dns.tld-com.net', t: 'A', v: '192.5.6.30' },
    ],
  },
  {
    owner: 'El TLD .com sabe:',
    rows: [
      { n: 'ejemplo.com', t: 'NS', v: 'ns1.ejemplo.com' },
      { n: 'ns1.ejemplo.com', t: 'A', v: '198.51.100.2' },
    ],
  },
  {
    owner: 'El Authoritative sabe:',
    rows: [{ n: 'www.ejemplo.com', t: 'A', v: '198.51.100.10' }],
  },
];

/** paso en el que cada nivel de la jerarquía "muestra" sus registros, por modo */
const HIER_AT: Record<'iter' | 'rec', number[]> = {
  iter: [4, 6, 8],
  rec: [3, 4, 5],
};

const QE = 'A for www.ejemplo.com?';

const ES = {
  ...COMMON_ES,
  title: 'DNS en detalle: jerarquía, caché y recursiva vs iterativa',
  caption:
    'Modo <strong>Iterativa</strong> = lo que pasa de verdad (con caché y segunda consulta). Modo <strong>Recursiva</strong> = el contraejemplo: por qué NO se hace así.',
  iter: 'Iterativa (real)',
  rec: 'Recursiva',
  zone: 'jerarquía DNS',
  round2: '2ª',
  pc: 'Tu PC',
  stub: 'stub resolver',
  localSub: 'resolver del ISP',
  rootSub: '13 lógicos · anycast',
  tldSub: 'conoce los authoritative',
  cache: 'Caché del Local DNS',
  cols: ['nombre', 'tipo', 'valor'],
  ttl: (ttl: string) => `TTL: ${ttl}. Al vencer, se borra`,
  cacheEmpty: '(vacía, primera consulta del día)',
  hier: 'Quién sabe qué (registros NS + A)',
  owners: HIER.map((g) => g.owner),
  hierNote: 'el NS delega el dominio; el A "glue" te da la IP de ese servidor para poder preguntarle',
  legQuery: 'consulta',
  legRef: 'referencia ("preguntale a…")',
  legAns: 'respuesta (o caché)',
  iterText: ITER_STEPS.map((s) => s.text),
  recText: REC_STEPS.map((s) => s.text),
  iterSteps: ITER_STEPS.map((s) => s.msg),
  recSteps: REC_STEPS.map((s) => s.msg),
  iterDone:
    '<strong>El patrón real de Internet</strong>: recursiva del host al Local (delega todo) + iterativas del Local a la jerarquía (referencias) + <strong>caché con TTL</strong> que absorbe casi todo el tráfico. Probá el modo "Recursiva" para ver el contraejemplo.',
  recDone:
    '<strong>Por eso NO se usa recursión completa</strong>: los servidores de arriba (root, TLD) cargarían con el trabajo y el estado de TODA Internet. La respuesta real: recursiva solo host→Local, iterativa hacia arriba. Volvé al modo "Iterativa (real)".',
  idle: 'Presioná Reproducir. Fijate el TIPO de cada mensaje (consulta, referencia, respuesta) y la caché de la derecha: en el modo real hay una segunda consulta que ni sale del Local.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'DNS in detail: hierarchy, cache, and recursive vs iterative',
  caption:
    '<strong>Iterative</strong> mode = what really happens (with cache and a second query). <strong>Recursive</strong> mode = the counterexample: why it is NOT done that way.',
  iter: 'Iterative (real)',
  rec: 'Recursive',
  zone: 'DNS hierarchy',
  round2: '2nd',
  pc: 'Your PC',
  stub: 'stub resolver',
  localSub: "ISP’s resolver",
  rootSub: '13 logical · anycast',
  tldSub: 'knows the authoritatives',
  cache: 'Local DNS cache',
  cols: ['name', 'type', 'value'],
  ttl: (ttl) => `TTL: ${ttl}. Deleted when it expires`,
  cacheEmpty: "(empty, the day’s first query)",
  hier: 'Who knows what (NS + A records)',
  owners: ['The Root knows:', 'The .com TLD knows:', 'The Authoritative knows:'],
  hierNote: "the NS delegates the domain; the \"glue\" A record gives you that server’s IP so you can ask it",
  legQuery: 'query',
  legRef: 'referral ("ask…")',
  legAns: 'answer (or cache)',
  iterText: [
    QE, QE + ' (recursive)', 'cache lookup…', QE + ' (iterative)', 'NS: TLD .com →', QE + ' (iterative)',
    'NS: ns1.ejemplo.com →', QE + ' (iterative)', ANS + ' · TTL 3600', 'caching…', ANS,
    'second query…', QE + ' (recursive)', 'cache lookup…', ANS + ' (from cache)',
  ],
  recText: [
    QE, QE + ' (recursive)', QE + ' (recursive)', QE + ' (recursive)', QE + ' (recursive)',
    ANS, ANS, ANS, 'caching…', ANS,
  ],
  iterSteps: [
    'The browser needs the IP of <strong>www.ejemplo.com</strong>. It asks its resolver with a <strong>RECURSIVE</strong> query: "resolve ALL of it for me and bring me the final answer". (UDP, port 53.)',
    'From the host to the <strong>Local DNS</strong> (the ISP’s resolver, which DHCP configured). The host knows nothing about the hierarchy: it delegates.',
    '<strong>Cache MISS</strong>: the table is empty (look at it on the right). The Local will have to resolve against the hierarchy, and with its peers it uses <strong>ITERATIVE</strong> queries.',
    'Local → <strong>Root</strong> (13 logical identities, over a thousand replicas via anycast IP).',
    'The root <strong>does NOT resolve</strong>: it returns a <strong>REFERRAL</strong>. "I don’t know, but ask the .com TLD" (NS + A records). <strong>That is what iterative means</strong>: you get a hint, not the answer.',
    'The Local keeps going, now against the <strong>.com TLD</strong>.',
    'Another referral: "ask the <strong>authoritative</strong> ns1.ejemplo.com". The server with the DEFINITIVE records of the domain.',
    'Third and last iterative query, to the authoritative.',
    'An answer! The <strong>A</strong> record with the IP… and its <strong>TTL</strong>: how many seconds it may be cached.',
    'The Local <strong>CACHES</strong> the record (new row in the table). Until the TTL expires, it will not bother anyone again. This is why DNS changes "take time to propagate".',
    'And it returns the <strong>final answer</strong> to the host. For the host it was recursive: ONE question, ONE answer. The Local did all the work.',
    '<strong>Minutes later</strong>: another app (or another host of the same ISP) asks for the SAME name…',
    'The query reaches the Local DNS again…',
    '<strong>CACHE HIT!</strong> The record is there and the TTL is still valid (highlighted row) → it answers <strong>RIGHT AWAY</strong>, without touching root, TLD or authoritative.',
    'Instant answer. <strong>This is why most of the world’s queries never reach the root</strong>: caching holds the whole system up.',
  ],
  recSteps: [
    'Same goal, but now imagine <strong>the WHOLE chain were recursive</strong>: each server delegates the COMPLETE job to the next one.',
    'Host → Local: same as before, recursive.',
    'Local → Root, but <strong>recursive</strong>: "you resolve it". The root takes on the job… and now IT has to chase the answer.',
    'Root → TLD: the hot potato keeps going down. Every server in the chain is left <strong>waiting and holding state</strong>.',
    'TLD → Authoritative: finally someone who DOES know the answer.',
    'The answer starts the way back… <strong>through the whole chain</strong>.',
    'TLD → Root…',
    'Root → Local. Only now is the root freed from this query.',
    'The Local caches just like before…',
    '…and answers the host. It works, but look at the cost: <strong>the root carried the work</strong> and held state for ONE query of ONE user. Multiply that by the whole Internet: it does not scale.',
  ],
  iterDone:
    '<strong>The real Internet pattern</strong>: recursive from the host to the Local (it delegates everything) + iterative from the Local to the hierarchy (referrals) + a <strong>cache with TTL</strong> that absorbs almost all the traffic. Try the "Recursive" mode to see the counterexample.',
  recDone:
    '<strong>That is why full recursion is NOT used</strong>: the servers at the top (root, TLD) would carry the work and state of the WHOLE Internet. The real answer: recursive only host→Local, iterative upwards. Go back to the "Iterative (real)" mode.',
  idle: 'Press Play. Watch the TYPE of each message (query, referral, answer) and the cache on the right: in the real mode there is a second query that never even leaves the Local.',
};

@Component({
  selector: 'app-dns-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StepControls, StepFooter, KeepInside],
  template: `
    <div class="anim">
      <div class="head">
        <div class="titles">
          <div class="title">{{ t().title }}</div>
          <div class="caption" [innerHTML]="t().caption"></div>
        </div>
        <div class="controls">
          <div class="seg" role="group" [attr.aria-label]="t().mode">
            <button type="button" [class.on]="mode() === 'iter'" [attr.aria-pressed]="mode() === 'iter'" (click)="setMode('iter')">{{ t().iter }}</button>
            <button type="button" [class.on]="mode() === 'rec'" [attr.aria-pressed]="mode() === 'rec'" (click)="setMode('rec')">{{ t().rec }}</button>
          </div>
          <app-step-controls [anim]="this" />
        </div>
      </div>

      <div class="board">
        <div class="canvas">
          <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
            <line [attr.x1]="pc.x" [attr.y1]="pc.y" [attr.x2]="local.x" [attr.y2]="local.y" />
            <line [attr.x1]="local.x" [attr.y1]="local.y" [attr.x2]="root.x" [attr.y2]="root.y" />
            <line [attr.x1]="local.x" [attr.y1]="local.y" [attr.x2]="tld.x" [attr.y2]="tld.y" />
            <line [attr.x1]="local.x" [attr.y1]="local.y" [attr.x2]="auth.x" [attr.y2]="auth.y" />
            @if (mode() === 'rec') {
              <line class="chain" [attr.x1]="root.x" [attr.y1]="root.y" [attr.x2]="tld.x" [attr.y2]="tld.y" />
              <line class="chain" [attr.x1]="tld.x" [attr.y1]="tld.y" [attr.x2]="auth.x" [attr.y2]="auth.y" />
            }
          </svg>

          <div class="zone">{{ t().zone }}</div>

          <div class="node pcn" [class.active]="active(pc)" [style.left.%]="pc.x" [style.top.%]="pc.y">
            <strong>{{ t().pc }}</strong><small>{{ t().stub }}</small>
          </div>
          <div class="node localn" [class.active]="active(local)" [style.left.%]="local.x" [style.top.%]="local.y">
            <strong>Local DNS</strong><small>{{ t().localSub }}</small>
          </div>
          <div class="node rootn" [class.active]="active(root)" [style.left.%]="root.x" [style.top.%]="root.y">
            <strong>Root (.)</strong><small>{{ t().rootSub }}</small>
          </div>
          <div class="node tldn" [class.active]="active(tld)" [style.left.%]="tld.x" [style.top.%]="tld.y">
            <strong>TLD (.com)</strong><small>{{ t().tldSub }}</small>
          </div>
          <div class="node authn" [class.active]="active(auth)" [style.left.%]="auth.x" [style.top.%]="auth.y">
            <strong>Authoritative</strong><small>ns1.ejemplo.com</small>
          </div>

          @if (card(); as c) {
            <div appKeepInside class="qcard" [class.round2]="c.round2" [attr.data-round]="t().round2" [class]="c.kind" [style.left.%]="c.x" [style.top.%]="c.y">
              {{ c.text }}
            </div>
          }
        </div>

        <div class="side">
          <div class="table">
            <div class="thead">{{ t().cache }}</div>
            <div class="trow th"><span>{{ t().cols[0] }}</span><span>{{ t().cols[1] }}</span><span>{{ t().cols[2] }}</span></div>
            @if (cacheVisible()) {
              <div class="trow" [class.flash]="cacheFlash()">
                <span>{{ cacheRow.name }}</span>
                <span class="tp">{{ cacheRow.type }}</span>
                <span>{{ cacheRow.value }}</span>
              </div>
              <div class="ttl" [class.flash]="cacheFlash()">{{ t().ttl(cacheRow.ttl) }}</div>
            } @else {
              <div class="tempty">{{ t().cacheEmpty }}</div>
            }
          </div>

          <div class="table htable">
            <div class="thead h2">{{ t().hier }}</div>
            @for (g of hierGroups(); track g.owner; let gi = $index) {
              <div class="hgroup" [class.lit]="g.lit" [class.flash]="g.flash">
                <div class="howner">{{ t().owners[gi] }}</div>
                @for (r of g.rows; track r.n) {
                  <div class="trow hrow">
                    <span>{{ r.n }}</span>
                    <span class="tp">{{ r.t }}</span>
                    <span>{{ r.v }}</span>
                  </div>
                }
              </div>
            }
            <div class="hnote">{{ t().hierNote }}</div>
          </div>

          <div class="legend">
            <span class="chip act">{{ t().legQuery }}</span>
            <span class="chip want">{{ t().legRef }}</span>
            <span class="chip ok">{{ t().legAns }}</span>
          </div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps().length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas {
      position: relative; flex: 1; min-height: 330px;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden;
    }
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wires line { stroke: var(--st-link); stroke-width: 1.5; stroke-dasharray: 4 3; vector-effect: non-scaling-stroke; }
    .wires line.chain { stroke: var(--st-wait); }
    .zone { position: absolute; right: 10px; top: 8px; font-size: 0.64rem; font-weight: 700; letter-spacing: 0.06em; color: var(--st-idle); border: 1px solid var(--st-idle-line); padding: 2px 10px; border-radius: 999px; }

    .node {
      position: absolute; transform: translate(-50%, -50%); z-index: 2;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      border-radius: 10px; padding: 7px 11px; min-width: 104px; background: var(--w-card); border: 1.5px solid var(--st-idle-line);
      transition: box-shadow 0.25s, border-color 0.25s;
    }
    .node strong { font-size: 0.78rem; color: var(--text); }
    .node small { font-size: 0.62rem; color: var(--st-idle); }
    .node.active { border-color: var(--st-act); background: var(--st-act-bg); }

    /* it travels below the line, so it doesn't cover the name of the server it reaches */
    .qcard {
      position: absolute; transform: translate(-50%, -50%); z-index: 3; margin-top: 43px;
      background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px;
      padding: 5px 9px; font-family: Consolas, monospace; font-size: 0.68rem; color: var(--text);
      white-space: nowrap;
    }
    .qcard.query { border-color: var(--st-act); background: var(--st-act-bg); }
    .qcard.ref { border-color: var(--st-wait); border-style: dashed; background: var(--st-wait-bg); }
    .qcard.ans, .qcard.cache { border-color: var(--st-ok); background: var(--st-ok-bg); }
    .qcard.round2::after { content: attr(data-round); position: absolute; top: -10px; right: -9px; background: var(--st-idle-line); color: var(--text); font-size: 0.58rem; font-weight: 900; border-radius: 9px; min-width: 17px; height: 17px; padding: 0 4px; display: flex; align-items: center; justify-content: center; }

    .side { width: 272px; flex-shrink: 0; display: flex; flex-direction: column; gap: 10px; }
    .table { width: 100%; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 8px; color: var(--st-idle); }
    .trow { display: grid; grid-template-columns: 1.4fr 0.4fr 1.1fr; gap: 4px; font-family: Consolas, monospace; font-size: 0.64rem; padding: 6px 8px; border-radius: 6px; color: var(--text); align-items: center; }
    .trow.th { color: var(--st-idle); font-weight: 700; text-transform: uppercase; font-size: 0.58rem; padding-bottom: 2px; }
    .trow:not(.th) { background: var(--w-stage); border: 1px solid var(--w-line); }
    .trow.flash { border-color: var(--st-ok); background: var(--st-ok-bg); }
    .tp { text-align: center; font-weight: 800; color: var(--text); }
    .ttl { font-size: 0.64rem; color: var(--st-idle); padding: 6px 8px 0; }
    .ttl.flash { color: var(--st-ok-fg); }
    .tempty { color: var(--st-idle); font-size: 0.72rem; font-style: italic; padding: 8px; }
    .hgroup { opacity: 0.35; border: 1px solid var(--w-line); border-radius: 7px; padding: 5px 6px; margin-bottom: 5px; transition: opacity 0.35s, border-color 0.35s; }
    .hgroup.lit { opacity: 1; }
    .hgroup.flash { border-color: var(--st-act); background: var(--st-act-bg); }
    .howner { font-size: 0.64rem; font-weight: 800; color: var(--text); margin-bottom: 3px; letter-spacing: 0.3px; }
    .trow.hrow { grid-template-columns: 1.3fr 0.35fr 1.2fr; font-size: 0.6rem; padding: 3px 6px; margin-bottom: 2px; }
    .hnote { font-size: 0.6rem; color: var(--st-idle); font-style: italic; padding-top: 4px; }

    @media (max-width: 720px) {
      .board { flex-direction: column; }
      .side { width: 100%; }
    }
    @media (max-width: 640px) {
      .zone { right: auto; left: 10px; } /* the root server is where it goes on a wide screen */
      .canvas { min-height: 352px; }
      .node { width: max-content; min-width: 90px; padding: 7px 8px; }
      .qcard { margin-top: 36px; }
    }
  `,
})
export class DnsDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly pc = PC;
  readonly local = LOCAL;
  readonly root = ROOT;
  readonly tld = TLD;
  readonly auth = AUTH;
  readonly cacheRow = CACHE_ROW;

  readonly mode = signal<'iter' | 'rec'>('iter');
  readonly steps = computed(() => (this.mode() === 'iter' ? ITER_STEPS : REC_STEPS));

  protected stepCount(): number {
    return this.steps().length;
  }
  protected override stepTravel(i: number): number {
    return this.steps()[i].static ? 500 : 1300;
  }
  protected override stepDwell(i: number): number {
    return this.steps()[i].static ? 3000 : 2300;
  }

  setMode(m: 'iter' | 'rec'): void {
    if (m === this.mode()) return;
    this.mode.set(m);
    this.reset();
  }

  readonly card = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return null;
    const s = this.steps()[i];
    const p = this.ease(this.progress());
    const t = this.t();
    return {
      text: (this.mode() === 'iter' ? t.iterText : t.recText)[i],
      kind: s.kind ?? 'query',
      round2: !!s.round2,
      x: s.from.x + (s.to.x - s.from.x) * p,
      y: s.from.y + (s.to.y - s.from.y) * p,
    };
  });

  /** índice del paso donde la caché se llena, según el modo */
  private cacheInsertIdx = computed(() => this.steps().findIndex((s) => s.cache === 'insert'));

  readonly cacheVisible = computed(() => {
    if (this.finished()) return true;
    const i = this.index();
    if (i < 0) return false;
    const ins = this.cacheInsertIdx();
    return i > ins || (i === ins && this.progress() >= 1);
  });

  readonly hierGroups = computed(() => {
    const i = this.index();
    const p = this.progress();
    const fin = this.finished();
    const ats = HIER_AT[this.mode()];
    return HIER.map((g, gi) => {
      const at = ats[gi];
      const lit = fin || i > at || (i === at && p >= 1);
      return { ...g, lit, flash: !fin && i === at && p >= 1 };
    });
  });

  readonly cacheFlash = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    const s = this.steps()[i];
    return !!s.cache && this.progress() >= 1;
  });

  active(p: Pos): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    const s = this.steps()[i];
    return (s.from.x === p.x && s.from.y === p.y) || (s.to.x === p.x && s.to.y === p.y);
  }

  readonly statusMsg = computed(() => {
    const t = this.t();
    const iter = this.mode() === 'iter';
    if (this.finished()) return iter ? t.iterDone : t.recDone;
    const i = this.index();
    if (i < 0) return t.idle;
    return (iter ? t.iterSteps : t.recSteps)[i];
  });

  private ease(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  ngOnDestroy(): void {
    this.destroy();
  }
}
