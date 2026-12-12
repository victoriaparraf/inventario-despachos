import { DetalleSolicitud } from '../../../dominio/entidades/solicitud';

/** Lo que necesita el servicio para crear un borrador (CU-04). */
export class CrearSolicitudDatos {
  solicitante: string;
  observaciones: string | null;
  detalles: DetalleSolicitud[];
}
