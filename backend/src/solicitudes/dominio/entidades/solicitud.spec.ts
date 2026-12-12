import { EstadoSolicitud } from '../enums/estado-solicitud';
import { DetallesInvalidos } from '../errores/detalles-invalidos';
import { SolicitudNoEditable } from '../errores/solicitud-no-editable';
import { SolicitudSinRenglones } from '../errores/solicitud-sin-renglones';
import { TransicionInvalida } from '../errores/transicion-invalida';
import { Solicitud } from './solicitud';

// Pruebas del dominio sin base de datos: reglas de los renglones y de edición.
const borrador = () =>
  new Solicitud('solicitud-1', 'SOL-000001', 'BORRADOR', [
    { productoId: 'p1', cantidad: 2 },
  ]);

describe('Solicitud', () => {
  describe('validarDetalles', () => {
    it('acepta renglones con productos distintos y cantidades enteras positivas', () => {
      expect(() =>
        Solicitud.validarDetalles([
          { productoId: 'p1', cantidad: 1 },
          { productoId: 'p2', cantidad: 10 },
        ]),
      ).not.toThrow();
    });

    it('acepta una lista vacía (el borrador se completa después)', () => {
      expect(() => Solicitud.validarDetalles([])).not.toThrow();
    });

    it('rechaza un producto repetido (D-12)', () => {
      expect(() =>
        Solicitud.validarDetalles([
          { productoId: 'p1', cantidad: 1 },
          { productoId: 'p1', cantidad: 2 },
        ]),
      ).toThrow(DetallesInvalidos);
    });

    it.each([0, -1, 1.5])('rechaza la cantidad %s (D-07)', (cantidad) => {
      expect(() =>
        Solicitud.validarDetalles([{ productoId: 'p1', cantidad }]),
      ).toThrow(DetallesInvalidos);
    });
  });

  describe('reemplazarDetalles', () => {
    it('cambia los renglones de un borrador', () => {
      const solicitud = borrador();
      solicitud.reemplazarDetalles([{ productoId: 'p2', cantidad: 3 }]);
      expect(solicitud.getDetalles()).toEqual([
        { productoId: 'p2', cantidad: 3 },
      ]);
    });

    it.each(['CONFIRMADA', 'CANCELADA', 'DESPACHADA'] as const)(
      'rechaza editar una solicitud %s (D-01)',
      (estado) => {
        const solicitud = new Solicitud('s', 'SOL-000002', estado, []);
        expect(() =>
          solicitud.reemplazarDetalles([{ productoId: 'p1', cantidad: 1 }]),
        ).toThrow(SolicitudNoEditable);
      },
    );

    it('no cambia nada si los renglones nuevos no son válidos', () => {
      const solicitud = borrador();
      expect(() =>
        solicitud.reemplazarDetalles([{ productoId: 'p1', cantidad: 0 }]),
      ).toThrow(DetallesInvalidos);
      expect(solicitud.getDetalles()).toEqual([
        { productoId: 'p1', cantidad: 2 },
      ]);
    });
  });
});

describe('Solicitud: transiciones de estado (DD-02)', () => {
  const con = (estado: EstadoSolicitud, renglones = 1) =>
    new Solicitud(
      's',
      'SOL-000003',
      estado,
      Array.from({ length: renglones }, (_, i) => ({
        productoId: `p${i}`,
        cantidad: 1,
      })),
    );

  // Tabla completa: [estado actual, acción, estado esperado o null si se rechaza].
  const casos: Array<
    [
      EstadoSolicitud,
      'confirmar' | 'cancelar' | 'despachar',
      EstadoSolicitud | null,
    ]
  > = [
    ['BORRADOR', 'confirmar', 'CONFIRMADA'],
    ['BORRADOR', 'cancelar', 'CANCELADA'],
    ['BORRADOR', 'despachar', null],
    ['CONFIRMADA', 'confirmar', null],
    ['CONFIRMADA', 'cancelar', 'CANCELADA'],
    ['CONFIRMADA', 'despachar', 'DESPACHADA'],
    ['CANCELADA', 'confirmar', null],
    ['CANCELADA', 'cancelar', null],
    ['CANCELADA', 'despachar', null],
    ['DESPACHADA', 'confirmar', null],
    ['DESPACHADA', 'cancelar', null],
    ['DESPACHADA', 'despachar', null],
  ];

  it.each(casos)('%s → %s → %s', (estado, accion, esperado) => {
    const solicitud = con(estado);
    if (esperado) {
      solicitud[accion]();
      expect(solicitud.getEstado()).toBe(esperado);
    } else {
      expect(() => solicitud[accion]()).toThrow(TransicionInvalida);
      expect(solicitud.getEstado()).toBe(estado);
    }
  });

  it('informa el estado actual y el pedido en el error (D-16)', () => {
    expect(() => con('DESPACHADA').despachar()).toThrow(
      expect.objectContaining({
        detalles: { estadoActual: 'DESPACHADA', estadoPedido: 'DESPACHADA' },
      }),
    );
  });

  it('no confirma un borrador sin renglones (CU-05, criterio 5)', () => {
    const solicitud = con('BORRADOR', 0);
    expect(() => solicitud.confirmar()).toThrow(SolicitudSinRenglones);
    expect(solicitud.getEstado()).toBe('BORRADOR');
  });
});
