import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import {
  ESTADOS_SOLICITUD,
  type EstadoSolicitud,
} from '../../dominio/enums/estado-solicitud';
import { DetalleSolicitudEntity } from './detalle-solicitud.entity';
import { HistorialEstadoSolicitudEntity } from './historial-estado-solicitud.entity';

/** Tabla `solicitud_despacho`: pedido de mercancía con su ciclo de vida (DD-02). */
@Entity('solicitud_despacho')
@Unique('solicitud_codigo_uq', ['codigo'])
// Filtro por estado (RF-09) y contadores del dashboard (RF-12).
@Index('solicitud_estado_idx', ['estado'])
export class SolicitudDespachoEntity {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'solicitud_pk' })
  id: string;

  /** Número legible para el operador, por ejemplo SOL-000123. */
  @Column({ type: 'varchar', length: 20 })
  codigo: string;

  @Column({
    type: 'enum',
    enum: ESTADOS_SOLICITUD,
    enumName: 'estado_solicitud',
    default: 'BORRADOR',
  })
  estado: EstadoSolicitud;

  /** Quién pidió la mercancía, sin crear usuarios (D-11). */
  @Column({ type: 'varchar', length: 120 })
  solicitante: string;

  @Column({ type: 'text', nullable: true })
  observaciones: string | null;

  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' })
  creadoEn: Date;

  @UpdateDateColumn({ name: 'actualizado_en', type: 'timestamptz' })
  actualizadoEn: Date;

  @OneToMany(() => DetalleSolicitudEntity, (detalle) => detalle.solicitud)
  detalles?: DetalleSolicitudEntity[];

  @OneToMany(
    () => HistorialEstadoSolicitudEntity,
    (historial) => historial.solicitud,
  )
  historial?: HistorialEstadoSolicitudEntity[];
}
