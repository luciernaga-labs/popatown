/** Longitud y latitud en grados, en el mismo orden que GeoJSON. */
export type Coordenada = readonly [longitud: number, latitud: number];

export interface Edificio {
  readonly id: string;
  /** Puntos del contorno, sin repetir el primero al final. */
  readonly contorno: readonly Coordenada[];
  readonly nombre?: string;
  /** Huecos del edificio, con el mismo formato del contorno. */
  readonly patios?: readonly (readonly Coordenada[])[];
  /** En metros. Si falta, se calcula con los pisos o con el estilo de la ciudad. */
  readonly altura?: number;
  readonly pisos?: number;
  readonly fachada?: Fachada;
}

export type Rumbo = 'norte' | 'sur' | 'oriente' | 'occidente';
export type Vano = 'puerta' | 'ventana' | 'balcon' | 'arco';

/** Los vanos de un piso, repartidos a la misma distancia por todo el frente. */
export interface Piso {
  readonly vano: Vano;
  readonly cantidad: number;
}

/** Un lado del edificio, visto desde la calle. */
export interface Frente {
  readonly mira: Rumbo;
  /** De abajo hacia arriba. Puede ir vacío si hay detalles. */
  readonly pisos: readonly Piso[];
  /** Lo que va en un sitio exacto del muro. */
  readonly detalles?: readonly Detalle[];
  /**
   * En cuál de los muros que miran a ese rumbo van los detalles, contando desde 0 de derecha a izquierda de quien
   * los mira, como los lista `pnpm fachadas medir`. Si falta, en el más largo. Sirve para un edificio con alas.
   */
  readonly muro?: number;
  /**
   * Nadie lo ha visto: lo repartió `estimadas/estimar.ts` con las reglas de la ciudad. Desaparece cuando ese
   * lado tiene receta. Una receta no lo escribe.
   */
  readonly estimado?: true;
}

/** Metros desde el centro del frente, positivos a la derecha de quien lo mira. Uno por copia. */
export type Puestos = readonly number[];

/** Algo puesto en un sitio exacto del muro. `base` y `alto` son metros; `base` se mide desde el piso. */
export type Detalle =
  | {
      /** Puerta, ventana, arco o portal. */
      readonly tipo: 'vano';
      readonly en: Puestos;
      readonly ancho: number;
      readonly base: number;
      /** Con la curva incluida. */
      readonly alto: number;
      /** Si falta, es recto. */
      readonly forma?: 'recto' | 'arco' | 'rebajado';
      /** Si no trae color, usa el de la piedra. */
      readonly marco?: { readonly ancho: number; readonly color?: number };
      /** Metros hundido en el muro. Si falta, va a ras. Un portal es un vano ancho y hondo. */
      readonly fondo?: number;
      /** Dibuja solo las caras, sin cantos: pesa la quinta parte y de lado no se nota. No va con `fondo`. */
      readonly soloCara?: boolean;
      /** Hueco de verdad: se ve el otro lado. No lleva fondo. */
      readonly abierto?: boolean;
      /** Lo que hay en el muro del fondo, o en la cara de adentro si es abierto. Se mide desde el centro de este vano. */
      readonly dentro?: readonly Detalle[];
      /** El de la hoja o el muro del fondo. Si falta, usa el de la carpintería. */
      readonly color?: number;
      /** Qué dibujo lleva, de `estilo.hojas`. Se estira al tamaño del vano. Si falta, es lisa. */
      readonly hoja?: string;
    }
  | {
      /** Lo que sale recto del muro: cornisa, zócalo, pilastra, recuadro, escalón. */
      readonly tipo: 'relieve';
      /** Sin puestos ni ancho recorre todo el frente y dobla hacia los lados que también tienen receta. */
      readonly en?: Puestos;
      readonly ancho?: number;
      readonly base: number;
      readonly alto: number;
      readonly vuelo: number;
      /** Dibuja solo el borde, con este grosor. Si nace del piso, queda abierto por debajo. */
      readonly borde?: number;
      /** Una fila de dientes por debajo. */
      readonly denticulos?: boolean;
      /** Si falta, usa el del muro. */
      readonly color?: number;
    }
  | {
      /** Una forma libre: frontón, remate en pico, voluta. Tiene cuerpo por detrás del muro. */
      readonly tipo: 'silueta';
      readonly en: Puestos;
      readonly base: number;
      /** De izquierda a derecha, desde el centro de la silueta y desde su base. */
      readonly puntos: readonly (readonly [lado: number, alto: number])[];
      /** Metros que sale del muro. Negativo, queda por detrás: así va un remate en medio del techo. */
      readonly vuelo: number;
      /** Metros que se mete por detrás del muro. Si falta, 0,3. En cero va pegada y no tiene dorso. */
      readonly fondo?: number;
      /** Dibuja la cara y nada más, a `vuelo` del muro: un adorno plano que solo se ve de frente. Ignora `fondo`. */
      readonly soloCara?: boolean;
      /** Si falta, usa el del muro. */
      readonly color?: number;
    }
  | {
      /** Columna con capitel. La cuadrada y los anillos de la redonda usan el color de la piedra. */
      readonly tipo: 'columna';
      readonly en: Puestos;
      /** Si falta, es redonda. */
      readonly forma?: 'redonda' | 'cuadrada';
      /** Diámetro abajo, o lado del pilar. */
      readonly ancho: number;
      readonly base: number;
      /** Con pedestal y capitel. */
      readonly alto: number;
      /** Alto del pedestal. */
      readonly pedestal?: number;
      /** Metros del muro al centro. La redonda en cero es media columna; la cuadrada en negativo queda dentro de un portal. */
      readonly separacion: number;
    }
  | {
      /** Pieza redonda sobre un eje vertical: campana, bola de remate. */
      readonly tipo: 'torneado';
      readonly en: Puestos;
      readonly base: number;
      /** Metros del muro al eje. Negativo, hacia adentro. */
      readonly separacion: number;
      /** De abajo hacia arriba, con las alturas desde la base. */
      readonly perfil: readonly (readonly [radio: number, alto: number])[];
      readonly color: number;
    }
  | {
      /** De balcón, de ventana, de galería o de antepecho. */
      readonly tipo: 'baranda';
      readonly en: Puestos;
      readonly ancho: number;
      /** El piso del balcón o el alféizar. */
      readonly base: number;
      /** Con el pasamanos. */
      readonly alto: number;
      /**
       * `rombos` es la reja de hierro de una ventana: barras cruzadas, sin pasamanos. `ovalos` es la de
       * un balcón con aros alargados al frente, en vez de barrotes.
       */
      readonly material: 'hierro' | 'ovalos' | 'rombos' | 'balaustres';
      /** Si es mayor que cero es un balcón: lleva losa y cierra a los lados. */
      readonly vuelo: number;
      /** Balaustres, óvalos, espacios entre barrotes o rombos a lo ancho, si se contaron. Si falta, salen del ancho. */
      readonly cantidad?: number;
      /** Apoya la losa en molduras escalonadas. */
      readonly mensula?: boolean;
      /** Para un antepecho que ya trae el suyo corrido. */
      readonly sinPasamanos?: boolean;
    }
  | {
      /** Estatua o farol. */
      readonly tipo: 'adorno';
      readonly en: Puestos;
      readonly base: number;
      /** Metros del muro al pie. Si falta, va contra el muro. */
      readonly separacion?: number;
      /** Con el pie en el origen y el frente hacia +z. */
      readonly piezas: readonly Pieza[];
      /** La luz que da de noche. */
      readonly foco?: Foco;
    }
  | {
      /** El nombre de un local, en letras sobre el muro. Se escribe con una letra corriente, sin logos. */
      readonly tipo: 'letrero';
      readonly en: Puestos;
      /** Al pie de las letras. */
      readonly base: number;
      /** El de una mayúscula. */
      readonly alto: number;
      /** Lo más que ocupa. Si el texto no cabe, se achica sin deformarse. */
      readonly ancho: number;
      readonly texto: string;
      readonly color: number;
      /** Metros del muro a lo que lleva detrás, como una placa. Si falta, va sobre el muro. */
      readonly separacion?: number;
    }
  | {
      /** Esfera con números. Sus agujas marcan la hora de la ciudad. */
      readonly tipo: 'reloj';
      readonly en: Puestos;
      /** Altura del centro. */
      readonly base: number;
      readonly radio: number;
      /** Con una sola, la de las horas, unos puntos entre los números marcan las medias. Si falta, son dos. */
      readonly agujas?: 1 | 2;
    };

export interface Cupula {
  readonly centro: Coordenada;
  readonly radio: number;
  /** Altura en metros donde empieza la curva. */
  readonly arranque: number;
  /** Altura en metros donde termina la curva. Si falta, es casi media esfera. */
  readonly tope?: number;
  /** El cilindro de abajo. El radio es el de su cornisa. */
  readonly tambor?: { readonly radio: number; readonly desde: number; readonly ventanas: number };
  readonly costillas?: {
    /** De costillas, o de pares si llevan `par`. */
    readonly cantidad: number;
    readonly color: number;
    /** Metros entre los centros de las dos costillas de cada par, abajo. Si falta, van sueltas. */
    readonly par?: number;
  };
  /** Torrecita con aberturas y cono, desde el tope de la curva. */
  readonly linterna?: { readonly radio: number; readonly lados: number; readonly hasta: number };
}

/** Cómo termina un volumen. Lo comparten el edificio y cada uno de sus cuerpos. */
export interface Acabado {
  readonly techo: 'teja' | 'plano';
  /** Metros que sube el muro por encima de la altura. Tapa el techo y quita el alero de la calle. */
  readonly antepecho?: number;
  readonly frentes: readonly Frente[];
  /** Los que falten salen del estilo de la ciudad. */
  readonly colores?: Readonly<
    Partial<Record<'muro' | 'techo' | 'carpinteria' | 'hierro' | 'piedra', number>>
  >;
}

/** Una parte del edificio con altura propia: una torre, un segundo cuerpo, un ala. */
export interface Cuerpo extends Acabado {
  readonly contorno: readonly Coordenada[];
  /** Si falta, nace del piso y ocupa el lugar del edificio. Si está, va montado encima. */
  readonly desde?: number;
  /** Desde el piso, no desde donde nace. */
  readonly altura: number;
}

/** La receta para dibujar un edificio como es. */
export interface Fachada extends Acabado {
  readonly cupula?: Cupula;
  readonly cuerpos?: readonly Cuerpo[];
  /** Cuánto se nota aquí el desgaste del estilo, de 0 a 2. Si falta, 1. */
  readonly desgaste?: number;
  /**
   * De qué colores son sus vidrios, en todo el edificio: reflejan el cielo. Todo lo suyo que tenga ese color es vidrio.
   * Solo se nota si el estilo tiene `desgaste`, porque comparten el dato de cada vértice.
   */
  readonly vidrios?: readonly number[];
  /** Los lados que de verdad no tienen puertas ni ventanas: ahí no se estima nada. */
  readonly ciegos?: readonly Rumbo[];
}

/** Un número al azar entre dos, con los dos incluidos. */
export type Entre = readonly [desde: number, hasta: number];

/** De cada casa sale una cosa de la lista. Lo que se repite sale más. */
export type Muestras = readonly [number, ...number[]];

/**
 * Cómo suelen ser las casas de la ciudad. Con esto se reparten puertas y ventanas en los muros que dan a la
 * calle y que nadie ha diseñado. Es una suposición, no un dato. Medidas en metros; las partes van de 0 a 1.
 */
export interface ReglasDeFachada {
  readonly semilla: number;
  /** Lo más lejos que puede estar la calzada de un muro que da a la calle. */
  readonly retiro: number;
  /** Frente de una casa. Un muro más largo se reparte en varias, porque el mapa suele juntarlas. */
  readonly porCasa: number;
  /** Entre los centros de dos vanos seguidos. */
  readonly paso: Entre;
  /** Muro por cada puerta. */
  readonly porPuerta: number;
  readonly puerta: { readonly ancho: Entre; readonly alto: Entre };
  /** La puerta ancha de algunas casas. */
  readonly porton: { readonly parte: number; readonly ancho: number; readonly alto: number };
  readonly ventana: {
    readonly ancho: Entre;
    readonly base: Entre;
    readonly alto: Entre;
    /** Parte de las casas que les pone reja. */
    readonly conReja: number;
  };
  /** Los pisos de arriba. `base` se cuenta desde el nivel de cada uno. */
  readonly arriba: {
    readonly ancho: Entre;
    readonly base: number;
    readonly alto: number;
    /** Alto de las que no tienen balcón. Terminan a la misma altura. */
    readonly ventana: number;
    /** Parte de las casas con balcones y, en ellas, parte de los vanos que lo tienen. */
    readonly conBalcon: number;
    readonly balcones: number;
  };
  readonly marco: { readonly parte: number; readonly ancho: number; readonly colores: Muestras };
  readonly zocalo: { readonly parte: number; readonly alto: Entre; readonly colores: Muestras };
  /** La moldura entre dos pisos. */
  readonly franja: { readonly parte: number; readonly color: number };
  readonly canal: { readonly parte: number; readonly color: number };
  /** Solo para casas sin receta: las demás ya tienen el suyo. */
  readonly muros: Muestras;
  /** El de puertas y ventanas. */
  readonly carpinteria: Muestras;
  /** Lo que se le puede sumar a un edificio. Al acercarse, pierde rejas y marcos, y luego balcones. */
  readonly triangulos: number;
}

export type Superficie = 'calzada' | 'anden' | 'piedra' | 'pasto' | 'tierra';

/**
 * Una zona del piso con borde propio: un parque, una plaza, un prado. Las calles no pasan por ella,
 * salvo que sea de andén.
 */
export interface Suelo {
  readonly id: string;
  /** El agua necesita una `cota` pareja, y es la única que puede ir por debajo del terreno: sus orillas bajan hasta ella y no se puede entrar. */
  readonly superficie: Superficie | 'agua';
  readonly contorno: readonly Coordenada[];
  readonly huecos?: readonly (readonly Coordenada[])[];
  /** Altura en metros respecto al andén, que va a ras del terreno. Negativa para una calle hundida, positiva para una grada. */
  readonly nivel?: number;
  /**
   * En lugar de `nivel`, para lo que no sigue al terreno, como una grada en una calle inclinada: metros
   * sobre el origen, o una rampa. Sus costados bajan hasta el terreno. Si una casa cabe entera en una
   * zona de altura fija, se para en ella. No va por debajo del terreno: ahí no lleva muro ni choque.
   */
  readonly cota?: number | Rampa;
  /** sRGB. Si falta, usa el de su superficie. Los costados de una zona elevada son del mismo color. */
  readonly color?: number;
  /** Si falta, queda liso. */
  readonly dibujo?: DibujoPuesto;
}

/**
 * Un piso en el aire. Por encima se camina y por debajo sigue la ciudad. Aquí solo va lo que se pisa: sus
 * arcos, muros y barandas son un modelo o unos `Ciudad.revestimientos`.
 */
export interface Puente {
  readonly id: string;
  /** La mitad de su piso, de una punta a la otra. Se entra por las dos puntas, que quedan a ras de lo que hay afuera. */
  readonly eje: readonly PuntaDeRampa[];
  /** Metros entre las dos barandas. */
  readonly ancho: number;
  /** Lo que ocupan sus pilas y estribos en el suelo. Quien va por debajo no los atraviesa. */
  readonly apoyos?: readonly (readonly Coordenada[])[];
  /** sRGB. */
  readonly color: number;
  /** Clave en `Ciudad.dibujos`. Va a lo largo del puente. Si falta, queda liso. */
  readonly dibujo?: string;
}

/**
 * Una cara con dibujo que no se pisa ni detiene a nadie: el muro de un puente, la bóveda de un arco. Se pinta con
 * el piso, así que no suma llamadas de dibujo.
 */
export interface Revestimiento {
  readonly id: string;
  /**
   * Cada fila se une con la siguiente, y todas llevan las mismas puntas. Se ve por un solo lado: desde él, la fila
   * corre de izquierda a derecha y la siguiente queda encima.
   */
  readonly filas: readonly (readonly PuntaDeRevestimiento[])[];
  /** sRGB. */
  readonly color: number;
  /** Clave en `Ciudad.dibujos`. */
  readonly dibujo: string;
}

export interface PuntaDeRevestimiento extends PuntaDeRampa {
  /** Metros en el dibujo, a lo largo de sus piezas y a lo ancho. */
  readonly enDibujo: readonly [largo: number, ancho: number];
}

/** Un plano que sube parejo de una punta a la otra y sigue igual de inclinado más allá. No cambia a lo ancho. */
export interface Rampa {
  readonly desde: PuntaDeRampa;
  readonly hasta: PuntaDeRampa;
}

export interface PuntaDeRampa {
  readonly en: Coordenada;
  /** Metros sobre el origen. */
  readonly altura: number;
}

/** Un dibujo puesto en su sitio. */
export interface DibujoPuesto {
  /** Clave en `Ciudad.dibujos`. */
  readonly cual: string;
  /**
   * El eje del camino: el dibujo empieza en el primer punto, va centrado y dobla en cada quiebre. Para
   * dar la vuelta, termina donde empezó. Si falta, corre hacia el oriente.
   */
  readonly eje?: readonly Coordenada[];
  /** En una zona con `cota`, sigue también por los costados, con las piezas paradas: un muro de piedra, un sardinel. */
  readonly costados?: boolean;
}

/**
 * Lo que se ve en un piso de cerca. Medidas en metros. El color es el del suelo; un dibujo solo lo
 * aclara, lo oscurece o le mezcla el suyo.
 */
export type Dibujo =
  | {
      /** Losas trabadas en hiladas a lo largo. */
      readonly tipo: 'losas';
      /** Ancho de cada hilada, en orden. Después se repiten. */
      readonly hiladas: readonly number[];
      /** En promedio. */
      readonly largo: number;
      readonly junta: number;
      /** De 0 a 1. Cuánto cambia el tono entre una losa y otra. */
      readonly variacion: number;
      /** El tono de la junta frente al de la losa, que es 1. Con más de 1 es mortero claro. 0,5 si no se dice. */
      readonly tonoDeJunta?: number;
    }
  | {
      /** Losetas en relieve entre cintas de otro color. Ocupa su ancho una sola vez. */
      readonly tipo: 'losetas';
      readonly motivo: 'abanico' | 'circulos';
      readonly lado: number;
      /** De un lado al otro: cinta, losetas, cinta, losetas y así. Empieza y termina en cinta. */
      readonly franjas: readonly number[];
      /** La cinta que atraviesa el camino cada tantos metros. */
      readonly cruzada: { readonly cada: number; readonly ancho: number };
      /** sRGB. */
      readonly cinta: number;
    }
  | {
      /** Baldosas cuadradas de andén, iguales, que se repiten hacia todos los lados. */
      readonly tipo: 'baldosas';
      /** Surcos en ondas o derechos, a lo largo del eje, los botones que guían a quien no ve, o sin relieve. */
      readonly motivo: 'ondas' | 'surcos' | 'botones' | 'lisas';
      readonly lado: number;
      readonly junta: number;
      /** De 0 a 1. Qué parte va cortada en dos. Si falta, todas van enteras. */
      readonly partidas?: number;
    }
  | {
      readonly tipo: 'ladrillos';
      readonly ancho: number;
      readonly largo: number;
      readonly junta: number;
      /** Hechos a mano y gastados: cada uno de su tono y de su tamaño, y unos cuantos de otro color. */
      readonly viejos?: {
        /** De 0 a 1. Cuánto cambia el tono entre uno y otro. */
        readonly variacion: number;
        /** sRGB. */
        readonly otro: number;
      };
    }
  | {
      /** Cantos de río puestos a mano, pegados con mortero. */
      readonly tipo: 'empedrado';
      /** De cada piedra, en promedio, a lo largo del eje. */
      readonly largo: number;
      /** De cada piedra, en promedio, a lo ancho. */
      readonly ancho: number;
      readonly junta: number;
      /** sRGB. El de la junta: las piedras llevan el color del suelo. */
      readonly mortero: number;
      /** De 0 a 1. Cuánto cambia el tono entre una piedra y otra. */
      readonly variacion: number;
      /** Piedra partida, de puntas vivas y cara plana, como la de un muro. Si falta, es canto rodado. */
      readonly partida?: boolean;
    }
  | {
      readonly tipo: 'cesped';
      /** sRGB. La tierra de las calvas. */
      readonly tierra: number;
      /** De 0 a 1. Qué parte del césped está pelada. */
      readonly calvas: number;
    }
  | {
      /** Pintura sobre la calzada: rayas a lo largo, seguidas o a trazos. Ocupa su ancho una sola vez. */
      readonly tipo: 'rayas';
      readonly ancho: number;
      /** Cada cuántos metros se repite. */
      readonly cada: number;
      /** Desde y hasta dónde van a lo ancho, y cuántos metros van pintados de cada repetición. */
      readonly rayas: readonly {
        readonly entre: Entre;
        readonly pinta: number;
      }[];
      /** sRGB. */
      readonly pintura: number;
      /** De 0 a 1. Cuánta se ha borrado. */
      readonly gasto: number;
    }
  | {
      /** Va en el costado de una zona elevada: una tapa que sobresale sobre la base. */
      readonly tipo: 'moldura';
      readonly alto: number;
      readonly tapa: number;
      /** sRGB. El del costado: encima queda el color del suelo. */
      readonly color: number;
    };

export interface Via {
  readonly id: string;
  readonly nombre?: string;
  readonly trazado: readonly Coordenada[];
  /** En metros. */
  readonly ancho: number;
  /** Si falta, es calzada: va hundida y con bordillo. Con otra superficie queda a ras del andén. */
  readonly superficie?: Superficie;
  /** De qué está hecha la calzada. Si falta, de asfalto. */
  readonly pavimento?: 'asfalto' | 'concreto';
  /** Si falta, no pasan carros. */
  readonly transito?: Transito;
}

export interface Transito {
  /** `ida` sigue el orden del trazado. */
  readonly sentido: 'ida' | 'vuelta' | 'ambos';
  /** En metros por segundo. */
  readonly velocidad: number;
  /** Filas de carros a la par en una calle de un solo sentido. Si falta, va una y las motos la adelantan. */
  readonly filas?: 2;
  /** En una glorieta sin semáforos: quien ya va por ella pasa primero. Si falta, los cruces van por turnos. */
  readonly prioridad?: true;
}

/**
 * Por donde la gente cruza una calle. Los carros que vienen la dejan pasar y no se quedan parados encima. Aquí no
 * va la pintura: esa es un suelo con dibujo.
 */
export interface Cebra {
  readonly id: string;
  /** Donde espera la gente, en un andén y en el otro. */
  readonly desde: Coordenada;
  readonly hasta: Coordenada;
  /** En metros. */
  readonly ancho: number;
  /** En segundos: cada cuánto se cruza y cuándo. Si hay semáforo, su mismo ciclo, con la calle en rojo. */
  readonly turno: { readonly ciclo: number; readonly desde: number };
  /** Cuántas personas la usan. */
  readonly gente: number;
}

/** Un tipo de carro o de moto. */
export interface Vehiculo {
  /** Medidas en metros. */
  readonly largo: number;
  readonly ancho: number;
  /** Metros por segundo, y metros por segundo al cuadrado. */
  readonly velocidad: number;
  readonly aceleracion: number;
  readonly frenado: number;
  /** Pasa por la izquierda de la fila donde la calle da el ancho, sin respetar su velocidad. */
  readonly adelanta?: boolean;
  /** Qué tan seguido aparece frente a los demás. Con 0 no anda por las calles: solo está parqueado. */
  readonly peso: number;
  /** Cómo se va en él al subirse. Si falta, como en un carro. Los que solo andan en el tráfico no la necesitan. */
  readonly clase?: 'moto' | 'monopatin';
  /** Por dónde se asoma un perro que va de copiloto: el borde de abajo de la ventana. Si falta, no se ve. */
  readonly ventana?: { readonly derecha: number; readonly alto: number; readonly adelante: number };
  readonly modelo: ModeloDeVehiculo;
}

/** Cómo se ve un vehículo, con el pie en el piso, el centro en el origen y el frente hacia +z. */
export interface ModeloDeVehiculo {
  readonly cerca: PiezasDeCerca;
  readonly lejos: PiezasDeVehiculo;
  /** Colores sRGB. Cada carro toma uno al azar. */
  readonly pinturas: readonly number[];
}

export interface PiezasDeVehiculo {
  readonly fijas: readonly Pieza[];
  /** Reflejan el cielo. Si faltan, no hay. */
  readonly vidrios?: readonly Pieza[];
  /** Su color se multiplica por el de la pintura: en blanco, sale tal cual. */
  readonly pintadas: readonly Pieza[];
  /** Brillan de noche con su propio color. */
  readonly luces: readonly Pieza[];
}

/** Lo que se mueve o se prende, que de lejos no se nota. */
export interface PiezasDeCerca extends PiezasDeVehiculo {
  /** Las luces que se avivan al frenar. */
  readonly stops?: readonly Pieza[];
  /** Si faltan, las llantas van entre las fijas y no giran. */
  readonly rodaje?: Rodaje;
}

export interface Rodaje {
  /** Metros, a la banda de caucho. */
  readonly radio: number;
  /** Cuántas veces se repite el dibujo del rin en una vuelta. */
  readonly brazos: number;
  /** Hasta cuatro. Las que comparten `piezas` se guardan una sola vez. */
  readonly ruedas: readonly Rueda[];
}

export interface Rueda {
  readonly centro: Medida;
  /** Voltea con el timón. */
  readonly dobla?: boolean;
  /** Con el eje en el origen, a lo ancho, y la cara de afuera hacia +x. En el otro lado se da la vuelta. */
  readonly piezas: readonly Pieza[];
}

/** Cuántos vehículos andan por las calles, alrededor de quien juega. */
export interface Trafico {
  /** Por kilómetro de calle. Hay un tope: ver `transito/reparto.ts`. */
  readonly densidad: number;
  readonly semilla: number;
  /**
   * Los que están quietos junto al andén, donde la calle da el ancho. Si falta, no hay. Cada grupo se reparte
   * en lo que dejó libre el anterior.
   */
  readonly parqueados?: readonly Parqueadero[];
  /** Los que esperan en un sitio escogido, aunque no sea una calle, y nunca se van. */
  readonly aLaMano?: readonly ALaMano[];
}

export interface ALaMano {
  /** Clave en `Ciudad.vehiculos`. */
  readonly vehiculo: string;
  readonly en: Coordenada;
  /** Grados desde el norte, hacia el oriente. */
  readonly giro: number;
}

export interface Parqueadero {
  /** De 0 a 1: qué parte de los sitios donde cabe uno está ocupada. */
  readonly ocupacion: number;
  /** Claves en `Ciudad.vehiculos`. A todos se puede subir quien juega. */
  readonly vehiculos: readonly string[];
}

/** El semáforo de una calle. Los que comparten un cruce se turnan porque sus verdes no se juntan. */
export interface Semaforo {
  readonly id: string;
  /** Un punto de la calle a la que manda, antes del cruce. */
  readonly en: Coordenada;
  /** Todo en segundos: cuánto tarda en repetirse, cuándo se pone en verde y cuánto dura cada luz. */
  readonly ciclo: number;
  readonly verde: { readonly desde: number; readonly dura: number };
  /** Lo que no es verde ni ámbar es rojo. */
  readonly ambar: number;
  readonly poste: {
    readonly en: Coordenada;
    /** Hacia dónde miran las luces, en grados: 0 es el norte y 90 el oriente. */
    readonly giro: number;
    /** Dónde va cada luz, desde el pie del poste y con el frente hacia +z. El poste es un objeto. */
    readonly luces: { readonly [color in ColorDeSemaforo]: Medida };
  };
}

export type ColorDeSemaforo = 'rojo' | 'ambar' | 'verde';

/** La forma general de un árbol: por pisos, en domo, en candelabro, de palma o de copa ancha. */
export type Porte = 'columnar' | 'domo' | 'candelabro' | 'palma' | 'frondoso';

/** El aspecto que comparten los árboles de un tipo. */
export interface Especie {
  readonly porte: Porte;
  /** sRGB. */
  readonly colores: {
    readonly tronco: number;
    readonly hojas: readonly [oscuro: number, claro: number];
  };
  /** Solo para `frondoso`. Cuántas hojas lleva frente a lo normal, que es 1. */
  readonly densidad?: number;
  /** Solo para `frondoso`. Qué tan torcido va el tronco, de 0 a 1. */
  readonly torcido?: number;
  /** Solo para `frondoso`. Color sRGB del musgo que cuelga, si tiene. */
  readonly musgo?: number;
}

/** Las medidas van en metros. */
export interface Arbol {
  readonly id: string;
  /** Clave en `Ciudad.especies`. */
  readonly especie: string;
  /** Donde nace el tronco. */
  readonly en: Coordenada;
  readonly altura: number;
  readonly radioCopa: number;
  /** Desde el piso hasta donde empieza la copa. */
  readonly alturaLibre: number;
  readonly radioTronco: number;
}

/** Metros desde el pie del modelo: x a la derecha de quien mira el frente, y hacia arriba, z hacia el frente. */
export type Medida = readonly [x: number, y: number, z: number];

/** Una forma simple con su color sRGB. Con varias se arma un modelo. */
export type Pieza =
  | {
      readonly forma: 'caja';
      readonly centro: Medida;
      readonly medidas: Medida;
      /** Ancho y fondo de la cara de arriba, si se abre o se cierra. */
      readonly tapa?: readonly [ancho: number, fondo: number];
      readonly color: number;
    }
  | {
      /** Un perfil que gira alrededor de un eje vertical. Con 4 lados queda cuadrado y de frente. */
      readonly forma: 'torno';
      readonly pie: Medida;
      /** De abajo hacia arriba. El radio llega a las esquinas. */
      readonly perfil: readonly (readonly [radio: number, y: number])[];
      readonly lados: number;
      readonly color: number;
    }
  | {
      /** Un tubo que pasa por cada punto con su radio: un brazo, una pata curva, una rama. */
      readonly forma: 'tubo';
      readonly puntos: readonly (readonly [en: Medida, radio: number])[];
      readonly lados: number;
      /** Cierra las puntas con media esfera. Con dos puntos en el mismo sitio sale una bola. */
      readonly redondo?: boolean;
      readonly color: number;
      readonly tonos?: Tonos;
    }
  | {
      /** Una tela o un papel sin grosor, que se ve por los dos lados. Todas las filas llevan los mismos puntos. */
      readonly forma: 'lamina';
      readonly filas: readonly (readonly Medida[])[];
      /** Cosida por el primer punto de cada fila; lo demás lo mueve el viento. Solo en un adorno de fachada. */
      readonly alViento?: boolean;
      /** Un punto que le queda por detrás. Con él solo se dibuja la cara de afuera: para lo que va pegado. */
      readonly desde?: Medida;
      readonly color: number;
      readonly tonos?: Tonos;
    }
  | {
      /**
       * Une cortes seguidos con caras planas y tapa las dos puntas: una carrocería, una cabina. Todos
       * los cortes llevan los mismos puntos, en orden alrededor y sin entradas.
       */
      readonly forma: 'casco';
      readonly cortes: readonly (readonly Medida[])[];
      readonly color: number;
    };

/** El color de lo que mira al cielo y de lo que mira al piso, como en un bronce viejo. */
export interface Tonos {
  readonly arriba: number;
  readonly abajo: number;
}

/** Una banca, un farol, un monumento: se arma una vez y se pone en varios sitios. */
export interface Modelo {
  readonly piezas: readonly Pieza[];
  /** Versiones más simples, de cerca a lejos. Cada una se usa a partir de esos metros. */
  readonly lejos?: readonly { readonly desde: number; readonly piezas: readonly Pieza[] }[];
  /** Círculos que no dejan pasar, desde el pie. Si faltan, la gente lo atraviesa. */
  readonly solidos?: readonly {
    readonly en: readonly [x: number, z: number];
    readonly radio: number;
  }[];
  /** Dónde se sienta alguien, a la altura del asiento y mirando hacia el frente del modelo. */
  readonly asientos?: readonly Medida[];
  /** Las luces que da de noche. */
  readonly focos?: readonly FocoDeModelo[];
  /** Cuánto brilla todo el modelo mientras haya focos prendidos, de 0 a 1. No alumbra lo que tiene cerca. */
  readonly brillo?: number;
}

/** Un modelo puesto en un sitio. Queda a la altura del piso que tenga debajo. */
export interface Objeto {
  readonly id: string;
  /** Clave en `Ciudad.modelos`. */
  readonly modelo: string;
  readonly en: Coordenada;
  /** Hacia dónde mira el frente, en grados: 0 es el norte y 90 el oriente. Si falta, es 0. */
  readonly giro?: number;
  /**
   * Cuántas veces más grande que su modelo. La neblina lo tapa como si estuviera esa misma cantidad de veces
   * más cerca: así un cerro que se aleja y crece por igual se ve idéntico desde el origen. Si falta, es 1.
   */
  readonly escala?: number;
  /** Se para en el puente que tenga encima, y no debajo. */
  readonly enPuente?: boolean;
  /** Clave en `Ciudad.negocios`: solo está mientras abre. Si falta, está siempre. */
  readonly negocio?: string;
}

/** Las horas van de 0 a 24 y pueden cruzar las 24. */
export interface HorasDeNegocio {
  readonly abre: number;
  readonly cierra: number;
}

/** Los puestos y objetos que llegan y se van juntos. */
export interface Negocio extends HorasDeNegocio {
  /** Domingos y festivos. Con `false` no abre. Si falta, es como los demás días. */
  readonly domingos?: HorasDeNegocio | false;
  /** No hay mientras llueva fuerte. */
  readonly alDescubierto?: true;
}

/** Un tipo de persona. La semilla escoge entre sus colores. */
export interface Personaje {
  /** En metros. */
  readonly altura: number;
  readonly colores: {
    readonly piel: readonly number[];
    readonly pelo: readonly number[];
    readonly arriba: readonly number[];
    readonly abajo: readonly number[];
  };
  readonly falda?: boolean;
  /** Cada quien sale con uno de estos. Si falta, pelo corto. */
  readonly peinados?: readonly Peinado[];
  /** Cada quien sale con una de estas. Si falta, camiseta. */
  readonly ropa?: readonly Ropa[];
  /** Si faltan, zapatos oscuros y medias blancas. Las medias se ven con falda o pantaloneta. */
  readonly zapatos?: readonly number[];
  readonly medias?: readonly number[];
  /** Parte de ellos que las lleva, de 0 a 1. Lo mismo el bigote y la barba. */
  readonly gafas?: number;
  readonly bigote?: number;
  readonly barba?: number;
  /** De 0 a 1: cuánto se angosta la cintura frente a la cadera. */
  readonly curvas?: number;
  /** De 0 a 1: cuánto se inclina la espalda con la edad. */
  readonly encorvado?: number;
  /** Color del sombrero, si lleva. Quien lo lleva no usa gorra. */
  readonly sombrero?: number;
  readonly gorra?: Prenda;
  readonly morral?: Prenda;
  /** Cruzado, con la correa sobre el pecho. */
  readonly bolso?: Prenda;
  /** Quien lo lleva no carga morral ni bolso. */
  readonly delantal?: Prenda;
  /** Parte de ellos que va de pantaloneta, de 0 a 1. Si falta, ninguno. */
  readonly pantaloneta?: number;
  /** Qué tan seguido aparece frente a los demás. Con 0 solo sale en los puestos que lo pidan. */
  readonly peso: number;
}

export type Peinado =
  'corto' | 'crespo' | 'medio' | 'largo' | 'cola' | 'mono' | 'trenzas' | 'calvo';
/** El saco siempre es de manga larga; la camisa, a veces. */
export type Ropa = 'camiseta' | 'rayas' | 'camisa' | 'saco';

/** Algo que solo algunos llevan. */
export interface Prenda {
  /** Parte de ellos que la lleva, de 0 a 1. */
  readonly parte: number;
  /** sRGB. */
  readonly colores: readonly number[];
}

/** Alguien que se queda en un sitio: vende, trabaja, espera o descansa. Su carrito o su silla es un `Objeto`. */
export interface Puesto {
  readonly id: string;
  readonly en: Coordenada;
  /** Hacia dónde mira, en grados: 0 es el norte y 90 el oriente. */
  readonly giro: number;
  /** Clave en `Gente.personajes`. */
  readonly personaje: string;
  /** Metros del piso donde van los pies al asiento. Si falta, está de pie. */
  readonly asiento?: number;
  /** Lo que hace con las manos, en orden y sin parar. Si falta, está tranquilo. */
  readonly rutina?: readonly Paso[];
  /** Quienes tienen el mismo grupo conversan: se miran y hablan por turnos. */
  readonly grupo?: string;
  /** Clave en `Ciudad.negocios`: solo está mientras abre. Si falta, está siempre. */
  readonly negocio?: string;
  /** Trabaja ahí: con `Ciudad.afluencia` está aunque haya poca gente, y los de su grupo también. */
  readonly atiende?: true;
}

/**
 * Alguien que va y vuelve en línea recta empujando un carrito. El pie del modelo queda en los pies de
 * quien lo empuja y el frente, hacia donde va. La manija va a 1 m del piso y 0,42 m adelante, y nada
 * puede salir a más de 1,45 m: es lo que se deja libre para que dé la vuelta.
 */
export interface Ambulante {
  readonly id: string;
  /** Clave en `Gente.personajes`. */
  readonly personaje: string;
  /** Clave en `Ciudad.modelos`. Cada modelo distinto cuesta una llamada de dibujo. */
  readonly modelo: string;
  readonly desde: Coordenada;
  readonly hasta: Coordenada;
  /** Clave en `Ciudad.negocios`: solo sale mientras abre. Si falta, sale a toda hora. */
  readonly negocio?: string;
}

/**
 * Gente que le compra a un puesto: camina hasta él, hace fila, recibe lo suyo y se va con eso en la mano. Los
 * demás caminantes no pasan por su vuelta.
 */
export interface Venta {
  readonly id: string;
  /** Clave en `Ciudad.negocios`: el de quien vende. */
  readonly negocio: string;
  /** El `id` del `Puesto` o del `Ambulante` que vende. Un ambulante se para a atender cada vez que llega a `hasta`. */
  readonly vende: string;
  /** Lo que hace con las manos quien vende mientras prepara. */
  readonly prepara: Paso['movimiento'];
  /**
   * Por dónde caminan, en un solo sentido. El primer punto es la ventana, y la línea vuelve sola a ella: ese
   * último lado es la fila y debe medir más que ella.
   */
  readonly vuelta: readonly Coordenada[];
  /** Cuántos caben en la fila, con el que están atendiendo. */
  readonly fila: number;
  /** Dónde se queda cada uno entre una compra y otra, a un lado de la vuelta. */
  readonly clientes: readonly { readonly personaje: string; readonly descansa: Coordenada }[];
  readonly segundos: {
    /** En preparar uno. */
    readonly prepara: number;
    /** En comérselo o tomárselo. */
    readonly dura: number;
  };
  readonly lleva: {
    /** Si lo que lleva el vaso llega hasta el borde o se sale, como el hielo raspado. */
    readonly forma: 'raso' | 'colmado';
    /** sRGB. */
    readonly vaso: number;
    /** sRGB. A cada cliente le toca uno. */
    readonly contenido: readonly number[];
  };
}

/**
 * Un grupo que ensaya una coreografía: todos dan los mismos pasos al tiempo, en formación. Cada uno se
 * aleja de su lugar hasta 36 cm. El parlante es un `Objeto`, y quienes miran son un `Puesto`.
 */
export interface Baile {
  readonly id: string;
  /** El centro de la formación. */
  readonly en: Coordenada;
  /** Hacia dónde miran, en grados: 0 es el norte y 90 el oriente. */
  readonly giro: number;
  /** Golpes por minuto de la música. */
  readonly pulso: number;
  /** En orden y sin parar. Cada una dura ocho golpes. */
  readonly figuras: readonly Figura[];
  readonly bailarines: readonly {
    /** Clave en `Gente.personajes`. */
    readonly personaje: string;
    /** Metros desde el centro, a la derecha de quien baila y hacia adelante. */
    readonly lugar: readonly [lado: number, adelante: number];
  }[];
  /** Clave en `Ciudad.negocios`: solo ensayan mientras abre. Si falta, no paran. */
  readonly negocio?: string;
}

export type Figura = 'descanso' | 'lados' | 'brazos' | 'ola' | 'adelante' | 'vuelta' | 'salto';

export interface Paso {
  readonly movimiento:
    | 'esperar'
    | 'preparar'
    | 'girar'
    | 'frotar'
    | 'entregar'
    | 'voltear'
    | 'abanicar';
  readonly segundos: number;
}

/** Una franja por donde se camina. No dibuja nada: solo dice por dónde va la gente. */
export interface Sendero {
  readonly trazado: readonly Coordenada[];
  /** Metros. */
  readonly ancho: number;
}

/** Van solos o en pareja, sin cruzar la calzada, y cada vez hay menos a medida que uno se aleja. */
export interface Andenes {
  /** Ids en `Ciudad.vias`. La gente va por los dos lados y, si no hay calzada, también por el centro. */
  readonly vias: readonly string[];
  /** Por dónde más se pasea sin ser una vía, como una plaza. Por los `Ciudad.puentes` la gente cruza sin nombrarlos. */
  readonly senderos?: readonly Sendero[];
  /** Personas solas o parejas por cada 100 m de cada lado, donde termina `Gente.alcance`. Con más de 9 ya no sube casi: no caben más en fila. */
  readonly densidad: number;
  /** Metros en línea recta desde el origen de la ciudad: hasta ahí la gente va bajando parejo a cero. */
  readonly alcance: number;
}

export interface Gente {
  readonly personajes: Readonly<Record<string, Personaje>>;
  /** Personas por cada 100 m de ruta. Con más de 3 ya no sube casi: hay un grupo por carril y no usan carriles que se crucen. */
  readonly densidad: number;
  /** Metros desde el origen de la ciudad. Más allá no se pone gente. */
  readonly alcance: number;
  /** Gente por los andenes de las calles que salen de ahí. Si falta, no hay. */
  readonly andenes?: Andenes;
  /** Decide cuánta gente sale, por dónde va y cómo se viste. */
  readonly semilla: number;
  readonly puestos?: readonly Puesto[];
  readonly ambulantes?: readonly Ambulante[];
  readonly ventas?: readonly Venta[];
  readonly bailes?: readonly Baile[];
  /** Parte de los asientos de los objetos que tienen a alguien, de 0 a 1. Si falta, es 0. */
  readonly ocupacion?: number;
}

export type Rango = readonly [desde: number, hasta: number];

/** Horas del día, de 0 a 24. */
export interface HorasDeAves {
  readonly desde: number;
  readonly hasta: number;
}

/** Las medidas de un ave de verdad, en metros, y sus colores sRGB. Con esto el core la arma. */
export interface CuerpoDeAve {
  /** De la punta del pico a la de la cola, sin las patas. */
  readonly largo: number;
  /** De una punta a la otra con las alas abiertas. */
  readonly envergadura: number;
  /** Radio del pecho, en lo más ancho. */
  readonly grueso: number;
  /** Radio de la cabeza. */
  readonly cabeza: number;
  readonly pico: { readonly largo: number; readonly grueso: number };
  readonly cola: {
    readonly largo: number;
    readonly ancho: number;
    /** `raquetas` son dos plumas largas y peladas que terminan en una paleta. */
    readonly forma: 'recta' | 'horqueta' | 'raquetas';
  };
  readonly ala: {
    /** De adelante a atrás, junto al cuerpo. */
    readonly ancho: number;
    /** De 0, redonda, a 1, en punta y hacia atrás. */
    readonly afilada: number;
  };
  /** Metros de las patas. */
  readonly patas: number;
  readonly colores: {
    readonly lomo: number;
    readonly pecho: number;
    /** Si falta, como el pecho. */
    readonly vientre?: number;
    readonly alas: number;
    /** De la mitad del ala hacia afuera. Si falta, igual a lo demás. */
    readonly puntaDeAlas?: number;
    readonly cola: number;
    /** Solo con raquetas: el de las paletas. */
    readonly raquetas?: number;
    readonly pico: number;
    readonly patas: number;
    /** La cabeza por franjas, de abajo hacia arriba. La que falta va como el lomo. */
    readonly garganta?: number;
    readonly antifaz?: number;
    readonly ceja?: number;
    readonly gorro?: number;
  };
}

/** Cómo mueve las alas. */
export interface Aleteo {
  /** Golpes de ala por segundo. */
  readonly ritmo: number;
  /** En radianes, lo que suben y bajan. */
  readonly fuerza: number;
  /** Cada cuántos segundos empieza una tanda de golpes. */
  readonly tanda: number;
  /** Qué parte de la tanda aletea, de 0 a 1. El resto planea. */
  readonly parte: number;
  /** En radianes: cómo lleva las alas al planear. */
  readonly planeo: number;
}

/** Una bandada que pasa por el cielo, da unas vueltas y se va. */
export interface CruzaElCielo {
  readonly clase: 'cruza';
  /** Cuántas van en cada pasada, contando las dos puntas. */
  readonly cantidad: Rango;
  /** Metros sobre el andén del centro del mapa. Debe pasar por encima de techos y árboles. */
  readonly altura: Rango;
  /** Segundos sin ninguna entre una pasada y otra. */
  readonly cada: Rango;
  /** Hacia dónde van, en grados: 0 es el norte y 90 el oriente. */
  readonly rumbo: number;
  /** Grados que se pueden desviar a cada lado. */
  readonly desvio: number;
  /** Sobre dónde pasan: cada vez, sobre el más cercano a quien juega. */
  readonly sitios: readonly Coordenada[];
  /** Metros en línea recta antes y después de las vueltas. */
  readonly llegada: number;
  /** Vueltas enteras que dan, y los metros de su radio. */
  readonly vueltas: Rango;
  readonly radio: Rango;
  /** Metros en que se riegan: a lo largo, a lo ancho y a lo alto. */
  readonly separacion: readonly [largo: number, ancho: number, alto: number];
  /** Metros que se salen de su camino, como quien caza insectos. */
  readonly quiebro: number;
}

/** Donde se para un ave. */
export interface Posadero {
  readonly en: Coordenada;
  /** Metros desde el piso, sin contar los puentes. */
  readonly altura: number;
  /** Hacia dónde mira y por dónde sale, en grados: 0 es el norte y 90 el oriente. */
  readonly giro: number;
}

export interface Parada {
  /** Un puesto por ave. */
  readonly puestos: readonly Posadero[];
  /** Entre las hojas o detrás de un techo: ahí no se ve, y ahí duerme. */
  readonly escondida?: boolean;
}

/** Va de una parada a la otra, en orden, y vuelve a empezar. */
export interface SePosa {
  readonly clase: 'posa';
  /** La primera debe ser escondida. */
  readonly paradas: readonly Parada[];
  /** Segundos que se queda en cada parada, si nadie se acerca. */
  readonly cada: Rango;
  /** Segundos que pasa escondida antes de volver a salir. */
  readonly escondida: Rango;
  /** Metros a los que se va cuando alguien se acerca, medidos en el piso. */
  readonly susto: number;
  /** Grados que levanta el cuerpo al posarse. */
  readonly erguida: number;
  /** Cómo mueve la cola cuando está posada: de lado a lado, como un péndulo, o de arriba abajo. */
  readonly colea?: {
    readonly hacia: 'lados' | 'arriba';
    readonly grados: number;
    /** Lo que tarda en ir y volver. */
    readonly segundos: number;
  };
}

/** La receta de un ave: cómo es, cómo vuela, a qué horas sale y qué hace. */
export interface Ave {
  readonly id: string;
  readonly cuerpo: CuerpoDeAve;
  /** Cuántas veces su tamaño real. De lejos, de su tamaño algunas serían dos puntos en la pantalla. */
  readonly aumento: number;
  /** Metros por segundo. */
  readonly velocidad: number;
  readonly aleteo: Aleteo;
  /** Fuera de estas horas no salen. */
  readonly horario: HorasDeAves;
  readonly rutina: CruzaElCielo | SePosa;
}

/** Animales que viven en la ciudad. Nadie los puede tocar: las palomas vuelan y el perro espera. */
export type GrupoDeAnimales =
  | {
      readonly especie: 'palomas';
      readonly id: string;
      readonly cantidad: number;
      readonly enCelular: number;
      /** sRGB. Cada una toma uno; repetir un color lo hace más común. */
      readonly colores: readonly number[];
      /** Dónde picotean: un círculo de piso libre. Si falta, no bajan de la cornisa. */
      readonly sitio?: { readonly en: Coordenada; readonly radio: number };
      /** El borde donde se posan, y a donde vuelan si se espantan. */
      readonly cornisa?: {
        readonly desde: Coordenada;
        readonly hasta: Coordenada;
        /** Metros desde el andén. */
        readonly altura: number;
        /** Hacia dónde queda la calle, en grados: 0 es el norte y 90 el oriente. */
        readonly giro: number;
      };
      /** Fuera de estas horas duermen en la cornisa. Si falta, comen a toda hora. */
      readonly horario?: HorasDeAves;
    }
  | {
      readonly especie: 'perro';
      readonly id: string;
      /** Un color sRGB para uno mediano y de pelo corto, o todas sus señas. */
      readonly pelaje: number | Pelaje;
      /** Camina y duerme dentro de este círculo de piso libre. */
      readonly en: Coordenada;
      readonly radio: number;
      /** Se la pasa echado y solo de vez en cuando da una vuelta corta. */
      readonly tranquilo?: boolean;
      /** Hacia dónde queda mirando al echarse, en grados: 0 es el norte y crece hacia el oriente. */
      readonly giro?: number;
      /** Fuera de estas horas está adentro y no se ve. Si falta, vive en la calle. */
      readonly horario?: HorasDeAves;
    };

/** Cómo es un perro. Los colores son sRGB. */
export interface Pelaje {
  /** 1 es uno mediano, de medio metro de alto. */
  readonly talla: number;
  /** De 0, corto, a 1, abundante. Pasado de la mitad lleva melena, antifaz y las orejas paradas. */
  readonly pelo: number;
  readonly cola: 'baja' | 'enroscada';
  /** Las de uno de pelo corto. Si falta, medio caídas. */
  readonly orejas?: 'colgadas';
  readonly colores: {
    readonly lomo: number;
    readonly flanco: number;
    readonly vientre: number;
    readonly patas: number;
    readonly pies: number;
    readonly gorro: number;
    readonly cara: number;
    readonly hocico: number;
    readonly orejas: number;
  };
  readonly arnes?: { readonly color: number; readonly detalle: number };
}

/** Un perro que anda con quien juega. */
export interface Companero {
  readonly id: string;
  readonly pelaje: Pelaje;
}

/** Lo que se usa cuando un edificio no trae su propio dato. */
export interface Estilo {
  readonly pisosPorDefecto: number;
  readonly alturaPiso: number;
  readonly colores: {
    readonly cielo: number;
    readonly suelo: number;
    readonly via: number;
    readonly muro: number;
    readonly techo: number;
    readonly carpinteria: number;
    readonly hierro: number;
    readonly piedra: number;
    /** Si falta, usa el color de la piedra. */
    readonly bordillo?: number;
    /** La cara del bordillo que baja a la calle. Si falta, es como el bordillo. */
    readonly caraDeBordillo?: number;
    /** El color de cada piso. Las que falten usan el de la vía, la piedra o el suelo. */
    readonly superficies?: Readonly<Partial<Record<Suelo['superficie'], number>>>;
  };
  /** Cómo envejecen los muros claros. Si falta, quedan lisos. */
  readonly desgaste?: Desgaste;
  /**
   * Los dibujos de puertas y ventanas, por nombre. No suman triángulos ni llamadas. Necesitan `desgaste`, porque
   * comparten el dato de cada vértice.
   */
  readonly hojas?: Readonly<Record<string, Hoja>>;
  /**
   * Cómo se ve la calzada de cerca: su grano, por dónde ruedan las llantas, los parches, las juntas del concreto. El
   * asfalto toma `colores.via`. Si falta, queda lisa.
   */
  readonly pavimento?: { readonly concreto: number };
}

/** El dibujo de una puerta o una ventana, vista de frente. El color de la madera es el de cada vano. */
export interface Hoja {
  /** Metros de la hoja que se dibujó. En un vano de otro tamaño, se estira. */
  readonly ancho: number;
  readonly alto: number;
  /** El segundo color: el de los herrajes, la reja o el vidrio. */
  readonly otro: number;
  /** De 0 a 1. Cuánto refleja el cielo lo del segundo color. Si falta, es mate. */
  readonly refleja?: number;
  /** Se pintan en orden: lo de después tapa lo de antes. */
  readonly piezas: readonly PiezaDeHoja[];
}

export interface PiezaDeHoja {
  /** `tablero` va hundido, con su chaflán; `ranura` es una línea oscura; `otro` lleva el segundo color. */
  readonly tipo: 'tablero' | 'ranura' | 'otro';
  /** Metros desde la esquina de abajo a la izquierda. */
  readonly en: readonly [x: number, y: number, ancho: number, alto: number];
  /** Una argolla o un clavo, en vez de un rectángulo. */
  readonly redonda?: boolean;
}

export interface Desgaste {
  /** sRGB. El que toma un muro blanco con la humedad que sube del piso. */
  readonly color: number;
  /** Metros hasta donde puede subir la humedad. Su borde es irregular. */
  readonly alto: number;
  /** De 0 a 1. Cuánto se notan la humedad y las manchas de la cal. */
  readonly fuerza: number;
}

/** Cómo se ve la ciudad a una hora. Los colores son sRGB. */
export interface Ambiente {
  /** De 0 a 24. La posición del sol se calcula con ella. */
  readonly hora: number;
  readonly sol: { readonly color: number; readonly intensidad: number };
  /** Luz que llega de todas partes: del cielo y rebotada del piso. */
  readonly relleno: { readonly cielo: number; readonly piso: number; readonly intensidad: number };
  /** Luz suave y sin sombra: la que devuelven las fachadas al sol o, de noche, la de la luna. */
  readonly rebote?: {
    readonly color: number;
    readonly intensidad: number;
    /** De qué lado llega: x al oriente, y arriba, z al sur. */
    readonly desde: readonly [x: number, y: number, z: number];
  };
  /** El horizonte es una franja baja; lo que hay detrás de los edificios es casi siempre `medio`. */
  readonly cielo: { readonly alto: number; readonly medio: number; readonly horizonte: number };
  readonly nubes: {
    /** Donde son delgadas. */
    readonly borde: number;
    /** Donde son gruesas y pasa menos luz. */
    readonly centro: number;
    /** Más o menos qué parte del cielo tapan, de 0 a 1. */
    readonly cantidad: number;
  };
  readonly niebla: { readonly color: number; readonly densidad: number };
  readonly exposicion: number;
}

/** Desde esa hora, cada hora de la ciudad dura estos segundos reales. */
export interface Ritmo {
  readonly desde: number;
  readonly segundosPorHora: number;
}

export interface Luz {
  /** Diferencia con la hora universal, en horas. */
  readonly utc: number;
  /** De 1 a 366. */
  readonly diaDelAno: number;
  /** Hora a la que se entra. */
  readonly entrada: number;
  /** Qué tan rápido pasa el día, en orden. El último sigue hasta el primero del otro día. */
  readonly ritmo: readonly [Ritmo, ...Ritmo[]];
  readonly nubes: {
    /** Vueltas que dan en un día, al oriente y al sur. Enteras, para que a medianoche no salten. */
    readonly vueltas: readonly [oriente: number, sur: number];
    /** De dónde salen a medianoche, en partes de vuelta. Escoge qué nubes se ven a cada hora. */
    readonly inicio: readonly [oriente: number, sur: number];
  };
  /** En orden de hora. Entre uno y otro se pasa poco a poco, también a medianoche. */
  readonly ambientes: readonly [Ambiente, ...Ambiente[]];
  /** Las luces eléctricas. Si falta, de noche no prende ninguna. */
  readonly alumbrado?: Alumbrado;
}

export interface Alumbrado {
  /** Máximo cuatro. */
  readonly grupos: Readonly<Record<string, GrupoDeFocos>>;
  /** Los que no son de un modelo ni de una fachada: reflectores, la luz de un portal. */
  readonly focos?: readonly FocoSuelto[];
  readonly ventanas?: {
    /** sRGB. */
    readonly color: number;
    /** Qué parte de las ventanas prende, de 0 a 1. */
    readonly parte: number;
    readonly horario: Horario;
    /** Los edificios donde hay alguien de noche. Solo cuentan las ventanas puestas como detalle. */
    readonly edificios: readonly string[];
  };
}

/** Las horas van de 0 a 24 y la noche puede cruzar las 24. */
export interface Horario {
  /** Cuando prende el primero. */
  readonly prende: number;
  /** Cuando se apaga el primero. */
  readonly apaga: number;
  /** Horas desde el primero hasta el último: no todos van al tiempo. */
  readonly demora: number;
}

/** Focos del mismo color, que alumbran a las mismas alturas. */
export interface GrupoDeFocos {
  /** sRGB. */
  readonly color: number;
  readonly intensidad: number;
  readonly horario: Horario;
  /** Metros desde el piso: donde nace la luz, donde ya es plena, donde empieza a bajar y donde se acaba. */
  readonly alturas: readonly [desde: number, lleno: number, baja: number, hasta: number];
}

export interface Foco {
  /** Clave en `Alumbrado.grupos`. */
  readonly grupo: string;
  /** Metros hasta donde llega en el piso. */
  readonly radio: number;
  /** Si falta, es 1. Con 0 se ve la lámpara, pero no alumbra: para una muy alta. */
  readonly fuerza?: number;
  /** La bombilla o el globo, si se ve. La altura va desde el pie de lo que la lleva. */
  readonly lampara?: { readonly altura: number; readonly radio: number };
}

export interface FocoDeModelo extends Foco {
  /** Metros desde el pie, si no está sobre él: al final de un brazo. */
  readonly en?: readonly [x: number, z: number];
}

export interface FocoSuelto extends Foco {
  readonly id: string;
  readonly en: Coordenada;
}

export interface Viento {
  /** Hacia dónde sopla, en grados: 0 es el norte y 90 el oriente. */
  readonly hacia: number;
  /** En orden de hora, de 0, sin viento, a 1. Entre una y otra se pasa poco a poco, también a medianoche. */
  readonly fuerzas: readonly [FuerzaDelViento, ...FuerzaDelViento[]];
}

export interface FuerzaDelViento {
  readonly hora: number;
  readonly fuerza: number;
}

/** Un hilo de humo suave, como el de una parrilla. Lo lleva el viento y se deshace a unos 2 m de donde nace. */
export interface FuenteDeHumo {
  readonly id: string;
  readonly en: Coordenada;
  /** Metros desde el piso hasta donde nace. */
  readonly altura: number;
  /** Metros del centro al borde de lo que echa humo. */
  readonly radio: number;
  /** Clave en `Ciudad.negocios`: solo echa humo mientras abre. Si falta, siempre. */
  readonly negocio?: string;
}

/** Lo que el viento arrastra por el piso y se junta contra andenes y muros. */
export interface Livianas {
  readonly cosas: readonly CosaLiviana[];
  readonly regueros: readonly Reguero[];
}

/** Algo liviano, como una hoja seca. */
export interface CosaLiviana {
  readonly id: string;
  /** Alrededor de su centro. Lo plano, acostado; lo que rueda, a lo largo de x. */
  readonly piezas: readonly Pieza[];
  /** A cada una le toca uno, y se multiplica por el de las piezas. */
  readonly colores: readonly number[];
  /** Metros del centro al borde. */
  readonly radio: number;
  /** De 0 a 1: qué tan fácil se la lleva el viento. */
  readonly vuela: number;
  /** Rueda como un vaso. Si falta, da tumbos y al parar cae acostada. */
  readonly rueda?: boolean;
}

/** Un pedazo de piso con cosas livianas regadas. */
export interface Reguero {
  readonly id: string;
  /** Un sitio despejado. */
  readonly en: Coordenada;
  readonly radio: number;
  /** Cuántas de cada una, por su id. */
  readonly cuantas: Readonly<Record<string, number>>;
}

/**
 * Lo que se oye. Todo se fabrica por código, sin grabaciones: aquí solo va qué suena, dónde y a qué hora. El viento
 * en las hojas, el rumor de la calle, los pasos y los animales salen solos de lo demás de la ciudad.
 */
export interface Sonidos {
  readonly fondos?: readonly FondoSonoro[];
  /** Cantan alrededor de los árboles. Si falta, no hay. */
  readonly grillos?: Fuerzas;
  readonly campanas?: readonly Campana[];
  /** Por clave en `Ciudad.vehiculos`. Al que le falte, no suena. */
  readonly motores?: Readonly<Record<string, Motor>>;
  /** Por id en `Ciudad.aves`. */
  readonly cantos?: Readonly<Record<string, Canto>>;
  /** Por id en `Gente.bailes`. El pulso y el horario son los del baile. */
  readonly ritmos?: Readonly<Record<string, Compases>>;
}

/** En orden de hora, de 0, callado, a 1. Entre una y otra se pasa poco a poco, también a medianoche. */
export type Fuerzas = readonly [FuerzaALaHora, ...FuerzaALaHora[]];

export interface FuerzaALaHora {
  readonly hora: number;
  readonly fuerza: number;
}

/** Algo que suena parejo desde un sitio, o a lo largo de una línea. */
export interface FondoSonoro {
  readonly id: string;
  readonly suena: 'murmullo' | 'agua';
  /** Un punto, o el camino de un río. */
  readonly trazado: readonly Coordenada[];
  /** Metros hasta donde se oye completo, y desde donde ya no se oye. */
  readonly cerca: number;
  readonly alcance: number;
  /** A cuáles de `Ciudad.afluencia` se les oye: con poca gente se conversa menos. Si falta, siempre suena completo. */
  readonly segun?: 'gente' | 'andenes';
}

export type Motor = 'moto' | 'automatica' | 'carro' | 'diesel';

/** Suena cuando el reloj de la ciudad pasa por sus horas. */
export interface Campana {
  readonly id: string;
  readonly en: Coordenada;
  /** En Hz: el tono que se le oye. */
  readonly tono: number;
  readonly alcance: number;
  /** Metros a los que las palomas levantan vuelo al oírla. Si falta, no se espantan. */
  readonly espanta?: number;
  readonly toques: readonly {
    /** De 0 a 23. */
    readonly horas: readonly number[];
    /** Cuántas veces suena, y los segundos entre una y otra. */
    readonly golpes: number;
    readonly cada: number;
  }[];
}

/** Lo que canta un ave, y cada cuántos segundos. Solo canta en el horario de `Ciudad.aves`. */
export interface Canto {
  readonly notas: readonly NotaDeAve[];
  readonly cada: Rango;
}

export interface NotaDeAve {
  /** Segundos de silencio antes. */
  readonly espera?: number;
  readonly dura: number;
  /** En Hz: dónde empieza, y a dónde llega en la mitad y al final. */
  readonly tonos: readonly [comienza: number, mitad: number, termina: number];
  /** De 0, un silbido limpio, a 1, ronco. */
  readonly ronca?: number;
  /** Veces por segundo que tiembla. */
  readonly trino?: number;
}

/**
 * Un ritmo propio, de cualquier número de compases de cuatro golpes. Cada compás son 16 casillas: `x` suena y `.`
 * calla. En la melodía y el bajo, cada casilla con nota lleva su número MIDI.
 */
export interface Compases {
  readonly bombo: readonly string[];
  readonly palmas: readonly string[];
  readonly semillas: readonly string[];
  readonly bajo: readonly NotaPuesta[];
  readonly marimba: readonly NotaPuesta[];
}

/** La casilla, contando desde 0 en el primer compás, y la nota MIDI. */
export type NotaPuesta = readonly [casilla: number, nota: number];

export interface Credito {
  readonly texto: string;
  readonly enlace: string;
  /** El texto completo que pide la licencia. Si falta, basta `texto`. */
  readonly aviso?: string;
  /** La licencia pide que se vea sin tocar nada, también en una pantalla pequeña. */
  readonly siempreALaVista?: boolean;
}

/** Un sitio que la gente conoce por su nombre. */
export interface LugarConocido {
  readonly nombre: string;
  /** Ids de los edificios, suelos o puentes que lo forman. */
  readonly partes: readonly [string, ...string[]];
  /** Metros desde su borde en los que ya se está ahí. Si falta, hasta el andén del frente. */
  readonly alcance?: number;
}

/** Por dónde se puede caminar. */
export interface Paseo {
  /** Un sitio despejado donde se empieza. */
  readonly desde: Coordenada;
  /** Hacia dónde se mira al empezar, en grados: 0 es el norte y 90 el oriente. */
  readonly giro: number;
  /** Cuánto se mira hacia arriba al empezar, en grados. Negativo es hacia el piso. Si falta, al frente. */
  readonly inclinacion?: number;
  /** Se empieza encima de un puente y no debajo. */
  readonly arriba?: true;
  /** Borde del que no se puede salir. Si falta, no hay. */
  readonly limite?: readonly Coordenada[];
}

/** Las alturas del suelo en una cuadrícula alineada con el norte. */
export interface Terreno {
  /** La esquina noroccidental. */
  readonly esquina: Coordenada;
  /** Metros entre un punto y el siguiente. */
  readonly paso: number;
  /**
   * Metros sobre el origen. Filas de norte a sur, cada una de occidente a oriente. El borde va en cero,
   * porque por fuera todo es plano.
   */
  readonly alturas: readonly (readonly number[])[];
}

/** Un día del calendario: cuántos van desde el 1 de enero de 1970. */
export type Fecha = number;

/** Un día en que casi todo descansa. */
export type Festivo =
  | {
      /** De 1 a 12. */
      readonly mes: number;
      readonly dia: number;
      /** Si no cae lunes, se corre al que sigue. */
      readonly alLunes?: boolean;
      /** El primer año en que lo hay. */
      readonly desde?: number;
    }
  /** Días después del domingo de Pascua, o antes si es negativo. */
  | { readonly trasPascua: number };

export type Dia = 'lunes' | 'martes' | 'miercoles' | 'jueves' | 'viernes' | 'sabado' | 'domingo';

/** Qué parte de lo que dicen `Gente` y `Trafico` hay desde una hora, de 0 a 1. */
export interface Franja {
  /** De 0 a 24. Dura hasta la que sigue. */
  readonly desde: number;
  /** En parques, bancas y puestos. */
  readonly gente: number;
  /** En `Gente.andenes` y en las cebras. */
  readonly andenes: number;
  /** Los que andan. */
  readonly vehiculos: number;
  readonly parqueados: number;
}

/** Qué tan seguido sale cada personaje, en vez de su `Personaje.peso`. Los que no están se quedan con el suyo. */
export type Pesos = Readonly<Record<string, number>>;

/** Quiénes salen desde una hora. */
export interface Mezcla {
  /** De 0 a 24. Dura hasta la que sigue. */
  readonly desde: number;
  /** Un niño solo sale con alguien más grande. */
  readonly pesos: Pesos;
  /** Lo que es distinto en las bancas y entre quienes están quietos. */
  readonly sentados?: Pesos;
}

/**
 * Cuánta gente y cuántos vehículos hay según el día y la hora. Quien llega o se va lo hace donde no lo ven, así
 * que en la calle el cambio toma un poco más.
 */
export interface Afluencia {
  /** Horas que toma pasar de una franja a la otra, la mitad antes y la mitad después. Ninguna dura menos. */
  readonly cambio: number;
  /** En orden de hora. La primera empieza a las 0. Un festivo es como un domingo. */
  readonly dias: Readonly<Record<Dia, readonly [Franja, ...Franja[]]>>;
  /**
   * Quiénes son, en orden de hora y desde las 0. No cambia cuántos hay ni dónde van. Cada cierto rato llega otra
   * persona a cada lugar que nadie ve. Si falta, siempre son los mismos.
   */
  readonly mezcla?: Readonly<Record<Dia, readonly [Mezcla, ...Mezcla[]]>>;
}

/** Todo lo que el core necesita saber de una ciudad. */
/**
 * El piso de una ciudad ya repartido, para no repartirlo en cada visita. Lo arma `recortarPiso`: no se escribe a mano.
 * Guarda solo las formas: el color, la altura y el dibujo de cada zona siguen saliendo de la ciudad.
 */
export interface PisoRecortado {
  /** De dónde sale cada parte y cuántos anillos tiene. Un número es el puesto de la zona en `Ciudad.suelos`. */
  readonly partes: readonly (readonly [de: OrigenDeParte, anillos: number])[];
  /**
   * De cada anillo, cuántas puntas tiene y cuál es cada una: lo que se corre en la lista de puntos desde la anterior,
   * o cero si es la que sigue sin usar. Las partes vecinas comparten puntas.
   */
  readonly anillos: readonly number[];
  /** De dos en dos: milímetros al oriente y al sur desde la punta de antes. */
  readonly puntos: readonly number[];
}

export type OrigenDeParte = number | 'baldios' | Superficie | 'bordillo' | 'base';

export interface Ciudad {
  readonly id: string;
  readonly nombre: string;
  /** Punto cero del mundo. Cambiarlo mueve toda la ciudad. */
  readonly origen: Coordenada;
  readonly estilo: Estilo;
  /** Si falta, hay una luz pareja y sin sombras. */
  readonly luz?: Luz;
  /** Mueve las hojas y las banderas. Si falta, están quietas. */
  readonly viento?: Viento;
  readonly humo?: readonly FuenteDeHumo[];
  readonly livianas?: Livianas;
  /** Si falta, todo es plano. */
  readonly terreno?: Terreno;
  readonly edificios: readonly Edificio[];
  /** Si dos quedan cerca, gana el más cercano. Donde no hay ninguno se dice la calle, con el nombre de `vias`. */
  readonly lugares?: readonly LugarConocido[];
  /** Si falta, los muros sin receta quedan lisos. */
  readonly fachadasEstimadas?: ReglasDeFachada;
  readonly vias: readonly Via[];
  /**
   * Si dos se cruzan, gana la que tiene nivel propio y luego la última. Las vías a ras quedan debajo
   * de un piso duro y encima del pasto y la tierra.
   */
  readonly suelos?: readonly Suelo[];
  /** Lo que cubre los lotes grandes sin construir y el campo de alrededor. Si falta, quedan pelados. */
  readonly baldios?: Pick<Suelo, 'superficie' | 'color' | 'dibujo'>;
  /**
   * Sale de `origen`, `edificios`, `vias`, `suelos` y `baldios`: si alguno cambia, hay que volver a recortarlo. Si falta,
   * el piso se reparte al abrir, que en una ciudad grande es lento.
   */
  readonly piso?: PisoRecortado;
  readonly puentes?: readonly Puente[];
  readonly revestimientos?: readonly Revestimiento[];
  /** Los dibujos de piso. */
  readonly dibujos?: Readonly<Record<string, Dibujo>>;
  readonly especies?: Readonly<Record<string, Especie>>;
  readonly arboles?: readonly Arbol[];
  readonly modelos?: Readonly<Record<string, Modelo>>;
  readonly objetos?: readonly Objeto[];
  /** Los que abren y cierran. Quien camina siempre rodea su sitio, también cerrado. */
  readonly negocios?: Readonly<Record<string, Negocio>>;
  readonly vehiculos?: Readonly<Record<string, Vehiculo>>;
  /** Si falta, las calles están vacías. */
  readonly trafico?: Trafico;
  /** Si falta, en todos los cruces se pasa por turnos. */
  readonly semaforos?: readonly Semaforo[];
  readonly cebras?: readonly Cebra[];
  /** Quién camina por las calles peatonales y los senderos. */
  readonly gente?: Gente;
  /** El día en que se entra. A medianoche sigue el otro. Si falta, todos los días son iguales y no sale la luna. */
  readonly fecha?: Fecha;
  readonly festivos?: readonly Festivo[];
  /** Con `fecha`, dice cuánta gente y cuántos vehículos hay. Si falta, a toda hora hay lo mismo. */
  readonly afluencia?: Afluencia;
  readonly animales?: readonly GrupoDeAnimales[];
  readonly aves?: readonly Ave[];
  readonly companero?: Companero;
  /** Si falta, se empieza a caminar en el origen, mirando al norte. */
  readonly paseo?: Paseo;
  /** Si falta, solo se oyen los pasos y el viento. */
  readonly sonidos?: Sonidos;
  readonly creditos: readonly Credito[];
}
