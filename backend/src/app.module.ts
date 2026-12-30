import { Controller, Get, Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { CatalogoModule } from './catalogo/catalogo.module';
import { PaseadoresModule } from './paseadores/paseadores.module';
import { PostulacionesModule } from './postulaciones/postulaciones.module';
import { PrismaModule } from './prisma.module';

@Controller()
export class AppController {
  @Get('health')
  health() {
    return { status: 'ok' };
  }
}

@Module({
  imports: [PrismaModule, AuthModule, CatalogoModule, PostulacionesModule, PaseadoresModule],
  controllers: [AppController],
})
export class AppModule {}
