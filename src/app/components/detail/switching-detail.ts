import { ChangeDetectionStrategy, Component, OnDestroy, computed, signal } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';

interface CircStep {
  msg: string;
  slots: (number | null)[]; // qué usuario ocupa cada slot TDM (null = vacío/desperdiciado)
  active: boolean[]; // qué usuarios están transmitiendo
  blockedUser: number | null;
  waste?: boolean;
}

interface PackStep {
  msg: string;
  active: boolean[]; // usuarios con datos ahora
  queue: number; // paquetes en cola en el enlace
  drop?: boolean;
  admitted: number; // usuarios admitidos totales
}

const CIRC_STEPS: CircStep[] = [
  {
    msg: 'Conmutación de <strong>circuitos</strong> (telefonía clásica): el enlace se parte en <strong>slots de tiempo fijos (TDM)</strong>. Uno por usuario. Acá hay 4 slots para 4 usuarios. Antes de hablar, cada uno <strong>reserva</strong> su slot.',
    slots: [0, 1, 2, 3], active: [true, true, true, true], blockedUser: null,
  },
  {
    msg: 'Los 4 usuarios transmiten en su slot reservado: <strong>cero colisiones, ancho de banda garantizado</strong>. La trama TDM se repite cíclicamente y cada uno tiene SIEMPRE su turno.',
    slots: [0, 1, 2, 3], active: [true, true, true, true], blockedUser: null,
  },
  {
    msg: 'Pero el usuario 1 y el 3 <strong>se quedan callados</strong> (silencios de la conversación)… y sus slots pasan <strong>VACÍOS igual</strong>. El recurso reservado se <strong>DESPERDICIA</strong>: nadie más puede usarlo.',
    slots: [0, null, 2, null], active: [true, false, true, false], blockedUser: null, waste: true,
  },
  {
    msg: 'Llega un <strong>5º usuario</strong>… pero <strong>no hay slots libres</strong>: los slots 1 y 3 están ociosos ¡pero <strong>reservados</strong>! → 5º usuario <strong>BLOQUEADO</strong>. Con circuitos la capacidad es un techo rígido: 4 slots = 4 usuarios, ni uno más aunque sobre lugar.',
    slots: [0, null, 2, null], active: [true, false, true, false], blockedUser: 4, waste: true,
  },
];

const PACK_STEPS: PackStep[] = [
  {
    msg: 'Conmutación de <strong>paquetes</strong> (Internet): <strong>sin reserva</strong>. Los usuarios parten sus datos en paquetes que <strong>comparten el enlace on-demand</strong> (multiplexación estadística). Cuando pocos transmiten, cada uno usa MÁS que su parte.',
    active: [true, false, false, false, false, false], queue: 1, admitted: 6,
  },
  {
    msg: 'Como el tráfico es <strong>a ráfagas</strong> y rara vez todos transmiten a la vez, se pueden <strong>admitir MUCHOS más usuarios</strong> que slots. Acá ya hay 6 conectados y el enlace los banca porque casi nunca coinciden.',
    active: [true, false, false, false, false, true], queue: 1, admitted: 6,
  },
  {
    msg: 'De vez en cuando <strong>varios coinciden</strong>: los paquetes se <strong>encolan</strong> en el buffer del enlace y esperan su turno (aparece <strong>d_queue</strong>). Es el precio de no reservar: posible congestión y demora variable.',
    active: [true, true, true, true, false, true], queue: 5, admitted: 6,
  },
  {
    msg: 'Si la ráfaga es muy grande y el buffer se llena, algún paquete se <strong>descarta</strong> (lo repone TCP). Pero en promedio, con tráfico a ráfagas, packet switching <strong>soporta más del triple de usuarios</strong> con la misma performance percibida.',
    active: [true, true, true, true, true, true], queue: 8, admitted: 6, drop: true,
  },
];

const ES = {
  ...COMMON_ES,
  title: 'Conmutación de circuitos vs paquetes',
  caption: 'Reservar recursos (garantizado pero desperdiciado) vs compartir on-demand (eficiente, sin garantías).',
  circ: 'Circuitos',
  pack: 'Paquetes',
  user: 'user',
  link: 'enlace compartido',
  muxBox: 'MUX',
  buffer: 'buffer',
  diagram:
    'Los usuarios a la izquierda, cada uno con su cable hasta el multiplexor, y el enlace compartido a la derecha como una cinta que avanza. Con circuitos, la cinta repite la trama TDM: un slot fijo por usuario, que pasa vacío si su dueño está callado. Con paquetes, la cinta lleva los paquetes de quien esté transmitiendo, y los que no entran esperan en el buffer del multiplexor.',
  talkingLow: 'habla',
  silentLow: 'en silencio',
  blockedLow: 'bloqueado',
  sendsLow: 'manda',
  tdm: 'trama TDM (4 slots fijos)',
  mux: 'multiplexación estadística (on-demand)',
  calcHead: 'El argumento cuantitativo',
  calcLine: 'enlace <b>1 Mbps</b> · cada usuario <b>100 kbps</b> pero activo solo el <b>10%</b> del tiempo',
  circLow: 'circuitos',
  packLow: 'paquetes',
  users: 'usuarios',
  circNote: 'reserva fija 100 kbps c/u',
  packNote: 'P(&gt;10 activos a la vez) ≈ 0,0004',
  calcNote: 'Con paquetes entran <b>3,5× más usuarios</b> con la misma performance percibida: a cambio de no dar garantías.',
  circSteps: CIRC_STEPS.map((s) => s.msg),
  packSteps: PACK_STEPS.map((s) => s.msg),
  circDone:
    '<strong>Circuitos</strong>: recursos reservados = garantía de ancho de banda, pero <strong>desperdicio</strong> en los silencios y un <strong>techo rígido</strong> de usuarios. Probá el modo <strong>Paquetes</strong> para ver el contraste.',
  packDone:
    '<strong>Paquetes</strong>: multiplexación estadística = <strong>mucha más gente</strong> con tráfico a ráfagas, a cambio de <strong>congestión, colas y pérdidas</strong> posibles. Sin reserva, sin garantías: la apuesta de Internet.',
  idle: 'Presioná Reproducir. Mirá también el argumento cuantitativo: el mismo enlace de 1 Mbps banca 10 usuarios con circuitos y 35 con paquetes.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'Circuit vs packet switching',
  caption: 'Reserving resources (guaranteed but wasted) vs sharing on demand (efficient, no guarantees).',
  circ: 'Circuits',
  pack: 'Packets',
  user: 'user',
  link: 'shared link',
  muxBox: 'MUX',
  buffer: 'buffer',
  diagram:
    'The users on the left, each wired to the multiplexer, and the shared link on the right as a moving belt. With circuits, the belt repeats the TDM frame: one fixed slot per user, which goes by empty when its owner is quiet. With packets, the belt carries the packets of whoever is transmitting, and those that don’t fit wait in the multiplexer’s buffer.',
  talkingLow: 'talking',
  silentLow: 'silent',
  blockedLow: 'blocked',
  sendsLow: 'sending',
  tdm: 'TDM frame (4 fixed slots)',
  mux: 'statistical multiplexing (on demand)',
  calcHead: 'The quantitative argument',
  calcLine: '<b>1 Mbps</b> link · each user <b>100 kbps</b> but active only <b>10%</b> of the time',
  circLow: 'circuits',
  packLow: 'packets',
  users: 'users',
  circNote: 'fixed 100 kbps reservation each',
  packNote: 'P(&gt;10 active at once) ≈ 0.0004',
  calcNote: 'With packets <b>3.5× more users</b> fit with the same perceived performance: in exchange for no guarantees.',
  circSteps: [
    '<strong>Circuit</strong> switching (classic telephony): the link is split into <strong>fixed time slots (TDM)</strong>. One per user. Here there are 4 slots for 4 users. Before talking, each one <strong>reserves</strong> its slot.',
    'The 4 users transmit in their reserved slot: <strong>zero collisions, guaranteed bandwidth</strong>. The TDM frame repeats cyclically and each one ALWAYS gets its turn.',
    'But users 1 and 3 <strong>go quiet</strong> (silences in the conversation)… and their slots go by <strong>EMPTY anyway</strong>. The reserved resource is <strong>WASTED</strong>: nobody else can use it.',
    'A <strong>5th user</strong> arrives… but there are <strong>no free slots</strong>: slots 1 and 3 are idle but <strong>reserved</strong>! → 5th user <strong>BLOCKED</strong>. With circuits capacity is a hard ceiling: 4 slots = 4 users, not one more even with room to spare.',
  ],
  packSteps: [
    '<strong>Packet</strong> switching (the Internet): <strong>no reservation</strong>. Users split their data into packets that <strong>share the link on demand</strong> (statistical multiplexing). When few transmit, each one uses MORE than its share.',
    'Since traffic is <strong>bursty</strong> and rarely does everyone transmit at once, you can <strong>admit MANY more users</strong> than slots. Here 6 are already connected and the link copes because they almost never overlap.',
    'Every now and then <strong>several overlap</strong>: packets are <strong>queued</strong> in the link buffer and wait their turn (<strong>d_queue</strong> appears). That is the price of not reserving: possible congestion and variable delay.',
    'If the burst is very large and the buffer fills up, some packet is <strong>dropped</strong> (TCP resends it). But on average, with bursty traffic, packet switching <strong>supports more than three times the users</strong> with the same perceived performance.',
  ],
  circDone:
    '<strong>Circuits</strong>: reserved resources = guaranteed bandwidth, but <strong>waste</strong> during silences and a <strong>hard ceiling</strong> on users. Try the <strong>Packets</strong> mode to see the contrast.',
  packDone:
    '<strong>Packets</strong>: statistical multiplexing = <strong>many more people</strong> with bursty traffic, in exchange for possible <strong>congestion, queues and losses</strong>. No reservation, no guarantees: the Internet’s bet.',
  idle: 'Press Play. Look at the quantitative argument too: the same 1 Mbps link carries 10 users with circuits and 35 with packets.',
};

/* SVG geometry: users on the left wired into the multiplexer, the shared link to its right */
const W = 600;
const H = 250;
const USER_X = 34;
const MUX_X = 220;
const MUX_W = 52;
const MUX_H = 110;
const PIPE_X0 = 290;
const PIPE_X1 = 590;
const PIPE_Y = 128;
const PIPE_H = 40;
const CELL_H = 28;
const SLOT_PITCH = 64; // a TDM slot on the belt
const PKT_PITCH = 40; // a packet on the belt

@Component({
  selector: 'app-switching-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StepControls, StepFooter],
  template: `
    <div class="anim">
      <div class="head">
        <div class="titles">
          <div class="title">{{ t().title }}</div>
          <div class="caption">{{ t().caption }}</div>
        </div>
        <div class="controls">
          <div class="seg" role="group" [attr.aria-label]="t().mode">
            <button type="button" [class.on]="mode() === 'circ'" [attr.aria-pressed]="mode() === 'circ'" (click)="setMode('circ')">{{ t().circ }}</button>
            <button type="button" [class.on]="mode() === 'pack'" [attr.aria-pressed]="mode() === 'pack'" (click)="setMode('pack')">{{ t().pack }}</button>
          </div>
          <app-step-controls [anim]="this" />
        </div>
      </div>

      <div class="board">
        <div class="stage">
          <svg [attr.viewBox]="'0 0 ' + w + ' ' + h" role="img" [attr.aria-label]="t().diagram">
            <defs>
              <clipPath [attr.id]="clipId"><rect [attr.x]="pipeX0" [attr.y]="pipeY - pipeH / 2" [attr.width]="pipeX1 - pipeX0" [attr.height]="pipeH" rx="8" /></clipPath>
            </defs>

            <!-- users, wired to the multiplexer -->
            @for (u of users(); track u.i) {
              <g class="user" [attr.data-st]="u.st">
                <path class="wire" [attr.d]="wire(u.y)" />
                <circle class="node" [attr.cx]="userX" [attr.cy]="u.y" r="15" />
                <text class="u-name" [attr.x]="userX" [attr.y]="u.y + 4">u{{ u.i }}</text>
                <text class="u-st" [attr.x]="userX + 22" [attr.y]="u.y - 6">{{ u.label }}</text>
                @if (u.st === 'dead') {
                  <path class="cross" [attr.d]="'M' + (muxX - 16) + ' ' + (muxCy(u.y) - 6) + ' l12 12 m0 -12 l-12 12'" />
                }
              </g>
            }

            <!-- the multiplexer: in packet mode, its buffer -->
            <g class="mux" [attr.data-st]="muxSt()">
              <rect [attr.x]="muxX" [attr.y]="pipeY - muxH / 2" [attr.width]="muxW" [attr.height]="muxH" rx="8" />
              <text class="m-l" [attr.x]="muxX + muxW / 2" [attr.y]="pipeY - muxH / 2 - 7">{{ mode() === 'circ' ? t().muxBox : t().buffer }}</text>
              @if (mode() === 'circ') {
                <text class="m-tdm" [attr.x]="muxX + muxW / 2" [attr.y]="pipeY + 4">TDM</text>
              } @else {
                @for (k of bufCells; track k) {
                  <rect class="cell" [class.full]="k < packQueue()" [attr.x]="muxX + 9" [attr.y]="pipeY + muxH / 2 - 10 - (k + 1) * 11" [attr.width]="muxW - 18" height="8" rx="2" />
                }
              }
            </g>
            @if (packDrop()) {
              <g class="drop">
                <rect [attr.x]="muxX + muxW / 2 - 22" [attr.y]="pipeY - muxH / 2 - 44" width="44" height="18" rx="3" />
                <text [attr.x]="muxX + muxW / 2" [attr.y]="pipeY - muxH / 2 - 31">DROP</text>
              </g>
            }

            <!-- the shared link: a belt carrying TDM slots or packets -->
            <text class="p-l" [attr.x]="(pipeX0 + pipeX1) / 2" [attr.y]="pipeY - pipeH / 2 - 9">{{ t().link }} · 1 Mbps</text>
            <rect class="pipe" [attr.x]="pipeX0" [attr.y]="pipeY - pipeH / 2" [attr.width]="pipeX1 - pipeX0" [attr.height]="pipeH" rx="8" />
            <g [attr.clip-path]="'url(#' + clipId + ')'">
              <g class="belt" [class.run]="playing()" [style.--period]="belt().period + 'px'" [style.animation-duration.s]="2.6 / speed()">
                @for (c of belt().cells; track $index) {
                  <g class="cellp" [attr.data-k]="c.u === null ? 'empty' : 'full'">
                    <rect [attr.x]="c.x" [attr.y]="pipeY - cellH / 2" [attr.width]="c.w" [attr.height]="cellH" rx="4" />
                    <text [attr.x]="c.x + c.w / 2" [attr.y]="pipeY + 4">{{ c.u === null ? '∅' : 'u' + c.u }}</text>
                  </g>
                }
              </g>
            </g>
            <text class="p-sub" [attr.x]="(pipeX0 + pipeX1) / 2" [attr.y]="pipeY + pipeH / 2 + 16">{{ mode() === 'circ' ? t().tdm : t().mux }}</text>
          </svg>
        </div>

        <div class="side">
          <div class="calc">
            <div class="chead">{{ t().calcHead }}</div>
            <div class="cline" [innerHTML]="t().calcLine"></div>
            <div class="ccmp">
              <div class="cc" [class.on]="mode() === 'circ'">
                <span class="cct">{{ t().circLow }}</span>
                <span class="ccv">10 <small>{{ t().users }}</small></span>
                <span class="ccn">{{ t().circNote }}</span>
              </div>
              <div class="cc" [class.on]="mode() === 'pack'">
                <span class="cct">{{ t().packLow }}</span>
                <span class="ccv win">35 <small>{{ t().users }}</small></span>
                <span class="ccn" [innerHTML]="t().packNote"></span>
              </div>
            </div>
            <div class="cnote" [innerHTML]="t().calcNote"></div>
          </div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps().length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .stage { flex: 1; min-width: 0; }
    svg { display: block; width: 100%; height: auto; }

    .wire { fill: none; stroke: var(--st-link); stroke-width: 2; transition: stroke 0.2s; }
    .node { fill: var(--w-card); stroke: var(--st-idle-line); stroke-width: 2; transition: fill 0.2s, stroke 0.2s; }
    .u-name { fill: var(--text); font: 800 11px Consolas, monospace; text-anchor: middle; }
    /* a halo in the stage colour masks the wires that bend up behind the label */
    .u-st { fill: var(--st-idle); font-size: 10px; font-weight: 700; paint-order: stroke; stroke: var(--w-stage); stroke-width: 4px; stroke-linejoin: round; }
    .user[data-st='act'] .wire { stroke: var(--st-act); }
    .user[data-st='act'] .node { fill: var(--st-act-bg); stroke: var(--st-act); }
    .user[data-st='act'] .u-st { fill: var(--st-act-fg); }
    .user[data-st='dead'] .wire { stroke: var(--st-dead); stroke-dasharray: 4 4; }
    .user[data-st='dead'] .node { fill: var(--st-dead-bg); stroke: var(--st-dead); }
    .user[data-st='dead'] .u-st { fill: var(--st-dead-fg); }
    .user[data-st='idle'] .node { opacity: 0.7; }
    .cross { stroke: var(--st-dead); stroke-width: 3; stroke-linecap: round; }

    .mux rect { fill: var(--w-card); stroke: var(--st-idle-line); stroke-width: 1.5; }
    .mux[data-st='wait'] > rect { stroke: var(--st-wait); }
    .mux[data-st='dead'] > rect { stroke: var(--st-dead); }
    .m-l { fill: var(--st-idle); font-size: 10px; font-weight: 700; text-anchor: middle; letter-spacing: 0.06em; text-transform: uppercase; }
    .m-tdm { fill: var(--text-dim); font: 800 11px Consolas, monospace; text-anchor: middle; }
    .mux .cell { fill: var(--w-stage); stroke: var(--w-line); stroke-width: 1; }
    .mux .cell.full { fill: var(--st-wait-bg); stroke: var(--st-wait); }
    .drop rect { fill: var(--st-dead-bg); stroke: var(--st-dead); stroke-width: 1.5; }
    .drop text { fill: var(--st-dead-fg); font: 800 10px Consolas, monospace; text-anchor: middle; }

    .pipe { fill: var(--w-stage); stroke: var(--st-idle-line); stroke-width: 1.5; }
    .p-l { fill: var(--st-idle); font-size: 10px; font-weight: 700; text-anchor: middle; letter-spacing: 0.06em; text-transform: uppercase; }
    .p-sub { fill: var(--st-idle); font-size: 10px; text-anchor: middle; }
    /* paused, it stays where it was instead of going back to the start */
    .belt { animation: sw-belt 2.6s linear infinite paused; }
    .belt.run { animation-play-state: running; }
    @keyframes sw-belt { from { transform: translateX(0); } to { transform: translateX(var(--period)); } }
    .cellp rect { stroke-width: 1.5; }
    .cellp[data-k='full'] rect { fill: var(--st-act-bg); stroke: var(--st-act); }
    .cellp[data-k='full'] text { fill: var(--st-act-fg); }
    /* a slot reserved for a user who is silent: held, waiting, wasted */
    .cellp[data-k='empty'] rect { fill: var(--st-wait-bg); stroke: var(--st-wait); stroke-dasharray: 4 3; }
    .cellp[data-k='empty'] text { fill: var(--st-wait-fg); }
    .cellp text { font: 800 11px Consolas, monospace; text-anchor: middle; }

    @media (prefers-reduced-motion: reduce) {
      .belt { animation: none; }
      .wire, .node { transition: none; }
    }

    .side { width: 288px; flex-shrink: 0; }
    .calc { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 12px; height: 100%; display: flex; flex-direction: column; }
    .chead { font-size: 0.64rem; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 8px; }
    .cline { font-size: 0.76rem; color: var(--text); line-height: 1.5; margin-bottom: 10px; }
    .cline ::ng-deep b { color: var(--text); }
    .ccmp { display: flex; gap: 8px; }
    .cc { flex: 1; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 3px; text-align: center; opacity: 0.55; transition: opacity 0.3s, border-color 0.3s; }
    .cc.on { opacity: 1; border-color: var(--st-act); }
    .cct { font-size: 0.68rem; color: var(--st-idle); }
    .ccv { font-family: Consolas, monospace; font-size: 1.5rem; font-weight: 800; color: var(--text); }
    .ccv.win { color: var(--st-ok-fg); }
    .ccv small { font-size: 0.5rem; color: var(--st-idle); }
    .ccn { font-size: 0.58rem; color: var(--st-idle); line-height: 1.35; }
    .cnote { margin-top: auto; padding-top: 10px; font-size: 0.68rem; color: var(--text-dim); line-height: 1.5; }
    .cnote ::ng-deep b { color: var(--st-ok-fg); }

    @media (max-width: 760px) { .board { flex-direction: column; } .side { width: 100%; } }
    /* on a phone the diagram keeps a readable size and its box scrolls sideways */
    @media (max-width: 720px) {
      .stage { overflow-x: auto; }
      svg { min-width: 560px; }
    }
  `,
})
export class SwitchingDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly mode = signal<'circ' | 'pack'>('circ');
  readonly steps = computed(() => (this.mode() === 'circ' ? CIRC_STEPS : PACK_STEPS));

  protected stepCount(): number {
    return this.steps().length;
  }
  protected override stepTravel(): number {
    return 500;
  }
  protected override stepDwell(): number {
    return 3600;
  }

  setMode(m: 'circ' | 'pack'): void {
    if (m === this.mode()) return;
    this.mode.set(m);
    this.reset();
  }

  private curCirc(): CircStep | null {
    const i = this.index();
    if (this.mode() !== 'circ') return null;
    if (this.finished()) return CIRC_STEPS[CIRC_STEPS.length - 1];
    return i >= 0 ? CIRC_STEPS[i] : null;
  }
  private curPack(): PackStep | null {
    const i = this.index();
    if (this.mode() !== 'pack') return null;
    if (this.finished()) return PACK_STEPS[PACK_STEPS.length - 1];
    return i >= 0 ? PACK_STEPS[i] : null;
  }

  readonly w = W;
  readonly h = H;
  readonly userX = USER_X;
  readonly muxX = MUX_X;
  readonly muxW = MUX_W;
  readonly muxH = MUX_H;
  readonly pipeX0 = PIPE_X0;
  readonly pipeX1 = PIPE_X1;
  readonly pipeY = PIPE_Y;
  readonly pipeH = PIPE_H;
  readonly cellH = CELL_H;
  readonly bufCells = [0, 1, 2, 3, 4, 5, 6, 7];
  /** the belt's clip path needs a document-wide id */
  readonly clipId = 'sw-clip-' + Math.random().toString(36).slice(2, 8);

  readonly users = computed(() => {
    const t = this.t();
    const started = this.index() >= 0;
    const circ = this.mode() === 'circ';
    const s = circ ? this.curCirc() : this.curPack();
    const n = circ ? 4 : 6;
    const active: boolean[] = s?.active ?? Array(n).fill(false);
    const blocked = circ ? (this.curCirc()?.blockedUser ?? null) : null;
    const count = n + (blocked !== null ? 1 : 0);
    const gap = circ ? 44 : 36;
    const y0 = PIPE_Y - ((circ ? 5 : n) - 1) * gap / 2;
    const out: { i: number; y: number; st: string; label: string }[] = [];
    for (let i = 0; i < count; i++) {
      const isBlocked = i === blocked;
      const on = !isBlocked && active[i];
      const st = isBlocked ? 'dead' : on ? 'act' : 'idle';
      const label = !started ? '' : isBlocked ? t.blockedLow : on ? (circ ? t.talkingLow : t.sendsLow) : t.silentLow;
      out.push({ i, y: y0 + i * gap, st, label });
    }
    return out;
  });

  /** the wire from a user into the multiplexer's side */
  wire(y: number): string {
    const x0 = USER_X + 15;
    const x1 = MUX_X;
    const y1 = this.muxCy(y);
    const dx = x1 - x0;
    return `M${x0} ${y} C${x0 + dx * 0.55} ${y} ${x1 - dx * 0.4} ${y1} ${x1} ${y1}`;
  }
  /** where a user's wire enters the multiplexer: spread along its side */
  muxCy(y: number): number {
    return PIPE_Y + (y - PIPE_Y) * 0.32;
  }

  readonly muxSt = computed(() => (this.packDrop() ? 'dead' : this.packQueue() > 2 ? 'wait' : 'idle'));

  /** what the belt carries: the TDM frame repeated, or the packets of the active users */
  readonly belt = computed(() => {
    const cells: { x: number; w: number; u: number | null }[] = [];
    if (this.mode() === 'circ') {
      const slots = this.circSlots();
      const period = slots.length * SLOT_PITCH;
      for (let k = -slots.length; k < 3 * slots.length; k++) {
        const j = ((k % slots.length) + slots.length) % slots.length;
        cells.push({ x: PIPE_X0 + 6 + k * SLOT_PITCH, w: SLOT_PITCH - 6, u: slots[j] });
      }
      return { cells, period };
    }
    const act = (this.curPack()?.active ?? []).map((a, i) => (a ? i : -1)).filter((i) => i >= 0);
    const seq = act.length ? act : [];
    const len = seq.length ? seq.length * Math.ceil(8 / seq.length) : 8;
    const period = len * PKT_PITCH;
    for (let k = -len; k < 2 * len; k++) {
      const j = ((k % len) + len) % len;
      if (!seq.length) continue;
      cells.push({ x: PIPE_X0 + 6 + k * PKT_PITCH, w: PKT_PITCH - 8, u: seq[j % seq.length] });
    }
    return { cells, period };
  });

  circSlots(): (number | null)[] {
    return this.curCirc()?.slots ?? [0, 1, 2, 3];
  }
  anyWaste(): boolean {
    return !!this.curCirc()?.waste;
  }
  packQueue(): number {
    return this.curPack()?.queue ?? 0;
  }
  packDrop(): boolean {
    return !!this.curPack()?.drop;
  }

  readonly statusMsg = computed(() => {
    const t = this.t();
    const circ = this.mode() === 'circ';
    if (this.finished()) return circ ? t.circDone : t.packDone;
    const i = this.index();
    if (i < 0) return t.idle;
    return (circ ? t.circSteps : t.packSteps)[i];
  });

  ngOnDestroy(): void {
    this.destroy();
  }
}
