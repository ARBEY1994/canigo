import { Controller, Get, Module } from '@nestjs/common';
import { WalkersModule } from './walkers/walkers.module';

@Controller()
export class AppController {
  @Get('health')
  health() {
    return { status: 'ok' };
  }
}

@Module({
  imports: [WalkersModule],
  controllers: [AppController],
})
export class AppModule {}
