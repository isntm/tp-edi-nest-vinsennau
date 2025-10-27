import { Module } from '@nestjs/common';
import { ClinicaModule } from './clinica/clinica.module';

@Module({
  imports: [ClinicaModule],
})
export class AppModule {}
