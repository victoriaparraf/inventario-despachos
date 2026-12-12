import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

/** Tabla `producto`: lo que se almacena y despacha (D-06). */
@Entity('producto')
@Unique('producto_codigo_uq', ['codigo'])
export class ProductoEntity {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'producto_pk' })
  id: string;

  @Column({ type: 'varchar', length: 30 })
  codigo: string;

  @Column({ type: 'varchar', length: 120 })
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' })
  creadoEn: Date;
}
