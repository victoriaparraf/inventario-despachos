import { DetallesInvalidos } from '../errores/detalles-invalidos';
import { SolicitudNoEditable } from '../errores/solicitud-no-editable';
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
