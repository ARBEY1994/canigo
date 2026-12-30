import { Global, Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { SesionGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { NotificarModule } from '../notificar/notificar.module';

@Global()
@Module({
  imports: [NotificarModule],
  controllers: [AuthController],
  providers: [AuthService, SesionGuard],
  exports: [AuthService, SesionGuard],
})
export class AuthModule {}
