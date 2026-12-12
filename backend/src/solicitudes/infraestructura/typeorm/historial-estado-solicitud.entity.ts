import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import {
  ESTADOS_SOLICITUD,
  type EstadoSolicitud,
} from '../../dominio/enums/estado-solicitud';
import { SolicitudDespachoEntity } from './solicitud-despacho.entity';

/** Tabla `historial_estado_solicitud`: cada cambio de estado (RF-10). Solo inserción. */
@Entity('historial_estado_solicitud')
export class HistorialEstadoSolicitudEntity {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'historial_pk' })
  id: string;

  @Column({ name: 'solicitud_id', type: 'uuid' })
  solicitudId: string;

  @ManyToOne(
    () => SolicitudDespachoEntity,
    (solicitud) => solicitud.historial,
    { nullable: false },
  )
  @JoinColumn({
    name: 'solicitud_id',
    foreignKeyConstraintName: 'historial_solicitud_fk',
  })
  solicitud?: SolicitudDespachoEntity;

  /** Nulo en la fila de creación. */
  @Column({
    name: 'estado_anterior',
    type: 'enum',
    enum: ESTADOS_SOLICITUD,
    enumName: 'estado_solicitud',
    nullable: true,
  })
  estadoAnterior: EstadoSolicitud | null;

  @Column({
    name: 'estado_nuevo',
    type: 'enum',
    enum: ESTADOS_SOLICITUD,
    enumName: 'estado_solicitud',
  })
  estadoNuevo: EstadoSolicitud;

  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' })
  creadoEn: Date;
}
