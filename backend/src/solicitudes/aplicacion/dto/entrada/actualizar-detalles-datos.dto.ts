import { DetalleSolicitud } from '../../../dominio/entidades/solicitud';

/** Lo que necesita el servicio para reemplazar los renglones de un borrador (CU-04). */
export class ActualizarDetallesDatos {
  solicitudId: string;
  detalles: DetalleSolicitud[];
}
