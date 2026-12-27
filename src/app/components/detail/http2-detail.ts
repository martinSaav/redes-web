import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  signal,
} from '@angular/core';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { Icon } from '../kit/icon';

/*
 * Carrera HTTP/1.1 vs HTTP/2 sobre UNA conexión persistente.
 * Recursos: foto.jpg (8 unidades), style.css (1), app.js (1).
 * H1: en serie → css/js esperan detrás de la foto (HOL de aplicación).
 * H2: frames intercalados → los chicos terminan enseguida.
 */

const T_END = 10; // "unidades de tiempo" totales: las dos páginas pesan lo mismo y terminan juntas
const SPEED_BASE = 0.9; // unidades por segundo a 1×

interface Bar {
  name: string;
  total: number;
  progress: number; // 0..1
  doneAt: number | null;
}

function h1Progress(t: number): [number, number, number] {
  return [Math.min(t / 8, 1), Math.max(0, Math.min(t - 8, 1)), Math.max(0, Math.min(t - 9, 1))];
}

function h2Progress(t: number): [number, number, number] {
  // 3 streams activos → 1/3 del enlace cada uno; css y js terminan en t=3 y la foto se queda con todo
  const each = Math.min(t, 3) / 3;
  return [Math.min((each + Math.max(0, t - 3)) / 8, 1), each, each];
}

const ANNS: { t: number; text: string }[] = [
  { t: 0, text: 'Misma página, misma conexión TCP, mismo ancho de banda. Arriba <strong>HTTP/1.1</strong> (objetos en serie), abajo <strong>HTTP/2</strong> (frames binarios intercalados). ¡Carrera!' },
  { t: 1.2, text: 'En <strong>HTTP/1.1</strong> la foto grande va PRIMERA y ocupa la conexión entera. En <strong>HTTP/2</strong> los tres streams avanzan a la vez: cada uno recibe frames intercalados.' },
  { t: 3, text: '<strong>HTTP/2: css y js YA TERMINARON</strong> (t=3). La página ya puede renderizar y ejecutar. En HTTP/1.1 siguen en CERO, bloqueados detrás de la foto: eso es <strong>head-of-line blocking</strong>.' },
  { t: 8, text: 'Recién ahora (t=8) HTTP/1.1 terminó la foto y empieza con css… El workaround histórico era abrir 6 conexiones paralelas por dominio ("hacer trampa" al reparto de congestión de TCP).' },
];

const ES = {
  ...COMMON_ES,
  title: 'HTTP/1.1 vs HTTP/2: la carrera del head-of-line blocking',
  caption: 'Tres objetos (una foto pesada + css + js) por UNA conexión. Mirá quién puede renderizar antes.',
  waiting: 'esperando',
  ready: 'listo',
  photo: 'foto.jpg',
  h1: 'HTTP/1.1 · persistente',
  h1Sub: 'un objeto por vez, en orden: el grande al frente bloquea',
  h2: 'HTTP/2 · multiplexado',
  h2Sub: 'los mensajes se parten en FRAMES que se intercalan (rayitas)',
  anns: ANNS.map((a) => a.text),
  done: '<strong>Las dos páginas terminan juntas</strong> (t=10): el ancho de banda es el que es, y la foto hasta llegó después. La diferencia es que los recursos <strong>chicos y críticos llegaron 3× antes</strong>. HTTP/2 arregla así el HOL <em>de aplicación</em> (multiplexación, priorización y server push), pero sigue arriba de TCP: <strong>una pérdida frena TODOS los streams</strong>, porque TCP entrega en orden. Ese HOL de transporte lo resuelve <strong>HTTP/3 sobre QUIC</strong>, que retransmite por stream.',
  idle: 'Presioná Reproducir y mirá los recursos chicos: en HTTP/1.1 esperan detrás de la foto; en HTTP/2 terminan enseguida.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'HTTP/1.1 vs HTTP/2: the head-of-line blocking race',
  caption: 'Three objects (a heavy photo + css + js) over ONE connection. See which one can render first.',
  waiting: 'waiting',
  ready: 'done',
  photo: 'photo.jpg',
  h1: 'HTTP/1.1 · persistent',
  h1Sub: 'one object at a time, in order: the big one in front blocks',
  h2: 'HTTP/2 · multiplexed',
  h2Sub: 'messages are split into FRAMES that interleave (stripes)',
  anns: [
    'Same page, same TCP connection, same bandwidth. On top <strong>HTTP/1.1</strong> (objects in series), below <strong>HTTP/2</strong> (interleaved binary frames). Race!',
    'In <strong>HTTP/1.1</strong> the big photo goes FIRST and takes the whole connection. In <strong>HTTP/2</strong> the three streams advance at once: each one gets interleaved frames.',
    '<strong>HTTP/2: css and js ARE ALREADY DONE</strong> (t=3). The page can already render and run. In HTTP/1.1 they are still at ZERO, blocked behind the photo: that is <strong>head-of-line blocking</strong>.',
    'Only now (t=8) has HTTP/1.1 finished the photo and starts on the css… The historical workaround was opening 6 parallel connections per domain ("cheating" on TCP’s congestion sharing).',
  ],
  done: '<strong>Both pages finish together</strong> (t=10): the bandwidth is what it is, and the photo even arrived later. The difference is that the <strong>small, critical resources arrived 3× earlier</strong>. That is how HTTP/2 fixes <em>application-level</em> HOL (multiplexing, prioritization and server push), but it still runs over TCP: <strong>one loss stalls ALL the streams</strong>, because TCP delivers in order. That transport-level HOL is solved by <strong>HTTP/3 over QUIC</strong>, which retransmits per stream.',
  idle: 'Press Play and watch the small resources: in HTTP/1.1 they wait behind the photo; in HTTP/2 they finish right away.',
};

@Component({
  selector: 'app-http2-detail',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="anim">
      <div class="head">
        <div class="titles">
          <div class="title">{{ t().title }}</div>
          <div class="caption">{{ t().caption }}</div>
        </div>
        <div class="controls">
          <button type="button" class="btn primary" (click)="toggle()">
            @if (playing()) {
              <app-icon name="pause" /> {{ t().pause }}
            } @else if (finished()) {
              <app-icon name="reset" /> {{ t().replay }}
            } @else {
              <app-icon name="play" /> {{ t().play }}
            }
          </button>
          <button type="button" class="btn icon" (click)="reset()" [title]="t().reset" [attr.aria-label]="t().reset">
            <app-icon name="reset" />
          </button>
          <div class="seg" role="group" [attr.aria-label]="t().speed">
            @for (s of speedOptions; track s) {
              <button type="button" [class.on]="speed() === s" [attr.aria-pressed]="speed() === s" (click)="speed.set(s)">{{ dec(s) }}×</button>
            }
          </div>
          <div class="clock">t = {{ clock() }}</div>
        </div>
      </div>

      <div class="lanes">
        @for (lane of lanes(); track lane.title) {
          <div class="lane">
            <div class="lhead">
              <strong>{{ lane.title }}</strong>
              <small>{{ lane.sub }}</small>
            </div>
            @for (b of lane.bars; track b.name) {
              <div class="brow">
                <span class="bname">{{ b.name }}</span>
                <div class="btrack" [class.striped]="lane.shared">
                  <div class="bfill" [class.full]="b.doneAt !== null" [style.width.%]="b.progress * 100"></div>
                </div>
                <span class="bdone" [class.ok]="b.doneAt !== null">
                  {{ b.doneAt !== null ? t().ready + ' t=' + b.doneAt : b.progress > 0 ? '…' : t().waiting }}
                </span>
              </div>
            }
          </div>
        }
      </div>

      <div class="status" [class.done]="finished()" [class.idle]="tU() === 0 && !playing()">
        <span [innerHTML]="statusMsg()"></span>
      </div>
    </div>
  `,
  styles: `
    .clock { font-family: Consolas, monospace; font-size: 0.82rem; color: var(--text); background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 8px; padding: 6px 10px; min-width: 70px; text-align: center; }

    .lanes { display: flex; flex-direction: column; gap: 12px; }
    .lane { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 12px; }
    .lhead { display: flex; align-items: baseline; gap: 10px; margin-bottom: 10px; }
    .lhead strong { color: var(--text); font-size: 0.92rem; }
    .lhead small { color: var(--text-dim); font-size: 0.72rem; }
    .brow { display: grid; grid-template-columns: 110px 1fr 110px; gap: 10px; align-items: center; margin-bottom: 7px; }
    .bname { font-family: Consolas, monospace; font-size: 0.74rem; color: var(--text); text-align: right; }
    .btrack { height: 18px; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 5px; overflow: hidden; position: relative; }
    /* interleaved frames: the stripes show the link being shared */
    .btrack.striped::after {
      content: ''; position: absolute; inset: 0;
      background: repeating-linear-gradient(90deg, transparent 0 6px, var(--w-stage) 6px 9px);
      pointer-events: none;
    }
    .bfill { height: 100%; background: var(--st-act); transition: none; }
    .bfill.full { background: var(--st-ok); }
    .bdone { font-family: Consolas, monospace; font-size: 0.7rem; color: var(--st-idle); }
    .bdone.ok { color: var(--st-ok-fg); font-weight: 700; }

    /* on a phone the bars need the room */
    @media (max-width: 640px) {
      .lhead { flex-direction: column; gap: 0; }
      .brow { grid-template-columns: 70px 1fr 72px; gap: 8px; }
    }
  `,
})
export class Http2Detail implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly speedOptions = [0.5, 1, 2];
  readonly speed = signal(1);
  readonly playing = signal(false);
  readonly finished = signal(false);
  readonly tU = signal(0); // tiempo en "unidades"

  private rafId = 0;
  private lastTs = 0;

  dec(n: number | string): string {
    return String(n).replace('.', this.t().decimal);
  }
  clock(): string {
    return this.dec(this.tU().toFixed(1));
  }

  readonly lanes = computed(() => {
    const tx = this.t();
    const t = this.tU();
    const [j1, c1, s1] = h1Progress(t);
    const [j2, c2, s2] = h2Progress(t);
    const bar = (name: string, p: number, doneT: number): Bar => ({
      name,
      total: 0,
      progress: p,
      doneAt: p >= 1 ? doneT : null,
    });
    return [
      {
        title: tx.h1,
        sub: tx.h1Sub,
        shared: false,
        bars: [bar(tx.photo, j1, 8), bar('style.css', c1, 9), bar('app.js', s1, 10)],
      },
      {
        title: tx.h2,
        sub: tx.h2Sub,
        shared: t > 0 && t < 3, // three streams taking turns on the link
        bars: [bar(tx.photo, j2, 10), bar('style.css', c2, 3), bar('app.js', s2, 3)],
      },
    ];
  });

  readonly statusMsg = computed(() => {
    const tx = this.t();
    const t = this.tU();
    if (this.finished()) return tx.done;
    if (t === 0 && !this.playing()) return tx.idle;
    let cur = tx.anns[0];
    ANNS.forEach((a, i) => {
      if (a.t <= t) cur = tx.anns[i];
    });
    return cur;
  });

  toggle(): void {
    this.playing() ? this.pause() : this.play();
  }
  play(): void {
    if (this.finished()) {
      this.finished.set(false);
      this.tU.set(0);
    }
    this.playing.set(true);
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }
  pause(): void {
    this.playing.set(false);
    cancelAnimationFrame(this.rafId);
  }
  reset(): void {
    this.pause();
    this.finished.set(false);
    this.tU.set(0);
  }

  private readonly tick = (now: number): void => {
    if (!this.playing()) return;
    const dt = Math.max(0, Math.min(now - this.lastTs, 100)) / 1000;
    this.lastTs = now;
    const nt = this.tU() + dt * SPEED_BASE * this.speed();
    if (nt >= T_END) {
      this.tU.set(T_END);
      this.finished.set(true);
      this.pause();
      return;
    }
    this.tU.set(nt);
    this.rafId = requestAnimationFrame(this.tick);
  };

  ngOnDestroy(): void {
    cancelAnimationFrame(this.rafId);
  }
}
