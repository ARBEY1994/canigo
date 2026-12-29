import { Module } from '@nestjs/common';
import { NotificarModule } from '../notificar/notificar.module';
import { PlanModule } from '../plan/plan.module';
import { PostulacionesController } from './postulaciones.controller';
import { PostulacionesService } from './postulaciones.service';

@Module({
  imports: [PlanModule, NotificarModule],
  controllers: [PostulacionesController],
  providers: [PostulacionesService],
})
export class PostulacionesModule {}
