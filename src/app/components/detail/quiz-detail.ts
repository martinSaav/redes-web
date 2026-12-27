import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../../i18n';
import { Icon } from '../kit/icon';

export interface Question {
  sec: string;
  q: string;
  options: string[];
  correct: number;
  explain: string;
}

/** the Spanish bank also says which topic of its section (by position) explains each question */
interface BankQuestion extends Question {
  topic: number;
}

/** site section of each `sec` */
const SLUGS: Record<string, string> = {
  Fundamentos: 'fundamentos',
  Aplicación: 'aplicacion',
  Transporte: 'transporte',
  'Red · data': 'red-data',
  'Red · control': 'red-control',
  Enlace: 'enlace',
  Inalámbrica: 'wireless',
  Seguridad: 'seguridad',
};

const QUESTIONS: BankQuestion[] = [
  /* ---------- Fundamentos ---------- */
  {
    sec: 'Fundamentos',
    topic: 2,
    q: '¿Cuál es la diferencia entre forwarding y routing?',
    options: [
      'Forwarding: pasar el paquete de la entrada a la salida de un router. Routing: calcular el camino completo.',
      'Forwarding: calcular el camino completo. Routing: pasar el paquete de la entrada a la salida de un router.',
      'Forwarding: mover paquetes dentro de un mismo AS. Routing: mover paquetes entre dos AS distintos.',
      'Forwarding: lo que hace el host al mandar un paquete. Routing: lo que hace cada switch del camino.',
    ],
    correct: 0,
    explain: 'Forwarding = acción local en nanosegundos (data plane). Routing = proceso global que arma la tabla (control plane). El routing arma lo que el forwarding consulta.',
  },
  {
    sec: 'Fundamentos',
    topic: 4,
    q: 'De los 4 retardos nodales, ¿cuál es el ÚNICO variable y causa del jitter?',
    options: [
      'd_queue (encolamiento).',
      'd_trans (transmisión, L/R).',
      'd_prop (propagación).',
      'd_proc (procesamiento).',
    ],
    correct: 0,
    explain: 'd_queue depende de la intensidad de tráfico La/R: cuando tiende a 1, la cola explota de forma no lineal. Trampa: d_trans=L/R depende de la banda (no de la distancia) y d_prop de la distancia.',
  },
  {
    sec: 'Fundamentos',
    topic: 3,
    q: 'En conmutación de paquetes, "store-and-forward" significa que el router…',
    options: [
      'Espera a recibir el paquete completo antes de empezar a reenviarlo.',
      'Empieza a reenviar los primeros bits mientras todavía recibe el resto.',
      'Guarda una copia de cada paquete hasta que el destino lo confirma.',
      'Reserva lugar para el paquete en todos los routers antes de reenviarlo.',
    ],
    correct: 0,
    explain: 'Cada salto suma un retardo L/R por esperar el paquete entero. Es lo opuesto a circuitos, que reservan recursos con FDM/TDM.',
  },
  /* ---------- Aplicación ---------- */
  {
    sec: 'Aplicación',
    topic: 6,
    q: '¿Qué protocolo de transporte usa DNS habitualmente y por qué?',
    options: [
      'UDP: son consultas cortas y se evita el handshake.',
      'TCP: una respuesta perdida dejaría al host sin la IP.',
      'ICMP: DNS es un protocolo de control, igual que ping.',
      'Ninguno: las consultas viajan directamente sobre IP.',
    ],
    correct: 0,
    explain: 'DNS usa UDP/53 (pasa a TCP para respuestas grandes o transferencias de zona). Es la pregunta trampa clásica del oral.',
  },
  {
    sec: 'Aplicación',
    topic: 2,
    q: 'HTTP es un protocolo…',
    options: [
      'Sin estado: si hace falta recordar al cliente, se usan cookies.',
      'Con estado: el servidor web recuerda los pedidos de cada cliente.',
      'Con estado: lo mantiene TCP mientras dura la conexión.',
      'Sin estado en HTTP/1.1, pero con estado a partir de HTTP/2.',
    ],
    correct: 0,
    explain: 'HTTP es stateless: el servidor no recuerda pedidos previos por sí mismo. Las cookies aportan el estado del lado de la aplicación.',
  },
  {
    sec: 'Aplicación',
    topic: 6,
    q: 'En DNS, la diferencia entre consulta recursiva e iterativa es…',
    options: [
      'Recursiva: el servidor consultado resuelve todo. Iterativa: contesta a qué servidor preguntarle después.',
      'Recursiva: contesta a qué servidor preguntarle después. Iterativa: el servidor consultado resuelve todo.',
      'Recursiva: va por TCP y la contesta el root. Iterativa: va por UDP y la contesta el servidor DNS local.',
      'Recursiva: pregunta por varios nombres a la vez. Iterativa: pregunta por un solo nombre en cada consulta.',
    ],
    correct: 0,
    explain: 'El host suele pedir de forma recursiva a su DNS local; ese local hace consultas iterativas hacia root → TLD → authoritative.',
  },
  /* ---------- Transporte ---------- */
  {
    sec: 'Transporte',
    topic: 0,
    q: '¿Para qué sirve el número de puerto?',
    options: [
      'Para identificar a qué proceso del host van los datos.',
      'Para identificar a qué host de la red van los datos.',
      'Para elegir por qué interfaz del router sale el paquete.',
      'Para indicar en qué orden se entregan los segmentos.',
    ],
    correct: 0,
    explain: 'La IP identifica el host; el puerto, el proceso. UDP demultiplexa por (IP,puerto) destino; TCP por la 4-tupla completa.',
  },
  {
    sec: 'Transporte',
    topic: 4,
    q: 'En TCP, el número de ACK indica…',
    options: [
      'El próximo byte que el receptor espera.',
      'El último byte que el receptor recibió.',
      'El último segmento que llegó en orden.',
      'Los bytes libres en el buffer del receptor.',
    ],
    correct: 0,
    explain: 'ACK acumulativo = próximo byte esperado. Trampa frecuente: NO es "el último byte recibido".',
  },
  {
    sec: 'Transporte',
    topic: 7,
    q: '¿Qué controla rwnd y qué controla cwnd?',
    options: [
      'rwnd evita saturar al receptor; cwnd evita saturar la red.',
      'rwnd evita saturar la red; cwnd evita saturar al receptor.',
      'Las dos evitan saturar la red, una por sentido.',
      'rwnd limita la tasa; cwnd cuenta las pérdidas.',
    ],
    correct: 0,
    explain: 'La tasa se limita por min(rwnd, cwnd). No confundir flujo (problema del receptor) con congestión (problema de la red).',
  },
  {
    sec: 'Transporte',
    topic: 9,
    q: 'Durante slow start, cwnd crece…',
    options: [
      'De forma exponencial: se duplica en cada RTT.',
      'De forma lineal: suma 1 MSS en cada RTT.',
      'De un salto: pasa directo al valor de ssthresh.',
      'No crece: queda fija hasta la primera pérdida.',
    ],
    correct: 0,
    explain: 'Slow start = crecimiento exponencial; superado ssthresh pasa a congestion avoidance (lineal, AIMD).',
  },
  /* ---------- Red · data ---------- */
  {
    sec: 'Red · data',
    topic: 7,
    q: '¿Qué hace un router IPv6 con un datagrama que no entra en el enlace de salida?',
    options: [
      'Lo descarta y le avisa al origen con un mensaje ICMPv6.',
      'Lo fragmenta, y lo reensambla el host de destino.',
      'Lo fragmenta, y lo reensambla el router siguiente.',
      'Lo descarta sin avisar, y TCP lo retransmite tal como estaba.',
    ],
    correct: 0,
    explain: 'Manda un "Packet Too Big" y el origen reenvía los datos en datagramas más chicos. En IPv6 solo el origen puede fragmentar: sacarles ese trabajo a los routers acelera el reenvío. Trampa: en IPv4 el router sí fragmenta.',
  },
  {
    sec: 'Red · data',
    topic: 6,
    q: '¿En qué orden van los cuatro mensajes de DHCP?',
    options: [
      'Discover, offer, request, ACK.',
      'Discover, request, offer, ACK.',
      'Request, offer, discover, ACK.',
      'Offer, discover, request, ACK.',
    ],
    correct: 0,
    explain: 'El cliente busca un servidor (discover), los servidores ofrecen una IP (offer), el cliente elige una oferta (request) y ese servidor la confirma (ACK). El discover y el request salen con IP de origen 0.0.0.0 y van por broadcast, porque el cliente todavía no tiene dirección.',
  },
  {
    sec: 'Red · data',
    topic: 5,
    q: 'En NAT, ¿qué reescribe el router de borde en un paquete que sale a Internet?',
    options: [
      'La IP y el puerto de origen.',
      'La IP y el puerto de destino.',
      'La IP de origen, pero nunca el puerto.',
      'Solo el TTL, como cualquier otro router.',
    ],
    correct: 0,
    explain: 'También guarda el par en su tabla, para poder deshacer el cambio cuando llega la respuesta. NAT mapea (IP privada, puerto) ↔ (IP pública, puerto). Trampa: rompe el principio end-to-end y complica las conexiones entrantes.',
  },
  /* ---------- Red · control ---------- */
  {
    sec: 'Red · control',
    topic: 0,
    q: 'En Dijkstra, cuando un nodo entra a N′, su costo D…',
    options: [
      'Ya es definitivo: es el del camino de menor costo.',
      'Todavía puede bajar si aparece un camino mejor.',
      'Pasa a infinito hasta la iteración siguiente.',
      'Se recalcula cada vez que entra otro nodo a N′.',
    ],
    correct: 0,
    explain: 'Se agrega siempre el de menor D fuera de N′, y ese valor ya es óptimo; después solo se relajan los que quedan afuera.',
  },
  {
    sec: 'Red · control',
    topic: 6,
    q: 'En BGP, ¿para qué sirve iBGP si ya existe eBGP?',
    options: [
      'Para pasarles a los routers internos las rutas aprendidas de otros AS.',
      'Para calcular los caminos más cortos entre los routers internos del AS.',
      'Para intercambiar rutas con un AS vecino sin pasar por un router de borde.',
      'Para elegir el AS vecino que cobra menos por llevar el tráfico.',
    ],
    correct: 0,
    explain: 'eBGP conecta routers de borde de AS distintos; iBGP conecta routers del mismo AS y reparte adentro lo que se aprendió afuera. Trampa: iBGP no reemplaza a OSPF, que es el que calcula los caminos internos.',
  },
  {
    sec: 'Red · control',
    topic: 6,
    q: '"Hot-potato routing" (papa caliente) significa…',
    options: [
      'Sacar el paquete del AS propio por la salida de menor costo interno.',
      'Elegir la salida que da el menor costo total, sumando todos los AS.',
      'Retener el paquete en el AS propio hasta que baje la congestión.',
      'Repartir los paquetes en partes iguales entre las salidas del AS propio.',
    ],
    correct: 0,
    explain: 'Papa caliente: minimizar mi costo interno, aunque el camino total termine siendo más largo.',
  },
  {
    sec: 'Red · control',
    topic: 9,
    q: 'En SDN, ¿quién calcula las tablas de reenvío de los routers?',
    options: [
      'Un controlador remoto, que se las instala a cada uno.',
      'Cada router, con los LSA que recibe de sus vecinos.',
      'El administrador, que las carga a mano en cada router.',
      'Un router elegido entre todos, que se las copia al resto.',
    ],
    correct: 0,
    explain: 'El control plane sale de los routers y pasa a un controlador que ve toda la red; los routers solo hacen forwarding con lo que les instala (por ejemplo, con OpenFlow). Ojo: el controlador es uno en lo lógico, pero suele correr en varios servidores para tolerar fallas.',
  },
  /* ---------- Enlace ---------- */
  {
    sec: 'Enlace',
    topic: 4,
    q: '¿Para qué sirve ARP?',
    options: [
      'Para averiguar la MAC que corresponde a una IP de la misma subred.',
      'Para averiguar la MAC que corresponde a una IP de cualquier red.',
      'Para averiguar la IP que corresponde a un nombre de dominio.',
      'Para conseguir una IP al conectarse a la red por primera vez.',
    ],
    correct: 0,
    explain: 'ARP resuelve IP→MAC en el enlace local. Trampa: la MAC destino cambia salto a salto; la IP destino final NO.',
  },
  {
    sec: 'Enlace',
    topic: 6,
    q: 'Un switch de capa 2 arma su tabla aprendiendo…',
    options: [
      'La MAC de origen de cada trama que le llega.',
      'La MAC de destino de cada trama que le llega.',
      'La IP de origen de cada datagrama que reenvía.',
      'Las tablas que le mandan los switches vecinos.',
    ],
    correct: 0,
    explain: 'Aprende por MAC origen y el puerto por el que llegó; si no conoce la MAC destino, inunda (flooding) por todos los puertos menos el de entrada.',
  },
  {
    sec: 'Enlace',
    topic: 3,
    q: 'En CSMA/CD, tras la n-ésima colisión, K se sortea en…',
    options: [
      '{0, 1, …, 2^min(n,10) − 1}.',
      '{1, 2, …, 2^min(n,10) + 1}.',
      '{0, 1, …, 2·min(n,10) − 1}.',
      '{0, 1, …, min(n,10)² − 1}.',
    ],
    correct: 0,
    explain: 'Backoff exponencial binario: se espera K×512 tiempos de bit. Tras 16 intentos se abandona la trama.',
  },
  /* ---------- Inalámbrica ---------- */
  {
    sec: 'Inalámbrica',
    topic: 4,
    q: 'WiFi usa CSMA/CA (avoidance) en vez de CD porque…',
    options: [
      'Mientras transmite, una estación casi no puede oír a las demás.',
      'En el aire las colisiones son demasiado raras para detectarlas.',
      'El AP le da un turno a cada estación y nunca hay colisiones.',
      'Para detectar colisiones habría que mandar un ACK por cada trama.',
    ],
    correct: 0,
    explain: 'Su propia señal tapa a las demás, y además puede haber terminales ocultos → conviene EVITAR (ACKs y RTS/CTS opcional) en vez de detectar.',
  },
  {
    sec: 'Inalámbrica',
    topic: 3,
    q: 'El problema del "terminal oculto" ocurre cuando…',
    options: [
      'Dos estaciones que no se oyen entre sí transmiten a la vez al mismo AP.',
      'Dos estaciones que se oyen entre sí empiezan a transmitir justo a la vez.',
      'Una estación no encuentra la red porque el AP no difunde su SSID.',
      'Una estación queda fuera del alcance del AP y pierde la asociación con él.',
    ],
    correct: 0,
    explain: 'A y C están fuera de alcance mutuo y colisionan EN el AP. RTS/CTS con el vector NAV reserva el medio y lo mitiga.',
  },
  /* ---------- Seguridad ---------- */
  {
    sec: 'Seguridad',
    topic: 2,
    q: 'En el esquema híbrido (ej. TLS), ¿para qué se usa la criptografía asimétrica?',
    options: [
      'Para autenticar y acordar la clave de sesión.',
      'Para cifrar todos los datos de la sesión.',
      'Para calcular el MAC de cada registro.',
      'Para comprimir los datos antes de cifrarlos.',
    ],
    correct: 0,
    explain: 'Asimétrica (lenta) para el handshake y la clave; simétrica (rápida) para el grueso de los datos. Lo mejor de los dos mundos.',
  },
  {
    sec: 'Seguridad',
    topic: 5,
    q: 'Un certificado digital vincula…',
    options: [
      'Una identidad con su clave pública.',
      'Una identidad con su clave privada.',
      'Una clave pública con su clave privada.',
      'Un nombre de dominio con su dirección IP.',
    ],
    correct: 0,
    explain: 'La CA firma el certificado; el cliente valida la cadena hasta una raíz de confianza. Es lo que frena el man-in-the-middle.',
  },
  {
    sec: 'Seguridad',
    topic: 5,
    q: '¿Qué propiedades aporta HMAC?',
    options: [
      'Integridad y autenticación del origen.',
      'Integridad y confidencialidad.',
      'Integridad y no repudio del emisor.',
      'Confidencialidad y autenticación del origen.',
    ],
    correct: 0,
    explain: 'HMAC = hash con clave: detecta modificaciones y autentica al emisor. Trampa: NO cifra (sin confidencialidad) ni da no-repudio (eso lo da la firma con clave privada).',
  },

  /* ================= AMPLIACIÓN ================= */

  /* ---------- Fundamentos ---------- */
  {
    sec: 'Fundamentos',
    topic: 4,
    q: 'Un enlace satelital tiene MUCHO ancho de banda pero el RTT es de ~500 ms. ¿Qué retardo domina?',
    options: [
      'La propagación: depende de la distancia.',
      'La transmisión: la señal tiene que llegar más lejos.',
      'El procesamiento: el satélite regenera la señal.',
      'El encolamiento: muchos comparten el enlace.',
    ],
    correct: 0,
    explain: 'La confusión clásica. d_trans = L/R es "cuánto tardás en meter el paquete al caño" (depende de R). d_prop = d/s es "cuánto tarda el caño en llevarlo" (depende de la distancia). Autopista ancha no es lo mismo que autopista corta.',
  },
  {
    sec: 'Fundamentos',
    topic: 6,
    q: '¿Hasta qué capa procesa un ROUTER, y hasta cuál un SWITCH?',
    options: [
      'Router: hasta red. Switch: hasta enlace.',
      'Router: hasta transporte. Switch: hasta red.',
      'Router: hasta red. Switch: solo la capa física.',
      'Los dos hasta red, porque los dos reenvían.',
    ],
    correct: 0,
    explain: 'Los hosts implementan las 4 capas. El router necesita la IP para rutear, así que llega a capa 3. El switch solo mira MACs: capa 2. Corolario: ningún dispositivo intermedio abre la capa de transporte (salvo los middleboxes, que por eso "violan" las capas).',
  },
  {
    sec: 'Fundamentos',
    topic: 3,
    q: 'Enlace de 1 Mbps, usuarios de 100 kbps activos el 10% del tiempo. ¿Cuántos entran con circuitos y cuántos con paquetes?',
    options: [
      '10 con circuitos y unos 35 con paquetes.',
      '10 con circuitos y 10 con paquetes.',
      '35 con circuitos y unos 10 con paquetes.',
      '10 con circuitos y unos 100 con paquetes.',
    ],
    correct: 0,
    explain: 'Con circuitos hay que reservar 100 kbps a cada uno todo el tiempo: entran 10. Con paquetes se aprovecha que casi nunca coinciden todos: ~35 usuarios, con probabilidad ~0,0004 de pasarse. Con 100 usuarios ya habría 10 activos en promedio y la cola explotaría. Es EL argumento a favor de la conmutación de paquetes.',
  },

  /* ---------- Aplicación ---------- */
  {
    sec: 'Aplicación',
    topic: 2,
    q: '¿Por qué HTTP es stateless (sin estado)?',
    options: [
      'Para simplificar el servidor: no tiene que recordar a cada cliente.',
      'Porque TCP ya recuerda los pedidos anteriores de cada cliente.',
      'Para cuidar la privacidad: el servidor no puede identificar al cliente.',
      'Porque cada conexión TCP lleva un solo pedido y después se cierra.',
    ],
    correct: 0,
    explain: 'Mantener estado por cliente sería caro y frágil (millones de usuarios, qué pasa si el server se cae). Sin estado, cualquier servidor sirve cualquier request. El costo: si la app necesita recordar algo, hay que agregarlo por afuera (cookies).',
  },
  {
    sec: 'Aplicación',
    topic: 3,
    q: 'Un web cache manda un GET con If-Modified-Since y el objeto NO cambió. ¿Qué responde el servidor?',
    options: [
      '304 Not Modified, sin el objeto.',
      '200 OK, con el objeto completo.',
      '304 Not Modified, con el objeto completo.',
      '204 No Content, y el caché borra su copia.',
    ],
    correct: 0,
    explain: 'Es el conditional GET. Se transfieren unos pocos bytes en lugar del objeto entero. Si hubiera cambiado, respondería 200 OK con el contenido nuevo.',
  },
  {
    sec: 'Aplicación',
    topic: 7,
    q: '¿Por qué se dice que P2P es "autoescalable"?',
    options: [
      'Cada peer que llega suma demanda, pero también capacidad de subida.',
      'Cada peer baja solo una parte del archivo, y no el archivo completo.',
      'El tracker suma servidores a medida que llegan más peers.',
      'Los peers suelen tener más ancho de banda que un servidor.',
    ],
    correct: 0,
    explain: 'En cliente-servidor D_cs crece LINEAL con N (el server sube N copias). En P2P el término es N·F/(u_s + Σu_i): N está arriba pero el denominador también crece con N, así que el tiempo se estabiliza.',
  },
  {
    sec: 'Aplicación',
    topic: 4,
    q: 'HTTP/2 resolvió el head-of-line blocking de HTTP/1.1. ¿Qué problema le QUEDÓ sin resolver?',
    options: [
      'Una pérdida en TCP frena a todos los streams.',
      'Un objeto grande frena a los chicos que vienen atrás.',
      'Hace falta una conexión TCP para cada objeto.',
      'Las respuestas salen en el orden de los pedidos.',
    ],
    correct: 0,
    explain: 'HTTP/2 intercala frames de varios streams sobre UNA conexión TCP. Pero TCP entrega en orden: si se pierde un segmento, retiene todo lo posterior. Irónicamente, con pérdidas puede andar peor que 1.1 con conexiones paralelas. Eso lo arregla HTTP/3 sobre QUIC.',
  },

  /* ---------- Transporte ---------- */
  {
    sec: 'Transporte',
    topic: 0,
    q: 'Un servidor web atiende miles de clientes en el puerto 80. ¿Cómo los distingue?',
    options: [
      'Por las IP y los puertos de origen y destino.',
      'Por el puerto de destino, distinto para cada cliente.',
      'Por la IP de origen, sin mirar los puertos.',
      'Por el número de secuencia inicial de cada conexión.',
    ],
    correct: 0,
    explain: 'TCP demultiplexa por la cuádrupla completa; UDP solo por (IP destino, puerto destino). Por eso en UDP dos clientes distintos al mismo puerto caen en el MISMO socket, y en TCP en sockets distintos (uno por accept()).',
  },
  {
    sec: 'Transporte',
    topic: 3,
    q: 'En Selective Repeat, ¿por qué la ventana debe ser MENOR O IGUAL a la mitad del espacio de números de secuencia?',
    options: [
      'Para no confundir un paquete nuevo con la retransmisión de uno viejo.',
      'Para que el receptor tenga dónde guardar los paquetes desordenados.',
      'Para que el emisor no mande más rápido de lo que aguanta la red.',
      'Para que un solo ACK acumulativo alcance para confirmar toda la ventana.',
    ],
    correct: 0,
    explain: 'Los números de secuencia se reciclan. Con una ventana mayor, emisor y receptor tendrían visiones incompatibles de dónde está la ventana y se aceptaría un duplicado como dato nuevo. Con ventana ≤ mitad del espacio, esa ambigüedad es imposible.',
  },
  {
    sec: 'Transporte',
    topic: 5,
    q: '¿Por qué TCP espera TRES ACKs duplicados para hacer fast retransmit, y no uno solo?',
    options: [
      'Porque uno solo puede deberse a que los paquetes llegaron desordenados.',
      'Porque con uno solo no se sabe cuál es el segmento que hay que retransmitir.',
      'Porque el receptor manda un solo ACK por cada tres segmentos que le llegan.',
      'Porque esperar tres ACKs tarda lo mismo que esperar el timeout.',
    ],
    correct: 0,
    explain: 'Es el compromiso entre reaccionar rápido y no retransmitir de gusto. Tres duplicados dan bastante confianza de que hubo pérdida y no un simple reordenamiento.',
  },
  {
    sec: 'Transporte',
    topic: 4,
    q: '¿Por qué el establecimiento de TCP necesita TRES mensajes y no dos?',
    options: [
      'Porque cada lado tiene que confirmar el número inicial del otro.',
      'Porque el tercero lleva los primeros datos.',
      'Porque hay que acordar la IP, el puerto y la ventana.',
      'Porque el primero se puede perder y hay que mandarlo de nuevo.',
    ],
    correct: 0,
    explain: 'TCP es full-duplex: hay un número de secuencia por sentido, y cada extremo tiene que saber que el otro recibió el suyo. Con dos mensajes el servidor nunca sabría si su ISN llegó. Además el tercer paso evita que un SYN viejo y demorado abra una conexión fantasma.',
  },
  {
    sec: 'Transporte',
    topic: 4,
    q: 'La app hace dos send() de 100 bytes por TCP. ¿Qué recibe el receptor?',
    options: [
      '200 bytes, repartidos en uno o más recv().',
      'Dos mensajes de 100 bytes, uno por cada recv().',
      'Dos bloques de 100 bytes, en cualquier orden.',
      '100 bytes; el resto llega cuando los confirma.',
    ],
    correct: 0,
    explain: 'TCP ve un flujo continuo de bytes y no conserva los límites de cada send(). Si la app necesita mensajes, tiene que delimitarlos ella (por longitud o separador). Con UDP no pasa: ahí un datagrama es un mensaje.',
  },

  /* ---------- Red · data ---------- */
  {
    sec: 'Red · data',
    topic: 4,
    q: 'Una IP matchea 138.16.0.0/16 y 138.16.5.0/24 en la tabla. ¿Cuál gana y por qué existe esa regla?',
    options: [
      'La /24: así una excepción convive con el bloque agregado.',
      'La /16: así las tablas de los routers quedan más chicas.',
      'La /24: así el paquete atraviesa menos routers en total.',
      'La que se cargó primero: así se respeta el orden de la tabla.',
    ],
    correct: 0,
    explain: 'Longest Prefix Match: gana el más específico. El ISP viejo sigue anunciando el /16 agregado, el nuevo anuncia el /24 del cliente, y como es más largo el tráfico va al lugar correcto.',
  },
  {
    sec: 'Red · data',
    topic: 3,
    q: 'En IPv4, ¿dónde se reensamblan los fragmentos de un datagrama?',
    options: [
      'En el host de destino.',
      'En cada router del camino.',
      'En el router que lo fragmentó.',
      'En el último router.',
    ],
    correct: 0,
    explain: 'Principio de mantener la complejidad en los extremos: si cada router reensamblara, debería esperar y guardar todos los fragmentos (que pueden venir por caminos distintos). Ojo: si falta UN fragmento, el destino descarta el datagrama ENTERO.',
  },
  {
    sec: 'Red · data',
    topic: 2,
    q: 'Se dice que un switching fabric crossbar es "no bloqueante". ¿Qué significa exactamente?',
    options: [
      'Un paquete solo espera si otro va a la misma salida.',
      'Un paquete nunca espera, sin importar a qué salida vaya.',
      'Un paquete solo espera si otro entró antes por el mismo puerto.',
      'Un paquete se descarta si su salida está ocupada.',
    ],
    correct: 0,
    explain: 'El matiz que se pregunta. La matriz de 2N buses permite transferencias en paralelo, pero el bus vertical de cada salida es uno solo. Cuando ese conflicto arma colas en la entrada, aparece el HOL blocking.',
  },
  {
    sec: 'Red · data',
    topic: 1,
    q: '¿Qué es el HOL blocking en un router?',
    options: [
      'El primero de la cola de entrada espera su salida y frena a los de atrás.',
      'La cola de salida se llena y el router descarta los paquetes que siguen llegando.',
      'Un paquete de prioridad alta pasa adelante y demora a los demás.',
      'Un paquete grande tarda más en salir y demora a los que van a su misma salida.',
    ],
    correct: 0,
    explain: 'Los de atrás esperan aunque su salida esté libre. Head-of-the-line es un bloqueo "por estar atrás del equivocado". Aparece con colas de ENTRADA, es decir cuando el fabric es más lento que la suma de los puertos de entrada.',
  },
  {
    sec: 'Red · data',
    topic: 1,
    q: '¿Por qué cada puerto de entrada de un router tiene su PROPIA copia de la tabla de reenvío?',
    options: [
      'Para que decida solo, sin consultar al procesador central.',
      'Para que cada puerto pueda usar rutas propias.',
      'Para que no haya que actualizarla cuando cambia una ruta.',
      'Para que cada puerto calcule las rutas que le tocan.',
    ],
    correct: 0,
    explain: 'Si todos los puertos consultaran una tabla central, el procesador sería el cuello de botella. Es la shadow copy que el procesador de ruteo le baja y le mantiene actualizada. Permite reenviar a line speed. Y ojo con la distinción: tabla de RUTEO (grande, la arma el control plane) no es lo mismo que tabla de REENVÍO (compacta, la usan los puertos).',
  },

  /* ---------- Red · control ---------- */
  {
    sec: 'Red · control',
    topic: 2,
    q: '¿Cuál es la RAÍZ del problema de count-to-infinity en distance-vector?',
    options: [
      'Un router conoce el costo de su vecino, pero no por dónde pasa ese camino.',
      'Un router conoce la topología completa de la red, pero siempre la recibe tarde.',
      'Un router avisa cuando un costo baja, pero nunca avisa cuando un costo sube.',
      'Un router conoce el camino completo, pero no el costo de cada enlace.',
    ],
    correct: 0,
    explain: 'Cuando el vecino dice "yo llego a z", el router no puede saber que ese camino pasa por él mismo. Por eso BGP no lo sufre: es PATH-vector, anuncia el AS-PATH completo, así que un AS que ve su propio ASN sabe al instante que sería un bucle. Y link-state tampoco, porque cada router conoce la topología entera.',
  },
  {
    sec: 'Red · control',
    topic: 2,
    q: 'El poisoned reverse resuelve los bucles de 2 nodos. ¿Y los de 3 o más?',
    options: [
      'No: la información falsa puede volver por un camino indirecto.',
      'Sí: alcanza con hacer más rondas de intercambio entre vecinos.',
      'Sí: cada router le anuncia infinito a todos sus vecinos.',
      'No, pero con 3 nodos o más tampoco hay count-to-infinity.',
    ],
    correct: 0,
    explain: 'El count-to-infinity es un problema ESTRUCTURAL de distance-vector, no un bug parcheable. El tope de 15 saltos de RIP no lo evita: solo hace que la cuenta termine rápido.',
  },
  {
    sec: 'Red · control',
    topic: 7,
    q: 'En la selección de ruta de BGP, ¿qué criterio va PRIMERO y qué implica?',
    options: [
      'La local-preference: decide la política de cada AS.',
      'El AS-PATH más corto: decide el camino con menos AS.',
      'El hot-potato: decide el menor costo dentro del AS.',
      'El router-id más bajo: decide la identidad del router.',
    ],
    correct: 0,
    explain: 'Orden: local-preference → AS-PATH más corto → hot-potato (IGP mínimo) → router-id. Que la política vaya primera es la idea central: el resto solo se ejecuta si la política no alcanzó para decidir.',
  },
  {
    sec: 'Red · control',
    topic: 4,
    q: 'En OSPF, ¿qué es exactamente lo que se floodea por el área?',
    options: [
      'Los enlaces de cada router, con sus costos.',
      'La tabla de reenvío de cada router.',
      'El costo mínimo de cada router a cada destino.',
      'Los caminos más cortos que calculó cada router.',
    ],
    correct: 0,
    explain: 'Es el LSA: el MAPA crudo. Todos terminan con la misma LSDB y recién ahí cada uno corre Dijkstra. La diferencia con RIP: OSPF se pasa el mapa crudo, RIP se pasa distancias ya calculadas. Por eso en OSPF un router que calcula mal solo arruina su propia tabla, mientras que en DV el error se PROPAGA por los vectores. Ojo: un costo falso anunciado en un LSA sí les llega a todos.',
  },

  /* ---------- Enlace ---------- */
  {
    sec: 'Enlace',
    topic: 4,
    q: 'A quiere mandarle a B, que está en OTRA subred. ¿Por qué MAC hace ARP?',
    options: [
      'Por la del default gateway.',
      'Por la de B.',
      'Por la del switch de su LAN.',
      'Por ninguna: usa la de broadcast.',
    ],
    correct: 0,
    explain: 'Error clásico. ARP solo resuelve IPs de la MISMA subred, porque su broadcast no sale de ella. La trama lleva MAC destino = router, pero el datagrama adentro lleva IP destino = B.',
  },
  {
    sec: 'Enlace',
    topic: 4,
    q: 'Durante el viaje de A hasta B pasando por routers (sin NAT), ¿qué direcciones cambian?',
    options: [
      'Cambian las MAC en cada salto; las IP no.',
      'Cambian las IP en cada salto; las MAC no.',
      'Cambian las MAC y las IP en cada salto.',
      'Las MAC cambian solo en el último salto.',
    ],
    correct: 0,
    explain: 'Por eso enlace es SALTO A SALTO y red es PUNTA A PUNTA. Si preguntan cuántas tramas distintas hubo: una por enlace. ¿Y datagramas? Uno solo, viajando adentro de cada una.',
  },
  {
    sec: 'Enlace',
    topic: 6,
    q: 'A un switch le llega una trama cuya MAC destino NO está en su tabla. ¿Qué hace?',
    options: [
      'La manda por todas las interfaces, menos por la que llegó.',
      'La manda por todas las interfaces, incluida la de entrada.',
      'La descarta, porque no sabe por dónde mandarla.',
      'La guarda y pregunta por ARP en qué puerto está el destino.',
    ],
    correct: 0,
    explain: 'Los 3 casos: en tabla por OTRA interfaz → reenvía solo por ahí; en tabla por la MISMA interfaz → descarta (filtering); no está → flooding. Y aprende siempre mirando la MAC ORIGEN de lo que le llega.',
  },
  {
    sec: 'Enlace',
    topic: 5,
    q: '¿Por qué la trama Ethernet tiene un payload MÍNIMO de 46 bytes?',
    options: [
      'Para poder detectar una colisión antes de terminar de transmitir.',
      'Para que entre completo el header de cualquier datagrama IP.',
      'Para que el CRC tenga bits suficientes.',
      'Para que el switch alcance a leer la MAC antes de reenviarla.',
    ],
    correct: 0,
    explain: 'Si el datagrama es más chico se rellena (padding). El máximo, 1500, es el MTU de Ethernet y de ahí sale toda la historia de la fragmentación IP.',
  },
  {
    sec: 'Enlace',
    topic: 7,
    q: 'En un enlace trunk 802.1Q entre switches, ¿quién ve las tramas etiquetadas?',
    options: [
      'Los switches: el tag se agrega al entrar al trunk y se saca al salir.',
      'Los hosts: el tag les indica a qué VLAN pertenecen.',
      'Todos los equipos: el tag acompaña a la trama hasta el destino.',
      'Solo el router: el tag le sirve para rutear entre las VLANs.',
    ],
    correct: 0,
    explain: 'El tag de 4 bytes lleva el VLAN ID de 12 bits (4094 VLANs posibles). Como agrega 4 bytes, la trama máxima pasa de 1518 a 1522.',
  },

  /* ---------- Inalámbrica ---------- */
  {
    sec: 'Inalámbrica',
    topic: 4,
    q: '¿Cuáles son las DOS razones por las que no se puede hacer CSMA/CD en el aire?',
    options: [
      'La señal propia tapa a las demás, y hay terminales ocultos.',
      'El aire tiene más ruido que el cable, y las tramas son más largas.',
      'Las estaciones se mueven, y el canal cambia todo el tiempo.',
      'Las antenas son caras, y el AP ya evita las colisiones.',
    ],
    correct: 0,
    explain: 'Mientras transmitís, tu señal tapa a la del otro. Y aunque pudieras oírla, la colisión ocurre en el RECEPTOR, no donde estás vos. Son dos razones INDEPENDIENTES y conviene decirlas separadas. Por eso 802.11 evita (CA) en vez de detectar (CD), y confirma cada trama con ACK explícito: la ausencia del ACK es la única señal de que algo falló.',
  },
  {
    sec: 'Inalámbrica',
    topic: 4,
    q: 'En CSMA/CA, si el canal se ocupa mientras el backoff va contando, ¿qué pasa con el contador?',
    options: [
      'Se congela y sigue desde ahí cuando el canal se libera.',
      'Se descarta y se sortea otro cuando el canal se libera.',
      'Sigue bajando, y transmite apenas el canal se libera.',
      'Se duplica y vuelve a empezar cuando el canal se libera.',
    ],
    correct: 0,
    explain: 'Retoma desde el mismo valor después de un DIFS. Es LA diferencia con Ethernet, donde la espera sigue corriendo aunque el canal se ocupe y solo se sortea otro valor tras otra colisión. Congelarlo da EQUIDAD: el que ya esperó mucho no vuelve al fondo de la cola.',
  },
  {
    sec: 'Inalámbrica',
    topic: 4,
    q: '¿Por qué el SIFS es más corto que el DIFS?',
    options: [
      'Para que el ACK salga antes que cualquier otra trama.',
      'Para que las tramas cortas ocupen menos tiempo el canal.',
      'Para que el receptor tenga tiempo de revisar el CRC.',
      'Para que el AP transmita antes que las estaciones.',
    ],
    correct: 0,
    explain: 'El receptor espera solo un SIFS para mandar el ACK, mientras que cualquier otro que quiera transmitir debe esperar un DIFS (más largo). Así nadie le pisa el ACK.',
  },
  {
    sec: 'Inalámbrica',
    topic: 5,
    q: 'En modo infraestructura, ¿para qué sirve la TERCERA dirección de la trama 802.11?',
    options: [
      'Para la MAC del otro lado del AP, en la red cableada.',
      'Para la MAC del AP que retransmite la trama.',
      'Para la MAC del próximo AP, por si la estación se mueve.',
      'Para la IP del destino, que el AP necesita para rutear.',
    ],
    correct: 0,
    explain: 'Sin ella, el AP no sabría a quién reenviarle la trama en la LAN. Addr1 = receptor inmediato por radio, addr2 = transmisor (para el ACK), addr3 = la otra punta. Ethernet usa 2 porque no hay puente; el AP sí lo es. Addr4 solo se usa en ad hoc.',
  },
  {
    sec: 'Inalámbrica',
    topic: 2,
    q: 'Diferencia entre scanning PASIVO y ACTIVO al asociarse a un AP:',
    options: [
      'Pasivo: el host escucha beacons. Activo: el host manda probes.',
      'Pasivo: el host manda probes. Activo: el host escucha beacons.',
      'Pasivo: el AP busca a los hosts. Activo: el host busca a los APs.',
      'Pasivo: el host prueba un canal. Activo: el host prueba todos.',
    ],
    correct: 0,
    explain: 'Activo descubre más rápido pero gasta batería y ocupa el canal. La asociación y el DHCP posteriores son idénticos en ambos. Secuencia completa: scanning → (autenticación) → asociación → DHCP.',
  },
  {
    sec: 'Inalámbrica',
    topic: 9,
    q: 'En la red celular, ¿por qué el handover no corta la conexión?',
    options: [
      'La celda nueva reserva recursos antes de que el celular deje la anterior.',
      'El celular sigue conectado a las dos celdas.',
      'El celular pide una IP nueva antes de dejar la celda anterior.',
      'La celda anterior guarda los datos hasta que el celular vuelve a conectarse.',
    ],
    correct: 0,
    explain: 'La estación base actual le pide el handover a la nueva, que reserva recursos antes del cambio. Después el S-GW redirige el camino de datos, y el celular conserva su IP. En WiFi, pasar a otro AP de la misma subred también conserva la IP y las conexiones TCP: se cortan si el AP nuevo está en otra subred.',
  },
  {
    sec: 'Inalámbrica',
    topic: 6,
    q: 'Te alejás del AP y la velocidad baja de 54 a 6 Mbps. ¿Qué pasó?',
    options: [
      'Bajó la SNR y se pasó a una modulación más lenta.',
      'Bajó la SNR y cada trama se manda varias veces.',
      'El AP repartió el canal entre más estaciones.',
      'Se cambió a un canal con menos ancho de banda.',
    ],
    correct: 0,
    explain: 'Es modulación adaptativa: una más lenta aguanta más ruido y la BER no se dispara. Con SNR alta se meten muchos bits por símbolo (64-QAM); al caer se baja a 16-QAM y luego BPSK. Es el trade-off tasa / distancia / errores.',
  },

  /* ---------- Seguridad ---------- */
  {
    sec: 'Seguridad',
    topic: 2,
    q: '¿Por qué en la práctica se usa criptografía HÍBRIDA y no solo asimétrica?',
    options: [
      'Porque la asimétrica es mucho más lenta.',
      'Porque la asimétrica es menos segura.',
      'Porque la simétrica no necesita compartir una clave.',
      'Porque la asimétrica solo sirve para firmar.',
    ],
    correct: 0,
    explain: 'La asimétrica se usa una vez, para acordar una clave de sesión, y después todo va con AES. Cada una para lo que es buena: la asimétrica resuelve la distribución de claves, la simétrica da velocidad. Es exactamente lo que hace TLS. Si preguntan cuál se usa, la respuesta es: las dos, así.',
  },
  {
    sec: 'Seguridad',
    topic: 3,
    q: 'Con el modo ECB, la imagen del pingüino cifrada se sigue reconociendo. ¿Por qué?',
    options: [
      'Porque los bloques iguales dan cifrados iguales.',
      'Porque la clave es más corta que la imagen.',
      'Porque el mismo IV se repite en todos los bloques.',
      'Porque deja sin cifrar uno de cada dos bloques.',
    ],
    correct: 0,
    explain: 'ECB cifra cada bloque por separado, así que se filtra la estructura de la imagen. CBC lo arregla encadenando: cada bloque se mezcla (XOR) con el cifrado anterior, y el primero con un IV aleatorio. Así bloques repetidos dan cifrados distintos, y el mismo mensaje cifrado dos veces se ve diferente.',
  },
  {
    sec: 'Seguridad',
    topic: 4,
    q: 'ap3.1 manda la contraseña CIFRADA. ¿Por qué igual se rompe?',
    options: [
      'Trudy graba la contraseña cifrada y la reenvía tal cual.',
      'Trudy prueba claves hasta descifrar la contraseña.',
      'Trudy falsifica la IP de origen y no necesita la contraseña.',
      'Trudy intercepta la clave y descifra la contraseña.',
    ],
    correct: 0,
    explain: 'Es un ataque de REPLAY: Trudy no necesita descifrar nada. El punto fino del tema: cifrar no alcanza si el mensaje es SIEMPRE EL MISMO. Lo arregla ap4.0 con un nonce: Bob manda un R distinto cada vez, así lo grabado no sirve. Moraleja: cifrar no es autenticar.',
  },
  {
    sec: 'Seguridad',
    topic: 5,
    q: '¿Cuál es la diferencia clave entre HMAC y firma digital?',
    options: [
      'HMAC usa una clave compartida; la firma, la privada del emisor.',
      'HMAC usa la clave privada del emisor; la firma, una compartida.',
      'HMAC cifra el mensaje completo; la firma, solo su hash.',
      'HMAC da integridad y autenticación; la firma, solo integridad.',
    ],
    correct: 0,
    explain: 'Con una clave compartida, cualquiera de los dos pudo generar el HMAC; con la privada, solo su dueño pudo firmar. Los dos dan integridad y autenticación de origen. Solo la firma da NO REPUDIO. Y ojo: ninguno de los dos da confidencialidad, no ocultan el mensaje.',
  },
  {
    sec: 'Seguridad',
    topic: 5,
    q: '¿Qué problema resuelven los certificados que la criptografía asimétrica sola no puede?',
    options: [
      'Saber que una clave pública es de quien dice ser.',
      'Mandar una clave pública sin que nadie la lea.',
      'Recuperar una clave privada que se perdió.',
      'Cifrar mensajes más largos con la clave pública.',
    ],
    correct: 0,
    explain: 'Sin esa garantía, Trudy pone su propia clave en lugar de la verdadera y hace MITM. Una CA verifica la identidad y firma un certificado X.509 (identidad + clave pública + validez + firma). El navegador lo valida siguiendo la cadena de confianza hasta una CA raíz de su trust store.',
  },
  {
    sec: 'Seguridad',
    topic: 11,
    q: 'Un atacante forja un paquete con puerto origen 80 y flag ACK, sin que exista ninguna conexión. ¿Qué firewall lo frena?',
    options: [
      'El stateful: esa conexión no está en su tabla.',
      'El stateless: rechaza los paquetes con flag ACK.',
      'Los dos: ninguno acepta el 80 como puerto de origen.',
      'Ninguno: para eso hay que revisar el contenido.',
    ],
    correct: 0,
    explain: 'El stateless evalúa cada paquete AISLADO, sin memoria: para él es idéntico a una respuesta web legítima. El stateful mantiene tabla de conexiones y solo deja entrar lo que responde a algo que la red interna inició.',
  },
  {
    sec: 'Seguridad',
    topic: 11,
    q: '¿Por qué los servidores públicos van en una DMZ y no en la red interna?',
    options: [
      'Para que, si los comprometen, la red interna siga protegida.',
      'Para que el firewall no tenga que revisar el tráfico que les llega.',
      'Para que los usuarios internos no puedan conectarse a ellos.',
      'Para que tengan IP pública, que en la red interna no se puede.',
    ],
    correct: 0,
    explain: 'La DMZ va entre dos firewalls. Es defensa en capas: se asume que lo expuesto eventualmente cae, y se limita el daño.',
  },
  {
    sec: 'Seguridad',
    topic: 9,
    q: '¿Qué rompió a WEP, y qué lección general deja?',
    options: [
      'El IV era corto y se repetía: nunca reusar un IV con la misma clave.',
      'La clave viajaba en claro: nunca mandar una clave sin cifrarla antes.',
      'Usaba AES sin encadenar los bloques: nunca cifrar por separado dos bloques iguales.',
      'No tenía clave: nunca dejar una red inalámbrica sin contraseña.',
    ],
    correct: 0,
    explain: 'El IV de 24 bits se repetía en horas, y en un cifrador de flujo eso permite cancelar la clave con un XOR. La regla de oro: NUNCA reusar un IV con la misma clave. WEP además usaba CRC-32 (lineal, no criptográfico) como integridad, así que se podía modificar el mensaje y ajustar el CRC. Y ojo: WPA protege solo el tramo hasta el AP, no reemplaza a TLS.',
  },
];

const ES = {
  title: 'Modo Quiz: autoevaluación tipo oral',
  caption: 'Filtrá por sección o rendí todas. Cada pregunta trae la trampa explicada.',
  score: 'Aciertos:',
  all: 'Todas',
  empty: 'No hay preguntas para esa sección.',
  retry: 'Reintentar',
  progress: (i: number, n: number) => `Pregunta ${i} de ${n}`,
  right: '¡Correcto!',
  almost: 'Casi…',
  result: 'Ver resultado',
  next: 'Siguiente',
  correct: 'CORRECTA',
  yours: 'TU RESPUESTA',
  missed: (n: number) => (n === 1 ? 'La que fallaste' : `Las ${n} que fallaste`),
  answerIs: 'Respuesta:',
  goTo: 'Repasar:',
  newTab: '(se abre en otra pestaña)',
  /** visible label of each section (the `sec` key is the same in both languages) */
  secs: {} as Record<string, string>,
  /** result chip, by score band */
  bands: { ready: 'LISTO PARA EL ORAL', good: 'MUY BIEN', almost: 'CASI', review: 'A REPASAR' },
  msgs: {
    ready: '¡Listo para el oral! Dominás las trampas.',
    good: 'Muy bien. Repasá las que fallaste y vas de una.',
    almost: 'Vas por buen camino: reforzá los conceptos flojos.',
    review: 'A repasar el machete y volvé a intentarlo. ¡Se puede!',
  },
};

const EN: typeof ES = {
  title: 'Quiz mode: oral-exam style self-assessment',
  caption: 'Filter by section or take them all. Every question comes with the pitfall explained.',
  score: 'Correct:',
  all: 'All',
  empty: 'There are no questions for that section.',
  retry: 'Try again',
  progress: (i, n) => `Question ${i} of ${n}`,
  right: 'Correct!',
  almost: 'Not quite…',
  result: 'See result',
  next: 'Next',
  correct: 'CORRECT',
  yours: 'YOUR ANSWER',
  missed: (n) => (n === 1 ? 'The one you missed' : `The ${n} you missed`),
  answerIs: 'Answer:',
  goTo: 'Review:',
  newTab: '(opens in a new tab)',
  secs: {
    Fundamentos: 'Fundamentals',
    Aplicación: 'Application',
    Transporte: 'Transport',
    'Red · data': 'Network · data',
    'Red · control': 'Network · control',
    Enlace: 'Link',
    Inalámbrica: 'Wireless',
    Seguridad: 'Security',
  },
  bands: { ready: 'READY FOR THE ORAL', good: 'VERY GOOD', almost: 'ALMOST', review: 'REVIEW' },
  msgs: {
    ready: 'Ready for the oral exam! You’ve mastered the pitfalls.',
    good: 'Very good. Go over the ones you missed and you’re all set.',
    almost: 'You’re on the right track: shore up the weak concepts.',
    review: 'Go back over the cheat sheet and try again. You can do it!',
  },
};

/** a second click this soon (ms) and this close (px) to the first is a double click */
const DOUBLE_MS = 500;
const DOUBLE_PX = 24;

/**
 * Drops the second click of a double click. For the buttons that change what is on the screen:
 * that click would land on whatever took their place, an option or even a link of the page.
 */
function dropSecondClick(first: MouseEvent): void {
  const drop = (e: MouseEvent) => {
    // detail is 0 for the keyboard, which clicks without a position
    if (!e.detail || Math.hypot(e.clientX - first.clientX, e.clientY - first.clientY) > DOUBLE_PX) return;
    e.preventDefault();
    e.stopPropagation();
  };
  document.addEventListener('click', drop, true);
  setTimeout(() => document.removeEventListener('click', drop, true), DOUBLE_MS);
}

/** random permutation of 0..n-1 */
function shuffled(n: number): number[] {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

@Component({
  selector: 'app-quiz-detail',
  imports: [Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="anim">
      <div class="head">
        <div class="titles">
          <div class="title">{{ t().title }}</div>
          <div class="caption">{{ t().caption }}</div>
        </div>
        <div class="score">{{ t().score }} <b>{{ score() }}</b> / {{ answeredCount() }}</div>
      </div>

      <div class="filters">
        <button type="button" class="fchip" [class.on]="filter() === 'all'" (click)="setFilter('all')">{{ t().all }} ({{ total }})</button>
        @for (s of sections; track s) {
          <button type="button" class="fchip" [class.on]="filter() === s" (click)="setFilter(s)">{{ secLabel(s) }}</button>
        }
      </div>

      @if (pool().length === 0) {
        <div class="empty">{{ t().empty }}</div>
      } @else if (finished()) {
        <div class="result">
          <span [class]="'chip ' + resultChip().cls">{{ resultChip().text }}</span>
          <div class="rscore" tabindex="-1">{{ score() }} / {{ pool().length }}</div>
          <div class="rmsg">{{ resultMsg() }}</div>
          <button type="button" class="btn" (click)="retry(); dropSecond($event)"><app-icon name="reset" /> {{ t().retry }}</button>
        </div>
        @if (missed().length) {
          <div class="missed">
            <div class="mtitle">{{ t().missed(missed().length) }}</div>
            <ol>
              @for (m of missed(); track m.i) {
                <li>
                  <div class="mq">{{ m.q }}</div>
                  <div class="ma"><b>{{ t().answerIs }}</b> {{ m.answer }}</div>
                  <!-- in another tab: leaving this page would lose the list -->
                  <a [routerLink]="['/s', m.slug]" [fragment]="'t' + m.topic" target="_blank" rel="noopener" [attr.aria-label]="t().goTo + ' ' + m.title + ' ' + t().newTab">{{ t().goTo }} {{ m.title }} ↗</a>
                </li>
              }
            </ol>
          </div>
        }
      } @else {
        <div class="progress">
          <div class="pbar"><div class="pfill" [style.width.%]="((idx()) / pool().length) * 100"></div></div>
          <span class="pnum">{{ t().progress(idx() + 1, pool().length) }}</span>
          <span class="psec">{{ secLabel(current().sec) }}</span>
        </div>

        <div class="qcard">
          <div class="qtext" tabindex="-1">{{ current().q }}</div>
          <div class="opts">
            @for (o of current().options; track $index; let i = $index) {
              <button type="button" class="opt"
                      [class.correct]="answered() && i === current().correct"
                      [class.wrong]="answered() && i === selected() && i !== current().correct"
                      [class.locked]="answered()"
                      [disabled]="answered()"
                      (click)="answer(i)">
                <span class="oletter">{{ letters[i] }}</span>
                <span class="otext">{{ o }}</span>
                @if (answered() && i === current().correct) { <span class="chip ok">{{ t().correct }}</span> }
                @if (answered() && i === selected() && i !== current().correct) { <span class="chip dead">{{ t().yours }}</span> }
              </button>
            }
          </div>

          @if (answered()) {
            <div class="explain" [class.good]="selected() === current().correct">
              <b>{{ selected() === current().correct ? t().right : t().almost }}</b>
              {{ current().explain }}
            </div>
            <div class="qactions">
              <button type="button" class="btn primary" (click)="next(); dropSecond($event)">
                {{ idx() === pool().length - 1 ? t().result : t().next }} <app-icon name="next" />
              </button>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .score { background: var(--panel-2); border: 1px solid var(--border); border-radius: 10px; padding: 7px 12px; font-size: 0.85rem; color: var(--text-dim); white-space: nowrap; }
    .score b { color: var(--text); font-size: 1.05rem; }

    .filters { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
    .fchip { background: var(--panel-2); color: var(--text-dim); border: 1px solid var(--border); border-radius: 16px; padding: 5px 12px; cursor: pointer; font-size: 0.78rem; transition: all 0.15s; }
    .fchip:hover { color: var(--text); border-color: var(--st-idle-line); }
    .fchip.on { background: var(--text); border-color: var(--text); color: var(--bg); font-weight: 700; }

    .empty { color: var(--text-dim); font-style: italic; padding: 20px; text-align: center; }

    .progress { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
    .pbar { flex: 1; min-width: 120px; height: 8px; background: var(--w-stage); border-radius: 4px; overflow: hidden; border: 1px solid var(--w-line); }
    .pfill { height: 100%; background: var(--st-act); transition: width 0.3s; }
    .pnum { font-size: 0.78rem; color: var(--text-dim); white-space: nowrap; }
    .psec { font-size: 0.72rem; color: var(--text-dim); border: 1px solid var(--st-idle-line); border-radius: 12px; padding: 2px 10px; white-space: nowrap; }

    .qcard { background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 12px; padding: 18px; }
    .qtext { font-size: 1.05rem; font-weight: 600; color: var(--text); margin-bottom: 16px; line-height: 1.4; }
    /* they take the focus from the button that brought them */
    .qtext, .rscore { outline: none; }
    .opts { display: flex; flex-direction: column; gap: 8px; }
    .opt {
      display: flex; align-items: center; gap: 12px; text-align: left;
      background: var(--panel-2); border: 1.5px solid var(--border); border-radius: 10px;
      padding: 12px 14px; cursor: pointer; color: var(--text); font-size: 0.92rem; transition: all 0.15s; width: 100%;
    }
    .opt:hover:not(.locked) { border-color: var(--text); background: var(--w-card); }
    .opt.locked { cursor: default; }
    .opt.correct { border-color: var(--st-ok); background: var(--st-ok-bg); }
    .opt.wrong { border-color: var(--st-dead); background: var(--st-dead-bg); }
    .oletter { flex-shrink: 0; width: 26px; height: 26px; border-radius: 7px; background: var(--w-stage); border: 1px solid var(--w-line); display: inline-flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.85rem; color: var(--text-dim); }
    .opt.correct .oletter { background: var(--st-ok); color: #0b1220; border-color: var(--st-ok); }
    .opt.wrong .oletter { background: var(--st-dead); color: var(--text); border-color: var(--st-dead); }
    .otext { flex: 1; line-height: 1.4; }
    /* narrow screens: the label goes under the text, which keeps its full width */
    @media (max-width: 640px) {
      .opt { flex-wrap: wrap; row-gap: 8px; }
      .otext { flex-basis: calc(100% - 38px); }
      .opt .chip { margin-left: 38px; }
    }

    .explain { margin-top: 14px; background: var(--st-dead-bg); border-left: 3px solid var(--st-dead); border-radius: 0 8px 8px 0; padding: 11px 14px; font-size: 0.88rem; line-height: 1.55; color: var(--text); }
    .explain.good { background: var(--st-ok-bg); border-left-color: var(--st-ok); }
    .explain b { color: var(--text); margin-right: 4px; }
    .qactions { display: flex; justify-content: flex-end; margin-top: 14px; }

    .result { text-align: center; padding: 30px 16px; }
    .rscore { font-size: 2rem; font-weight: 800; color: var(--text); margin: 8px 0 4px; font-family: Consolas, monospace; }
    .rmsg { color: var(--text-dim); font-size: 0.95rem; margin-bottom: 20px; }

    .missed { background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 12px; padding: 16px 18px; }
    .mtitle { font-weight: 700; color: var(--text); margin-bottom: 12px; }
    .missed ol { list-style: none; margin: 0; padding: 0; }
    .missed li { padding: 12px 0; border-top: 1px solid var(--w-line); font-size: 0.9rem; line-height: 1.45; }
    .mq { color: var(--text); font-weight: 600; }
    .ma { color: var(--text-dim); margin: 4px 0 6px; }
    .ma b { color: var(--st-ok); }
  `,
})
export class QuizDetail {
  private readonly i18n = inject(I18n);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  readonly t = computed(() => (this.i18n.lang() === 'en' ? EN : ES));

  readonly total = QUESTIONS.length;
  readonly letters = ['A', 'B', 'C', 'D', 'E'];
  readonly sections = [...new Set(QUESTIONS.map((q) => q.sec))];

  readonly filter = signal<string>('all');
  readonly idx = signal(0);
  readonly selected = signal<number | null>(null);
  readonly score = signal(0);
  readonly answeredCount = signal(0);
  /** positions in the bank of the questions answered wrong */
  private readonly missedIdx = signal<number[]>([]);
  /** cambia en cada restart para re-mezclar las opciones */
  private readonly shuffleTick = signal(0);

  /** English bank: downloaded only when needed */
  private readonly enBank = signal<Question[] | null>(null);
  private readonly bank = computed(() => (this.i18n.lang() === 'en' && this.enBank()) || QUESTIONS);

  /**
   * Option order of each question (otherwise the right answer would always be A).
   * It goes by index and doesn't depend on the language: switching languages
   * neither reshuffles nor invalidates the answer already chosen.
   */
  private readonly orders = computed(() => {
    this.shuffleTick();
    return QUESTIONS.map((q) => shuffled(q.options.length));
  });

  readonly pool = computed(() => {
    const bank = this.bank();
    const orders = this.orders();
    const f = this.filter();
    return QUESTIONS.flatMap((q, i) => (f === 'all' || q.sec === f ? [i] : [])).map((i) => {
      const q = bank[i];
      const order = orders[i];
      return {
        ...q,
        i,
        options: order.map((k) => q.options[k]),
        correct: order.indexOf(q.correct),
      };
    });
  });

  /** what the result lists: each missed question, its answer and the topic that explains it */
  readonly missed = computed(() => {
    const bank = this.bank();
    const sections = this.i18n.sections();
    return this.missedIdx().map((i) => {
      const { sec, topic } = QUESTIONS[i];
      const q = bank[i];
      const slug = SLUGS[sec];
      const title = sections.find((s) => s.slug === slug)?.topics[topic]?.title ?? this.secLabel(sec);
      return { i, q: q.q, answer: q.options[q.correct], slug, topic, title };
    });
  });

  constructor() {
    effect(() => {
      if (this.i18n.lang() !== 'en' || this.enBank()) return;
      import('./quiz-questions.en').then(
        (m) => this.enBank.set(m.QUESTIONS_EN),
        () => this.i18n.failEn(),
      );
    });
  }

  readonly dropSecond = dropSecondClick;

  secLabel(s: string): string {
    return this.t().secs[s] ?? s;
  }

  readonly current = computed(() => this.pool()[this.idx()]);
  readonly answered = computed(() => this.selected() !== null);
  readonly finished = computed(() => this.pool().length > 0 && this.idx() >= this.pool().length);

  setFilter(s: string): void {
    if (this.filter() === s) return;
    this.filter.set(s);
    this.restart();
  }

  answer(i: number): void {
    if (this.selected() !== null) return;
    this.selected.set(i);
    this.answeredCount.update((n) => n + 1);
    const q = this.current();
    if (i === q.correct) this.score.update((n) => n + 1);
    else this.missedIdx.update((m) => [...m, q.i]);
  }

  next(): void {
    this.idx.update((n) => n + 1);
    this.selected.set(null);
    this.focusNew();
  }

  retry(): void {
    this.restart();
    this.focusNew();
  }

  /** the button just pressed is gone: the keyboard goes on from the new question, or from the score */
  private focusNew(): void {
    const focus = () => this.host.querySelector<HTMLElement>('.qtext, .rscore')?.focus();
    afterNextRender(focus, { injector: this.injector });
  }

  restart(): void {
    this.idx.set(0);
    this.selected.set(null);
    this.score.set(0);
    this.answeredCount.set(0);
    this.missedIdx.set([]);
    this.shuffleTick.update((n) => n + 1);
  }

  resultChip(): { cls: string; text: string } {
    const r = this.score() / this.pool().length;
    const b = this.t().bands;
    if (r >= 0.7) return { cls: 'ok', text: r >= 0.9 ? b.ready : b.good };
    return r >= 0.5 ? { cls: 'want', text: b.almost } : { cls: 'dead', text: b.review };
  }
  resultMsg(): string {
    const r = this.score() / this.pool().length;
    const m = this.t().msgs;
    if (r >= 0.9) return m.ready;
    if (r >= 0.7) return m.good;
    if (r >= 0.5) return m.almost;
    return m.review;
  }
}
