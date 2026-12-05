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
    msg: 'Conmutación de <strong>circuitos</strong> (telefonía clásica): el enlace se parte en <strong>slots de tiempo fijos (TDM)</strong> — uno por usuario. Acá hay 4 slots para 4 usuarios. Antes de hablar, cada uno <strong>reserva</strong> su slot.',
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
    active: [true, false, true, false, false, true], queue: 2, admitted: 6,
  },
  {
    msg: 'De vez en cuando <strong>varios coinciden</strong>: los paquetes se <strong>encolan</strong> en el buffer del enlace y esperan su turno (aparece <strong>d_queue</strong>). Es el precio de no reservar: posible congestión y demora variable.',
    active: [true, true, true, true, false, true], queue: 5, admitted: 6,
  },
  {
    msg: 'Si la ráfaga es muy grande y el buffer se llena, algún paquete se <strong>descarta</strong> (lo repone TCP). Pero en promedio, con tráfico a ráfagas, packet switching <strong>soporta más del triple de usuarios</strong> con la misma performance percibida.',
    active: [true, true, true, true, true, true], queue: 6, admitted: 6, drop: true,
  },
];

const ES = {
  ...COMMON_ES,
  title: 'Conmutación de circuitos vs paquetes',
  caption: 'Reservar recursos (garantizado pero desperdiciado) vs compartir on-demand (eficiente, sin garantías).',
  circ: 'Circuitos',
  pack: 'Paquetes',
  user: 'user',
  talking: 'HABLA',
  silent: 'EN SILENCIO',
  blocked: 'BLOQUEADO',
  link: 'enlace compartido',
  tdm: 'trama TDM (4 slots fijos)',
  queue: 'cola del enlace',
  mux: 'multiplexación estadística (on-demand)',
  calcHead: 'El argumento cuantitativo',
  calcLine: 'enlace <b>1 Mbps</b> · cada usuario <b>100 kbps</b> pero activo solo el <b>10%</b> del tiempo',
  circLow: 'circuitos',
  packLow: 'paquetes',
  users: 'usuarios',
  circNote: 'reserva fija 100 kbps c/u',
  packNote: 'P(&gt;10 activos a la vez) ≈ 0,0004',
  calcNote: 'Con paquetes entran <b>3,5× más usuarios</b> con la misma performance percibida — a cambio de no dar garantías.',
  circSteps: CIRC_STEPS.map((s) => s.msg),
  packSteps: PACK_STEPS.map((s) => s.msg),
  circDone:
    '<strong>Circuitos</strong>: recursos reservados = garantía de ancho de banda, pero <strong>desperdicio</strong> en los silencios y un <strong>techo rígido</strong> de usuarios. Probá el modo <strong>Paquetes</strong> para ver el contraste.',
  packDone:
    '<strong>Paquetes</strong>: multiplexación estadística = <strong>mucha más gente</strong> con tráfico a ráfagas, a cambio de <strong>congestión, colas y pérdidas</strong> posibles. Sin reserva, sin garantías: la apuesta de Internet.',
  idle: 'Presioná Reproducir. Mirá el panel de la derecha: el mismo enlace de 1 Mbps banca 10 usuarios con circuitos y 35 con paquetes.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'Circuit vs packet switching',
  caption: 'Reserving resources (guaranteed but wasted) vs sharing on demand (efficient, no guarantees).',
  circ: 'Circuits',
  pack: 'Packets',
  user: 'user',
  talking: 'TALKING',
  silent: 'SILENT',
  blocked: 'BLOCKED',
  link: 'shared link',
  tdm: 'TDM frame (4 fixed slots)',
  queue: 'link queue',
  mux: 'statistical multiplexing (on demand)',
  calcHead: 'The quantitative argument',
  calcLine: '<b>1 Mbps</b> link · each user <b>100 kbps</b> but active only <b>10%</b> of the time',
  circLow: 'circuits',
  packLow: 'packets',
  users: 'users',
  circNote: 'fixed 100 kbps reservation each',
  packNote: 'P(&gt;10 active at once) ≈ 0.0004',
  calcNote: 'With packets <b>3.5× more users</b> fit with the same perceived performance — in exchange for no guarantees.',
  circSteps: [
    '<strong>Circuit</strong> switching (classic telephony): the link is split into <strong>fixed time slots (TDM)</strong> — one per user. Here there are 4 slots for 4 users. Before talking, each one <strong>reserves</strong> its slot.',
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
  idle: 'Press Play. Look at the panel on the right: the same 1 Mbps link carries 10 users with circuits and 35 with packets.',
};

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
          <!-- usuarios -->
          <div class="users">
            @for (u of users(); track u.i) {
              <div class="user" [class.active]="u.active" [class.blocked]="u.blocked">
                <span class="uname">{{ t().user }} {{ u.i }}</span>
                <span class="chip" [class.act]="u.active && !u.blocked" [class.dead]="u.blocked">{{ u.blocked ? t().blocked : u.active ? t().talking : t().silent }}</span>
              </div>
            }
          </div>

          <!-- enlace -->
          <div class="linkwrap">
            <div class="linkcap">{{ t().link }}</div>
            @if (mode() === 'circ') {
              <div class="tdm">
                @for (s of circSlots(); track $index) {
                  <div class="tslot" [class.filled]="s !== null" [class.wasted]="s === null && anyWaste()">
                    {{ s === null ? '∅' : 'u' + s }}
                  </div>
                }
                <div class="tdmlab">{{ t().tdm }}</div>
              </div>
            } @else {
              <div class="pipe">
                <div class="qlabel">{{ t().queue }}</div>
                <div class="qslots">
                  @for (k of [0,1,2,3,4,5,6,7]; track k) {
                    <div class="pslot" [class.full]="k < packQueue()"></div>
                  }
                  @if (packDrop()) { <span class="chip dead">DROP</span> }
                </div>
                <div class="muxlab">{{ t().mux }}</div>
              </div>
            }
          </div>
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
    .stage { flex: 1; min-width: 0; padding: 14px; gap: 14px; }
    .users { display: flex; gap: 8px; flex-wrap: wrap; }
    .user { display: flex; flex-direction: column; align-items: center; gap: 4px; background: var(--w-card); border: 1.5px solid var(--st-idle-line); border-radius: 8px; padding: 6px 8px; min-width: 60px; transition: border-color 0.25s, background 0.25s, opacity 0.25s; }
    .user.active { border-color: var(--st-act); background: var(--st-act-bg); }
    .user.blocked { border-color: var(--st-dead); background: var(--st-dead-bg); }
    .user:not(.active):not(.blocked) { opacity: 0.5; }
    .uname { font-size: 0.66rem; font-family: Consolas, monospace; color: var(--text); font-weight: 700; }
    .user .chip { font-size: 0.56rem; padding: 1px 6px; }

    .linkwrap { border: 1px dashed var(--st-idle-line); border-radius: 10px; padding: 12px; }
    .linkcap { font-size: 0.64rem; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); text-align: center; margin-bottom: 8px; }
    .tdm { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; justify-content: center; }
    .tslot { width: 60px; height: 42px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-family: Consolas, monospace; font-weight: 800; font-size: 0.95rem; border: 2px solid var(--w-line); background: var(--w-card); color: var(--st-idle); transition: border-color 0.3s, background 0.3s; }
    .tslot.filled { border-color: var(--st-act); background: var(--st-act-bg); color: var(--st-act-fg); }
    /* a slot reserved for a user who is silent: held, waiting, wasted */
    .tslot.wasted { border-color: var(--st-wait); border-style: dashed; background: var(--st-wait-bg); color: var(--st-wait-fg); }
    .tdmlab, .muxlab { width: 100%; text-align: center; font-size: 0.62rem; color: var(--st-idle); margin-top: 6px; }

    .pipe { display: flex; flex-direction: column; align-items: center; gap: 6px; }
    .qlabel { font-size: 0.66rem; color: var(--st-idle); }
    .qslots { display: flex; gap: 4px; align-items: center; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 8px; padding: 8px; position: relative; }
    .pslot { width: 22px; height: 26px; border-radius: 4px; background: var(--w-stage); border: 1px solid var(--w-line); transition: background 0.3s, border-color 0.3s; }
    .pslot.full { background: var(--st-wait); border-color: var(--st-wait-fg); }
    .qslots .chip { margin-left: 6px; }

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

  readonly users = computed(() => {
    if (this.mode() === 'circ') {
      const s = this.curCirc();
      const active = s?.active ?? [false, false, false, false];
      const arr = [0, 1, 2, 3].map((i) => ({ i, active: active[i], blocked: false }));
      if (s?.blockedUser != null) arr.push({ i: s.blockedUser, active: false, blocked: true });
      return arr;
    }
    const s = this.curPack();
    const active = s?.active ?? Array(6).fill(false);
    return [0, 1, 2, 3, 4, 5].map((i) => ({ i, active: active[i], blocked: false }));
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
