import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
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

interface CdnStep {
  from: Pos;
  to: Pos;
  text: string;
  color?: string;
  msg: string;
  static?: boolean;
  choose?: boolean; // a partir de acá, el cluster cercano queda "elegido"
}

const PC: Pos = { x: 11, y: 80 };
const LOCAL: Pos = { x: 32, y: 34 };
const AUTH: Pos = { x: 66, y: 12 };
const KING: Pos = { x: 66, y: 56 };
const NEAR: Pos = { x: 44, y: 86 };
const FAR: Pos = { x: 85, y: 82 };
/** where a message stops, in px from the centre of a node, so as not to cover it */
const spot = (p: Pos) => (p === AUTH ? 46 : p === NEAR ? -58 : -46);

const STEPS: CdnStep[] = [
  {
    from: PC, to: PC, text: 'video.netcinema.com/6Y7B23V', static: true,
    msg: 'Querés ver un video de <strong>NetCinema</strong>. Pero NetCinema no reparte los videos él mismo: <strong>contrató a KingCDN</strong>, que tiene clusters replicados por todo el mundo. ¿Cómo llegás al cluster correcto? Con DNS.',
  },
  {
    from: PC, to: LOCAL, text: '¿A de video.netcinema.com?',
    msg: 'Consulta <strong>recursiva</strong> al Local DNS, como siempre.',
  },
  {
    from: LOCAL, to: AUTH, text: '¿A de video.netcinema.com?',
    msg: 'El Local resuelve iterativamente (root → TLD → …) hasta el <strong>authoritative de NetCinema</strong>.',
  },
  {
    from: AUTH, to: LOCAL, text: 'CNAME: a1105.kingcdn.com',
    msg: '<strong>Acá está el truco</strong>: el authoritative NO devuelve una IP. Devuelve un <strong>CNAME</strong>: un alias que apunta a un nombre <strong>del dominio de la CDN</strong>. Con eso, NetCinema le "pasa la posta" a KingCDN.',
  },
  {
    from: LOCAL, to: KING, text: '¿A de a1105.kingcdn.com?',
    msg: 'La resolución sigue, pero ahora contra el <strong>DNS de KingCDN</strong>, que es de la CDN y puede decidir qué responder.',
  },
  {
    from: KING, to: KING, text: 'eligiendo cluster…', static: true, choose: true,
    msg: 'El DNS de la CDN mira <strong>la IP del resolver que pregunta</strong> (asume que estás cerca de tu resolver) + <strong>mediciones en tiempo real</strong> de carga y demora… y elige el cluster <strong>PARA VOS</strong>: el cercano, no el del otro continente.',
  },
  {
    from: KING, to: LOCAL, text: 'A: 190.2.14.25 (cluster cercano)',
    msg: 'Responde con la IP del <strong>cluster elegido</strong>. Es DNS haciendo, de paso, <strong>balanceo de carga global</strong>. (Algunas CDNs usan además IP anycast: la misma IP anunciada por BGP desde muchos puntos.)',
  },
  {
    from: LOCAL, to: PC, text: 'A: 190.2.14.25',
    msg: 'El Local cachea (con TTL corto, para poder re-balancear) y entrega. El browser ni se enteró de toda la delegación.',
  },
  {
    from: PC, to: NEAR, text: 'TCP + GET manifest',
    msg: 'Conexión TCP directa con el cluster cercano y pedido del <strong>manifest</strong>: el archivo que describe en qué <strong>tasas de bits</strong> está codificado el video y dónde está cada chunk.',
  },
  {
    from: NEAR, to: PC, text: 'chunks DASH', color: 'var(--st-ok)',
    msg: '<strong>DASH</strong>: el CLIENTE mide su ancho de banda y pide, <strong>chunk a chunk</strong>, la versión que puede bancar en ese momento. La inteligencia está en el cliente → alcanza con servidores HTTP comunes y atraviesa NATs sin drama.',
  },
];

const ES = {
  ...COMMON_ES,
  title: 'CDN: DNS + CNAME eligiendo el servidor por vos',
  caption: 'Cómo un video de NetCinema termina saliendo del cluster de KingCDN más cercano a tu casa.',
  pc: 'Tu PC',
  localSub: 'resolver del ISP',
  king: 'DNS de KingCDN',
  kingSub: 'decide el cluster',
  near: 'Cluster cercano',
  nearSub: '190.2.14.25 · a 8 ms',
  picked: 'ELEGIDO',
  far: 'Cluster lejano',
  farSub: 'otro continente · 180 ms',
  dropped: 'DESCARTADO',
  texts: STEPS.map((s) => s.text),
  steps: STEPS.map((s) => s.msg),
  done: '<strong>La cadena completa</strong>: CNAME delega en la CDN → el DNS de la CDN elige el cluster por cercanía y carga → DASH adapta la calidad chunk a chunk. Dos filosofías de despliegue: <strong>enter deep</strong> (miles de clusters chicos dentro de los ISPs, como Akamai) vs <strong>bring home</strong> (clusters grandes en IXPs, como Limelight).',
  idle: 'Presioná Reproducir y prestá atención al paso del CNAME: es el momento exacto en que NetCinema le pasa el control a la CDN.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'CDN: DNS + CNAME choosing the server for you',
  caption: "How a NetCinema video ends up coming out of the KingCDN cluster closest to your home.",
  pc: 'Your PC',
  localSub: "ISP’s resolver",
  king: "KingCDN’s DNS",
  kingSub: 'picks the cluster',
  near: 'Nearby cluster',
  nearSub: '190.2.14.25 · 8 ms away',
  picked: 'CHOSEN',
  far: 'Distant cluster',
  farSub: 'another continent · 180 ms',
  dropped: 'DISCARDED',
  texts: [
    'video.netcinema.com/6Y7B23V',
    'A for video.netcinema.com?',
    'A for video.netcinema.com?',
    'CNAME: a1105.kingcdn.com',
    'A for a1105.kingcdn.com?',
    'choosing a cluster…',
    'A: 190.2.14.25 (nearby cluster)',
    'A: 190.2.14.25',
    'TCP + GET manifest',
    'DASH chunks',
  ],
  steps: [
    'You want to watch a <strong>NetCinema</strong> video. But NetCinema does not serve the videos itself: <strong>it hired KingCDN</strong>, which has replicated clusters all over the world. How do you reach the right cluster? With DNS.',
    '<strong>Recursive</strong> query to the Local DNS, as always.',
    "The Local resolves iteratively (root → TLD → …) down to <strong>NetCinema’s authoritative</strong>.",
    "<strong>Here is the trick</strong>: the authoritative does NOT return an IP. It returns a <strong>CNAME</strong>: an alias pointing to a name <strong>in the CDN’s domain</strong>. With that, NetCinema \"hands the baton\" to KingCDN.",
    "Resolution continues, but now against <strong>KingCDN’s DNS</strong>, which belongs to the CDN and can decide what to answer.",
    "The CDN’s DNS looks at <strong>the IP of the resolver asking</strong> (it assumes you are close to your resolver) + <strong>real-time measurements</strong> of load and delay… and picks the cluster <strong>FOR YOU</strong>: the nearby one, not the one on another continent.",
    'It answers with the IP of the <strong>chosen cluster</strong>. It is DNS doing <strong>global load balancing</strong> on the side. (Some CDNs also use IP anycast: the same IP announced over BGP from many points.)',
    'The Local caches it (with a short TTL, so it can re-balance) and delivers it. The browser never even noticed all the delegation.',
    'A direct TCP connection with the nearby cluster and a request for the <strong>manifest</strong>: the file that describes at which <strong>bit rates</strong> the video is encoded and where each chunk is.',
    '<strong>DASH</strong>: the CLIENT measures its bandwidth and requests, <strong>chunk by chunk</strong>, the version it can handle at that moment. The intelligence is in the client → plain HTTP servers are enough and it gets through NATs without trouble.',
  ],
  done: '<strong>The whole chain</strong>: the CNAME delegates to the CDN → the CDN’s DNS picks the cluster by proximity and load → DASH adapts the quality chunk by chunk. Two deployment philosophies: <strong>enter deep</strong> (thousands of small clusters inside ISPs, like Akamai) vs <strong>bring home</strong> (large clusters at IXPs, like Limelight).',
  idle: 'Press Play and pay attention to the CNAME step: it is the exact moment NetCinema hands control over to the CDN.',
};

@Component({
  selector: 'app-cdn-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StepControls, StepFooter, KeepInside],
  template: `
    <div class="anim">
      <div class="head">
        <div class="titles">
          <div class="title">{{ t().title }}</div>
          <div class="caption">{{ t().caption }}</div>
        </div>
        <div class="controls">
          <app-step-controls [anim]="this" />
        </div>
      </div>

      <div class="canvas">
        <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
          <line [attr.x1]="pc.x" [attr.y1]="pc.y" [attr.x2]="local.x" [attr.y2]="local.y" />
          <line [attr.x1]="local.x" [attr.y1]="local.y" [attr.x2]="auth.x" [attr.y2]="auth.y" />
          <line [attr.x1]="local.x" [attr.y1]="local.y" [attr.x2]="king.x" [attr.y2]="king.y" />
          <line [attr.x1]="pc.x" [attr.y1]="pc.y" [attr.x2]="near.x" [attr.y2]="near.y" />
          <line class="dim" [attr.x1]="king.x" [attr.y1]="king.y" [attr.x2]="near.x" [attr.y2]="near.y" />
          <line class="dim" [attr.x1]="king.x" [attr.y1]="king.y" [attr.x2]="far.x" [attr.y2]="far.y" />
        </svg>

        <div class="node pcn" [class.active]="active(pc)" [style.left.%]="pc.x" [style.top.%]="pc.y">
          <strong>{{ t().pc }}</strong><small>browser</small>
        </div>
        <div class="node localn" [class.active]="active(local)" [style.left.%]="local.x" [style.top.%]="local.y">
          <strong>Local DNS</strong><small>{{ t().localSub }}</small>
        </div>
        <div class="node authn" [class.active]="active(auth)" [style.left.%]="auth.x" [style.top.%]="auth.y">
          <strong>Auth. NetCinema</strong><small>dns.netcinema.com</small>
        </div>
        <div class="node kingn" [class.active]="active(king)" [style.left.%]="king.x" [style.top.%]="king.y">
          <strong>{{ t().king }}</strong><small>{{ t().kingSub }}</small>
        </div>
        <div class="node nearn" [class.chosen]="chosen()" [class.active]="active(near)" [style.left.%]="near.x" [style.top.%]="near.y">
          <strong>{{ t().near }}</strong><small>{{ t().nearSub }}</small>
          @if (chosen()) {
            <span class="chip ok">{{ t().picked }}</span>
          }
        </div>
        <div class="node farn" [class.dimmed]="chosen()" [style.left.%]="far.x" [style.top.%]="far.y">
          <strong>{{ t().far }}</strong><small>{{ t().farSub }}</small>
          @if (chosen()) {
            <span class="chip dead">{{ t().dropped }}</span>
          }
        </div>

        @if (card(); as c) {
          <div appKeepInside class="qcard" [style.left.%]="c.x" [style.top.%]="c.y" [style.margin-top.px]="c.dy"
               [style.border-color]="c.color">
            {{ c.text }}
          </div>
        }
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .canvas {
      position: relative; min-height: 360px;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden;
    }
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wires line { stroke: var(--st-link); stroke-width: 1.5; stroke-dasharray: 4 3; vector-effect: non-scaling-stroke; }
    .wires line.dim { stroke: var(--w-line); }

    .node {
      position: absolute; transform: translate(-50%, -50%); z-index: 2;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      border-radius: 10px; padding: 7px 11px; min-width: 110px; background: var(--w-card); border: 1.5px solid var(--st-idle-line);
      transition: box-shadow 0.25s, border-color 0.25s, opacity 0.4s;
    }
    .node strong { font-size: 0.76rem; color: var(--text); }
    .node small { font-size: 0.6rem; color: var(--st-idle); }
    .node.active { border-color: var(--st-act); background: var(--st-act-bg); }
    .node.chosen { border-color: var(--st-ok); background: var(--st-ok-bg); }
    .node.dimmed { opacity: 0.45; }
    .node .chip { margin-top: 4px; }

    .qcard {
      position: absolute; transform: translate(-50%, -50%); z-index: 3;
      background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px;
      padding: 5px 9px; font-family: Consolas, monospace; font-size: 0.68rem; color: var(--text);
      white-space: nowrap;
    }

    @media (max-width: 640px) {
      .node { min-width: 0; }
      .node.farn { width: max-content; max-width: 106px; }
    }
  `,
})
export class CdnDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly pc = PC;
  readonly local = LOCAL;
  readonly auth = AUTH;
  readonly king = KING;
  readonly near = NEAR;
  readonly far = FAR;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(i: number): number {
    return STEPS[i].static ? 500 : 1400;
  }
  protected override stepDwell(i: number): number {
    return 3100;
  }

  readonly card = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return null;
    const s = STEPS[i];
    const p = this.ease(this.progress());
    return {
      text: this.t().texts[i],
      color: s.color ?? 'var(--st-act)',
      x: s.from.x + (s.to.x - s.from.x) * p,
      y: s.from.y + (s.to.y - s.from.y) * p,
      dy: spot(s.from) + (spot(s.to) - spot(s.from)) * p,
    };
  });

  readonly chosen = computed(() => {
    const i = this.index();
    if (this.finished()) return true;
    if (i < 0) return false;
    const chooseIdx = STEPS.findIndex((s) => s.choose);
    return i > chooseIdx || (i === chooseIdx && this.progress() >= 1);
  });

  active(p: Pos): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    const s = STEPS[i];
    return (s.from.x === p.x && s.from.y === p.y) || (s.to.x === p.x && s.to.y === p.y);
  }

  readonly statusMsg = computed(() => {
    const t = this.t();
    if (this.finished()) return t.done;
    const i = this.index();
    if (i < 0) return t.idle;
    return t.steps[i];
  });

  private ease(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  ngOnDestroy(): void {
    this.destroy();
  }
}
