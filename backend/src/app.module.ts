import { Controller, Get, Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { CatalogoModule } from './catalogo/catalogo.module';
import { PrismaModule } from './prisma.module';
import { WalkersModule } from './walkers/walkers.module';

@Controller()
export class AppController {
  @Get('health')
  health() {
    return { status: 'ok' };
  }
}

@Module({
  imports: [PrismaModule, AuthModule, WalkersModule, CatalogoModule],
  controllers: [AppController],
})
export class AppModule {}
